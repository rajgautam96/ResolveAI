package com.resolveai;

import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import java.time.Instant;
import java.util.*;

@Service
class HelpdeskService {
    private final TicketRepository tickets;
    private final UserRepository users;
    private final DocRepository docs;
    private final VectorIndex vectors;
    HelpdeskService(TicketRepository tickets,UserRepository users,DocRepository docs,VectorIndex vectors) {
        this.tickets=tickets; this.users=users; this.docs=docs; this.vectors=vectors;
    }
    record TicketView(Long id,String title,String description,Category category,Priority priority,
                      TicketStatus status,String requesterName,String assigneeName,String resolution,Instant createdAt,Instant updatedAt) {}
    TicketView view(Ticket t) {
        return new TicketView(t.id,t.title,t.description,t.category,t.priority,t.status,t.requesterName,t.assigneeName,t.resolution,t.createdAt,t.updatedAt);
    }
    AppUser user(Long id) { return users.findById(id).orElseThrow(()->new ResponseStatusException(HttpStatus.UNAUTHORIZED)); }
    void requireStaff(AppUser u) {
        if(u.role==Role.EMPLOYEE) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
    }
    void requireAdmin(AppUser u) {
        if(u.role!=Role.ADMIN) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
    }
    List<TicketView> list(AppUser u) {
        return visibleTickets(u).stream().map(this::view).toList();
    }
    List<Ticket> visibleTickets(AppUser u) {
        if(u.role==Role.EMPLOYEE) return tickets.findByRequesterIdOrderByCreatedAtDesc(u.id);
        var all=tickets.findAllByOrderByCreatedAtDesc();
        if(u.role==Role.AGENT) return all.stream().filter(t->t.assigneeId==null || t.assigneeId.equals(u.id)).toList();
        return all;
    }
    void requireTicketAccess(AppUser u,Ticket t) {
        if(u.role==Role.AGENT && t.assigneeId!=null && !t.assigneeId.equals(u.id))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
    }
    static Category classify(String text) {
        String s=text.toLowerCase(Locale.ROOT);
        if(s.matches(".*(vpn|wifi|wi-fi|network|internet|connectivity|dns).*")) return Category.NETWORK;
        if(s.matches(".*(password|login|access|permission|account|sso|locked).*")) return Category.ACCESS;
        if(s.matches(".*(laptop|keyboard|monitor|mouse|hardware|battery|printer).*")) return Category.HARDWARE;
        if(s.matches(".*(software|install|application|crash|license|app).*")) return Category.SOFTWARE;
        return Category.OTHER;
    }
    static Priority prioritize(String text) {
        String s=text.toLowerCase(Locale.ROOT);
        if(s.matches(".*(outage|ransomware|breach|all users|company wide|company-wide).*")) return Priority.URGENT;
        if(s.matches(".*(blocked|cannot work|production down|critical|vpn.*not connect).*")) return Priority.HIGH;
        if(s.matches(".*(error|crash|not working|unable|fail).*")) return Priority.MEDIUM;
        return Priority.LOW;
    }
    @Transactional
    TicketView create(AppUser u,String title,String description) {
        if(title==null || title.isBlank() || title.length()>180 || description==null || description.isBlank() || description.length()>8000)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Title and description are required within size limits");
        Ticket t=new Ticket();
        t.title=title.trim(); t.description=description.trim(); t.category=classify(title+" "+description);
        t.priority=prioritize(title+" "+description); t.status=TicketStatus.OPEN;
        t.requesterId=u.id; t.requesterName=u.name; t.createdAt=Instant.now(); t.updatedAt=t.createdAt;
        users.findByRoleIn(List.of(Role.AGENT,Role.ADMIN)).stream().sorted(Comparator.comparingInt(a->a.role==Role.AGENT?0:1)).findFirst().ifPresent(a->{t.assigneeId=a.id; t.assigneeName=a.name;});
        return view(tickets.save(t));
    }
    @Transactional
    TicketView update(AppUser u,Long id,TicketStatus status,Priority priority,String resolution,Long assigneeId) {
        requireStaff(u);
        Ticket t=tickets.findById(id).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND));
        requireTicketAccess(u,t);
        if(resolution!=null && resolution.length()>8000) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        if(status==TicketStatus.RESOLVED && (resolution==null || resolution.isBlank()))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Resolution is required");
        if(assigneeId!=null) {
            AppUser a=users.findById(assigneeId).orElseThrow(()->new ResponseStatusException(HttpStatus.BAD_REQUEST));
            requireStaff(a); t.assigneeId=a.id; t.assigneeName=a.name;
        }
        if(status!=null) t.status=status;
        if(priority!=null) t.priority=priority;
        if(resolution!=null) t.resolution=resolution;
        t.updatedAt=Instant.now(); return view(tickets.save(t));
    }
    static Set<String> words(String text) {
        Set<String> out=new HashSet<>();
        for(String w:text.toLowerCase(Locale.ROOT).split("[^a-z0-9]+"))
            if(w.length()>2 && !Set.of("the","and","for","with","my","not","this","that","can","are","you","from").contains(w)) out.add(w);
        return out;
    }
    static double relevance(String query,String content) {
        Set<String> q=words(query), c=words(content);
        if(q.isEmpty()) return 0;
        return q.stream().filter(c::contains).count()/(double)q.size();
    }
    List<KnowledgeDoc> searchDocs(String query) {
        if(vectors.enabled) {
            try {
                List<Long> ids=vectors.search(query);
                return ids.stream().map(docs::findById).flatMap(Optional::stream).toList();
            } catch(RuntimeException ignored) { /* Fall back to lexical search. */ }
        }
        return docs.findAll().stream().map(d->Map.entry(d,relevance(query,d.title+" "+d.content)))
            .filter(e->e.getValue()>0).sorted(Map.Entry.<KnowledgeDoc,Double>comparingByValue().reversed())
            .limit(3).map(Map.Entry::getKey).toList();
    }
    record Similar(Long id,String title,String resolution) {}
    List<Similar> similar(AppUser u,String query) {
        // Employees can only see their own resolved tickets.
        return visibleTickets(u).stream().filter(t->t.status==TicketStatus.RESOLVED)
            .map(t->Map.entry(t,relevance(query,t.title+" "+t.description)))
            .filter(e->e.getValue()>0).sorted(Map.Entry.<Ticket,Double>comparingByValue().reversed())
            .limit(3).map(e->new Similar(e.getKey().id,e.getKey().title,e.getKey().resolution)).toList();
    }
}
