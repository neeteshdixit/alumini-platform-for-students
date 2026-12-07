package com.alumniconnect.repository;

import com.alumniconnect.model.NotificationPreference;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface NotificationPreferenceRepository extends JpaRepository<NotificationPreference, Long> {

    Optional<NotificationPreference> findByUserId(Long userId);

    @Modifying
    @Query("DELETE FROM NotificationPreference p WHERE p.user.id = :userId")
    void deleteByUserId(@Param("userId") Long userId);
}
