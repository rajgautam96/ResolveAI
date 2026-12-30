package com.resolveai;

import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.beans.factory.annotation.Value;
import java.time.*;

@Component
class SeedData implements CommandLineRunner {
    private final UserRepository users;
    private final TicketRepository tickets;
    private final DocRepository docs;
    private final PasswordEncoder encoder;
    private final VectorIndex vectors;
    private final boolean demo;
    private final String adminEmail,adminPassword;
    SeedData(UserRepository users,TicketRepository tickets,DocRepository docs,PasswordEncoder encoder,VectorIndex vectors,
             @Value("${resolve.demo}") boolean demo,@Value("${ADMIN_EMAIL:}") String adminEmail,@Value("${ADMIN_PASSWORD:}") String adminPassword) {
        this.users=users; this.tickets=tickets; this.docs=docs; this.encoder=encoder; this.vectors=vectors;
        this.demo=demo; this.adminEmail=adminEmail; this.adminPassword=adminPassword;
    }
    public void run(String... args) {
        if(!adminEmail.isBlank() && users.findByEmail(adminEmail.toLowerCase()).isEmpty()) {
            if(adminPassword.length()<12) throw new IllegalStateException("ADMIN_PASSWORD must contain at least 12 characters");
            users.save(new AppUser(adminEmail.toLowerCase(),"Administrator",encoder.encode(adminPassword),Role.ADMIN));
        }
        if(!demo || users.findByEmail("admin@resolveai.demo").isPresent()) return;
        AppUser admin=users.save(new AppUser("admin@resolveai.demo","Alex Morgan",encoder.encode("ResolveDemo123!"),Role.ADMIN));
        AppUser agent=users.save(new AppUser("agent@resolveai.demo","Sam Rivera",encoder.encode("ResolveDemo123!"),Role.AGENT));
        AppUser employee=users.save(new AppUser("employee@resolveai.demo","Jordan Lee",encoder.encode("ResolveDemo123!"),Role.EMPLOYEE));
        String[][] articles={
            {"VPN connection guide","Check your internet connection, then reconnect to the company VPN. Confirm your device clock is set automatically. If the connection still fails, contact IT with the error code. Never share your password or MFA codes."},
            {"Password reset procedure","Use the company identity portal's Forgot password option. Complete multifactor verification and choose a new unique password. Contact IT if you cannot access your recovery method."},
            {"Wi-Fi troubleshooting","Verify Wi-Fi is enabled, reconnect to the corporate network and restart your device if needed. If multiple people are affected, report the network name and location to IT."},
            {"Software installation policy","Request approved software through the IT catalog. Include the application name, version and business justification. An IT agent will review licensing before installation."}
        };
        for(String[] article:articles) { KnowledgeDoc d=docs.saveAndFlush(new KnowledgeDoc(article[0],article[1])); vectors.index(d); }
        String[][] data={
            {"VPN connection failure","VPN disconnects when connecting from home.", "NETWORK","HIGH","OPEN"},
            {"Access to shared drive","Unable to access the finance shared drive.","ACCESS","MEDIUM","IN_PROGRESS"},
            {"Laptop battery replacement","Battery drains quickly during meetings.","HARDWARE","MEDIUM","OPEN"},
            {"Software installation request","Request installation of the approved IDE.","SOFTWARE","LOW","OPEN"},
            {"Wi-Fi intermittent","Office Wi-Fi disconnects frequently.","NETWORK","MEDIUM","IN_PROGRESS"},
            {"Password reset","Account password was locked.","ACCESS","MEDIUM","RESOLVED"},
            {"Printer offline","Printer was offline on floor two.","HARDWARE","LOW","RESOLVED"},
            {"VPN client update","VPN client required an update.","NETWORK","LOW","RESOLVED"}
        };
        for(int i=0;i<data.length;i++) {
            String[] row=data[i]; Ticket t=new Ticket(); t.title=row[0]; t.description=row[1];
            t.category=Category.valueOf(row[2]); t.priority=Priority.valueOf(row[3]); t.status=TicketStatus.valueOf(row[4]);
            t.requesterId=employee.id; t.requesterName=employee.name; t.assigneeId=agent.id; t.assigneeName=agent.name;
            t.createdAt=Instant.now().minusSeconds((i+1)*3600L); t.updatedAt=t.createdAt;
            if(t.status==TicketStatus.RESOLVED) t.resolution="Verified the issue was resolved with the requester.";
            tickets.save(t);
        }
    }
}
