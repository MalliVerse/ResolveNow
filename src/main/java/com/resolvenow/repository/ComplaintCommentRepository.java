package com.resolvenow.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.resolvenow.entity.ComplaintComment;

public interface ComplaintCommentRepository
        extends JpaRepository<ComplaintComment, Long> {

    List<ComplaintComment> findByComplaintIdOrderByCreatedAtAscIdAsc(Long complaintId);

    List<ComplaintComment> findByComplaintIdAndInternalNoteFalseOrderByCreatedAtAscIdAsc(
            Long complaintId);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("delete from ComplaintComment c where c.complaint.id = :complaintId")
    void deleteByComplaintId(@Param("complaintId") Long complaintId);
}
