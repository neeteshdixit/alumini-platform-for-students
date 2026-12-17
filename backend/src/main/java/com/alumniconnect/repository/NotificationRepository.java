package com.alumniconnect.repository;

import com.alumniconnect.model.Notification;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface NotificationRepository extends JpaRepository<Notification, Long> {

    Page<Notification> findByReceiverIdOrderByCreatedAtDesc(Long receiverId, Pageable pageable);

    Page<Notification> findByReceiverIdAndCategoryOrderByCreatedAtDesc(Long receiverId, String category, Pageable pageable);

    List<Notification> findTop30ByReceiverIdOrderByCreatedAtDesc(Long receiverId);

    long countByReceiverIdAndIsReadFalse(Long receiverId);

    boolean existsByReceiverIdAndSenderIdAndTypeAndReferenceId(Long receiverId, Long senderId, String type, Long referenceId);

    boolean existsByReceiverIdAndSenderIdAndTypeAndReferenceIdAndCreatedAtAfter(
            Long receiverId, Long senderId, String type, Long referenceId, LocalDateTime after);

    @Modifying
    @Query("UPDATE Notification n SET n.isRead = true WHERE n.receiver.id = :receiverId AND n.isRead = false")
    int markAllReadForReceiver(@Param("receiverId") Long receiverId);

    @Modifying
    @Query("DELETE FROM Notification n WHERE n.receiver.id = :userId OR n.sender.id = :userId")
    void deleteAllByUserId(@Param("userId") Long userId);
}
