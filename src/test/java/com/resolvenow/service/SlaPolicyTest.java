package com.resolvenow.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

import java.time.LocalDateTime;

import org.junit.jupiter.api.Test;

class SlaPolicyTest {

    private final LocalDateTime created = LocalDateTime.of(2026, 12, 1, 10, 0);

    @Test
    void targetHoursDependOnPriority() {
        assertEquals(4, SlaPolicy.hoursFor("CRITICAL"));
        assertEquals(24, SlaPolicy.hoursFor("HIGH"));
        assertEquals(72, SlaPolicy.hoursFor("MEDIUM"));
        assertEquals(120, SlaPolicy.hoursFor("LOW"));
    }

    @Test
    void openComplaintMovesFromOnTrackToAtRiskToBreached() {
        LocalDateTime due = SlaPolicy.dueAt(created, "HIGH");

        assertEquals(created.plusHours(24), due);
        assertEquals("ON_TRACK",
                SlaPolicy.status("OPEN", created, due, null, created.plusHours(18)));
        assertEquals("AT_RISK",
                SlaPolicy.status("OPEN", created, due, null, created.plusHours(19)));
        assertEquals("BREACHED",
                SlaPolicy.status("OPEN", created, due, null, created.plusHours(25)));
    }

    @Test
    void finishedComplaintIsMetOrBreachedByResolutionTime() {
        LocalDateTime due = SlaPolicy.dueAt(created, "HIGH");
        LocalDateTime later = created.plusHours(100);

        assertEquals("MET",
                SlaPolicy.status("RESOLVED", created, due, created.plusHours(5), later));
        assertEquals("BREACHED",
                SlaPolicy.status("RESOLVED", created, due, created.plusHours(30), later));
    }

    @Test
    void minutesRemainingIsNegativeWhenOverdueAndNullWhenFinished() {
        LocalDateTime due = SlaPolicy.dueAt(created, "HIGH");

        assertEquals(60L, SlaPolicy.minutesRemaining("OPEN", due, created.plusHours(23)));
        assertEquals(-120L, SlaPolicy.minutesRemaining("OPEN", due, created.plusHours(26)));
        assertNull(SlaPolicy.minutesRemaining("RESOLVED", due, created));
    }
}
