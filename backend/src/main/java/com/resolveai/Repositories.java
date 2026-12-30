package com.resolveai;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;

interface UserRepository extends JpaRepository<AppUser,Long> {
    Optional<AppUser> findByEmail(String email);
    List<AppUser> findByRoleIn(Collection<Role> roles);
}
interface SessionRepository extends JpaRepository<LoginSession,String> {}
interface TicketRepository extends JpaRepository<Ticket,Long> {
    List<Ticket> findAllByOrderByCreatedAtDesc();
    List<Ticket> findByRequesterIdOrderByCreatedAtDesc(Long id);
}
interface DocRepository extends JpaRepository<KnowledgeDoc,Long> {}
