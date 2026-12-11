package com.resolvenow.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.resolvenow.entity.ComplaintHistory;

public interface ComplaintHistoryRepository
        extends JpaRepository<ComplaintHistory, Long> {

    List<ComplaintHistory> findByComplaintIdOrderByCreatedAtDescIdDesc(Long complaintId);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("delete from ComplaintHistory h where h.complaint.id = :complaintId")
    void deleteByComplaintId(@Param("complaintId") Long complaintId);
}
