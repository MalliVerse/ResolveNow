package com.resolvenow.repository;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.resolvenow.entity.Complaint;

public interface ComplaintRepository
        extends JpaRepository<Complaint, Long>, JpaSpecificationExecutor<Complaint> {

    List<Complaint> findByUserEmail(String email);

    Optional<Complaint> findByIdAndUserEmail(Long id, String email);

    @Query("select c from Complaint c "
            + "left join fetch c.user "
            + "left join fetch c.assignedTo")
    List<Complaint> findAllWithUsers();

    // Complaints created before SLA tracking existed
    @Query("select c from Complaint c "
            + "left join fetch c.user "
            + "left join fetch c.assignedTo "
            + "where c.slaDueAt is null")
    List<Complaint> findWithoutSla();

    // Open complaints that passed their SLA time and were not announced yet
    @Query("select c from Complaint c "
            + "left join fetch c.user "
            + "left join fetch c.assignedTo "
            + "where c.slaDueAt < :now "
            + "and c.status not in :doneStatuses "
            + "and (c.slaBreachNotified is null or c.slaBreachNotified = false)")
    List<Complaint> findNewlyBreached(
            @Param("now") LocalDateTime now,
            @Param("doneStatuses") Collection<String> doneStatuses);
}
