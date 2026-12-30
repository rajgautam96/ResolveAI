package com.resolveai;

import org.springframework.stereotype.Service;
import java.security.*;
import java.time.Instant;
import java.util.*;

@Service
class TokenService {
    private final SessionRepository sessions;
    private final UserRepository users;
    private final SecureRandom random=new SecureRandom();
    TokenService(SessionRepository sessions, UserRepository users) { this.sessions=sessions; this.users=users; }
    static String hash(String token) {
        try { return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(token.getBytes(java.nio.charset.StandardCharsets.UTF_8))); }
        catch(NoSuchAlgorithmException e) { throw new IllegalStateException(e); }
    }
    String issue(Long id) {
        byte[] bytes=new byte[32]; random.nextBytes(bytes);
        String token=Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        sessions.save(new LoginSession(hash(token),id,Instant.now().plusSeconds(8*3600))); return token;
    }
    Optional<AppUser> lookup(String token) {
        if(token.length()>100) return Optional.empty();
        return sessions.findById(hash(token)).filter(s->s.expiresAt.isAfter(Instant.now())).flatMap(s->users.findById(s.userId));
    }
    void revoke(String token) { sessions.deleteById(hash(token)); }
}
