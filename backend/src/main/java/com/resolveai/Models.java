package com.resolveai;

import jakarta.persistence.*;
import java.time.Instant;

enum Role { EMPLOYEE, AGENT, ADMIN }
enum TicketStatus { OPEN, IN_PROGRESS, RESOLVED }
enum Priority { LOW, MEDIUM, HIGH, URGENT }
enum Category { NETWORK, ACCESS, HARDWARE, SOFTWARE, OTHER }

@Entity
@Table(name="app_users")
class AppUser {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY) Long id;
    @Column(unique=true, nullable=false) String email;
    String name;
    @Column(nullable=false) String passwordHash;
    @Enumerated(EnumType.STRING) Role role;
    protected AppUser() {}
    AppUser(String email, String name, String passwordHash, Role role) {
        this.email=email; this.name=name; this.passwordHash=passwordHash; this.role=role;
    }
}

@Entity
@Table(name="login_sessions")
class LoginSession {
    @Id String tokenHash;
    Long userId;
    Instant expiresAt;
    protected LoginSession() {}
    LoginSession(String hash, Long userId, Instant expiresAt) {
        this.tokenHash=hash; this.userId=userId; this.expiresAt=expiresAt;
    }
}

@Entity
@Table(name="support_tickets")
class Ticket {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY) Long id;
    @Column(nullable=false) String title;
    @Column(length=8000, nullable=false) String description;
    @Enumerated(EnumType.STRING) Category category;
    @Enumerated(EnumType.STRING) Priority priority;
    @Enumerated(EnumType.STRING) TicketStatus status;
    Long requesterId;
    String requesterName;
    Long assigneeId;
    String assigneeName;
    @Column(length=8000) String resolution;
    Instant createdAt;
    Instant updatedAt;
    @Version Long version;
    protected Ticket() {}
}

@Entity
@Table(name="knowledge_docs")
class KnowledgeDoc {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY) Long id;
    @Column(nullable=false) String title;
    @Column(length=50000, nullable=false) String content;
    Instant createdAt;
    protected KnowledgeDoc() {}
    KnowledgeDoc(String title, String content) { this.title=title; this.content=content; this.createdAt=Instant.now(); }
}
