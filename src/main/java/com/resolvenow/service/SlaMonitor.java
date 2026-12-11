package com.resolvenow.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Keeps SLA data correct: fills in due times for older complaints at startup
 * and checks for newly breached SLAs every few minutes.
 */
@Component
public class SlaMonitor implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(SlaMonitor.class);

    private final ComplaintService complaintService;

    public SlaMonitor(ComplaintService complaintService) {
        this.complaintService = complaintService;
    }

    @Override
    public void run(ApplicationArguments args) {
        try {
            int updated = complaintService.backfillSla();
            if (updated > 0) {
                log.info("Added SLA targets to {} existing complaints", updated);
            }
        } catch (Exception ex) {
            log.warn("Could not backfill SLA targets", ex);
        }
    }

    @Scheduled(initialDelay = 60_000, fixedDelay = 300_000)
    public void checkBreaches() {
        try {
            int breached = complaintService.checkSlaBreaches();
            if (breached > 0) {
                log.info("{} complaint(s) breached their SLA", breached);
            }
        } catch (Exception ex) {
            log.warn("SLA check failed", ex);
        }
    }
}
