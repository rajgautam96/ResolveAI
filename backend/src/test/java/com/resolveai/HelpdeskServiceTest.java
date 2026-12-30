package com.resolveai;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import java.util.*;

class HelpdeskServiceTest {
    @Test void classifiesAndPrioritizes() {
        assertEquals(Category.NETWORK,HelpdeskService.classify("VPN not connecting"));
        assertEquals(Priority.URGENT,HelpdeskService.prioritize("Company-wide network outage"));
        assertEquals(Category.ACCESS,HelpdeskService.classify("Password reset"));
        assertEquals(0,HelpdeskService.relevance("the and","VPN"));
        assertTrue(HelpdeskService.relevance("VPN connection","VPN connection guide")>0.9);
    }
    @Test void createsTicketWithRequesterAndAssignment() {
        TicketRepository tickets=mock(TicketRepository.class);
        UserRepository users=mock(UserRepository.class);
        HelpdeskService service=new HelpdeskService(tickets,users,mock(DocRepository.class),mock(VectorIndex.class));
        AppUser employee=new AppUser("e@example.com","Employee","hash",Role.EMPLOYEE); employee.id=1L;
        AppUser agent=new AppUser("a@example.com","Agent","hash",Role.AGENT); agent.id=2L;
        when(users.findByRoleIn(anyCollection())).thenReturn(List.of(agent));
        when(tickets.save(any(Ticket.class))).thenAnswer(i->{Ticket t=i.getArgument(0);t.id=10L;return t;});
        var view=service.create(employee,"VPN failure","VPN not connecting");
        assertEquals(10L,view.id());
        assertEquals("Agent",view.assigneeName());
        assertEquals(TicketStatus.OPEN,view.status());
        assertThrows(org.springframework.web.server.ResponseStatusException.class,()->service.update(employee,10L,TicketStatus.RESOLVED,null,"done",null));
    }
    @Test void scopesAgentAndEmployeeQueues() {
        TicketRepository tickets=mock(TicketRepository.class);
        HelpdeskService service=new HelpdeskService(tickets,mock(UserRepository.class),mock(DocRepository.class),mock(VectorIndex.class));
        AppUser agent=new AppUser("a@example.com","Agent","hash",Role.AGENT); agent.id=2L;
        AppUser employee=new AppUser("e@example.com","Employee","hash",Role.EMPLOYEE); employee.id=3L;
        Ticket mine=new Ticket(); mine.assigneeId=2L;
        Ticket other=new Ticket(); other.assigneeId=4L;
        Ticket unassigned=new Ticket();
        when(tickets.findAllByOrderByCreatedAtDesc()).thenReturn(List.of(mine,other,unassigned));
        when(tickets.findByRequesterIdOrderByCreatedAtDesc(3L)).thenReturn(List.of(mine));
        assertEquals(List.of(mine,unassigned),service.visibleTickets(agent));
        assertEquals(List.of(mine),service.visibleTickets(employee));
        assertThrows(org.springframework.web.server.ResponseStatusException.class,()->service.requireTicketAccess(agent,other));
    }
}
