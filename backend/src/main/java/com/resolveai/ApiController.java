package com.resolveai;

import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.multipart.MultipartFile;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.text.PDFTextStripper;
import java.nio.charset.StandardCharsets;
import java.util.*;

@RestController
@RequestMapping("/api")
class ApiController {
    private final HelpdeskService service;
    private final AiService ai;
    private final UserRepository users;
    private final DocRepository docs;
    private final PasswordEncoder passwords;
    private final TokenService tokens;
    private final boolean demo;
    private final VectorIndex vectors;
    ApiController(HelpdeskService service,AiService ai,UserRepository users,DocRepository docs,PasswordEncoder passwords,TokenService tokens,VectorIndex vectors,
                  @Value("${resolve.demo}") boolean demo) {
        this.vectors=vectors; this.service=service; this.ai=ai; this.users=users; this.docs=docs; this.passwords=passwords; this.tokens=tokens; this.demo=demo;
    }
    record Login(String email,String password) {}
    record UserView(Long id,String name,String email,Role role) {}
    record Session(String token,UserView user) {}
    UserView view(AppUser u) { return new UserView(u.id,u.name,u.email,u.role); }
    AppUser current(Authentication a) { return service.user(Long.valueOf(a.getName())); }
    @GetMapping("/config") Map<String,Object> config() { return Map.of("demo",demo); }
    @PostMapping("/auth/login") Session login(@RequestBody Login req) {
        if(req.email()==null || req.password()==null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        AppUser u=users.findByEmail(req.email().trim().toLowerCase(Locale.ROOT))
            .filter(a->passwords.matches(req.password(),a.passwordHash))
            .orElseThrow(()->new ResponseStatusException(HttpStatus.UNAUTHORIZED,"Invalid credentials"));
        return new Session(tokens.issue(u.id),view(u));
    }
    @PostMapping("/auth/logout") void logout(@RequestHeader("Authorization") String header) { tokens.revoke(header.substring(7)); }
    @GetMapping("/me") UserView me(Authentication a) { return view(current(a)); }
    @GetMapping("/tickets") List<HelpdeskService.TicketView> tickets(Authentication a) { return service.list(current(a)); }
    record NewTicket(String title,String description) {}
    @PostMapping("/tickets") HelpdeskService.TicketView create(Authentication a,@RequestBody NewTicket r) {
        return service.create(current(a),r.title(),r.description());
    }
    record Update(TicketStatus status,Priority priority,String resolution,Long assigneeId) {}
    @PatchMapping("/tickets/{id}") HelpdeskService.TicketView update(Authentication a,@PathVariable Long id,@RequestBody Update r) {
        return service.update(current(a),id,r.status(),r.priority(),r.resolution(),r.assigneeId());
    }
    record Question(String question) {}
    @PostMapping("/chat") AiService.Answer chat(Authentication a,@RequestBody Question r) {
        if(current(a).role!=Role.EMPLOYEE) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        if(r.question()==null || r.question().isBlank() || r.question().length()>2000) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        return ai.answer(r.question());
    }
    @GetMapping("/similar") List<HelpdeskService.Similar> similar(Authentication a,@RequestParam String q) {
        if(q.length()>2000) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        return service.similar(current(a),q);
    }
    record DocView(Long id,String title,String content,java.time.Instant createdAt) {}
    DocView docView(KnowledgeDoc d) { return new DocView(d.id,d.title,d.content,d.createdAt); }
    @GetMapping("/documents") List<DocView> documents() { return docs.findAll().stream().map(this::docView).toList(); }
    @PostMapping("/documents") DocView upload(Authentication a,@RequestParam String title,@RequestParam MultipartFile file) {
        service.requireAdmin(current(a));
        if(title.isBlank() || title.length()>180 || file.isEmpty()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        try {
            String name=Optional.ofNullable(file.getOriginalFilename()).orElse("").toLowerCase(Locale.ROOT);
            String content;
            if(name.endsWith(".pdf")) {
                try(var pdf=Loader.loadPDF(file.getBytes())) { content=new PDFTextStripper().getText(pdf); }
            } else if(name.endsWith(".txt") || name.endsWith(".md")) content=new String(file.getBytes(),StandardCharsets.UTF_8);
            else throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Use PDF, TXT or Markdown");
            if(content.isBlank() || content.length()>50000) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Document must contain 1–50000 characters");
            KnowledgeDoc doc=docs.saveAndFlush(new KnowledgeDoc(title.trim(),content));
            try { vectors.index(doc); } catch(RuntimeException ex) {
                vectors.remove(doc.id); docs.delete(doc);
                throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,"Indexing failed");
            }
            return docView(doc);
        } catch(java.io.IOException e) { throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Could not read document"); }
    }
    @DeleteMapping("/documents/{id}") void delete(Authentication a,@PathVariable Long id) {
        service.requireAdmin(current(a));
        if(!docs.existsById(id)) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        vectors.remove(id); docs.deleteById(id);
    }
    record NewUser(String name,String email,String password,Role role) {}
    @PostMapping("/users") UserView createUser(Authentication a,@RequestBody NewUser r) {
        service.requireAdmin(current(a));
        if(r.name()==null || r.name().isBlank() || r.name().length()>100 || r.email()==null ||
           !r.email().matches("[^\\s@]+@[^\\s@]+\\.[^\\s@]+") || r.email().length()>254 ||
           r.password()==null || r.password().length()<12 || r.password().getBytes(StandardCharsets.UTF_8).length>72 || r.role()==null)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Valid name, email, role and 12–72 byte password required");
        String email=r.email().trim().toLowerCase(Locale.ROOT);
        if(users.findByEmail(email).isPresent()) throw new ResponseStatusException(HttpStatus.CONFLICT,"Email already exists");
        return view(users.save(new AppUser(email,r.name().trim(),passwords.encode(r.password()),r.role())));
    }
    @GetMapping("/staff") List<UserView> staff(Authentication a) {
        service.requireStaff(current(a)); return users.findByRoleIn(List.of(Role.AGENT,Role.ADMIN)).stream().map(this::view).toList();
    }
}
