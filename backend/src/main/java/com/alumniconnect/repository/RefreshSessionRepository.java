package com.alumniconnect.repository;

import com.alumniconnect.model.RefreshSession;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface RefreshSessionRepository extends JpaRepository<RefreshSession, Long> {

    Optional<RefreshSession> findByTokenHash(String tokenHash);

    @Modifying
    @Query("UPDATE RefreshSession rs SET rs.revoked = true WHERE rs.tokenFamily = :tokenFamily AND rs.revoked = false")
    int revokeFamily(@Param("tokenFamily") String tokenFamily);

    @Modifying
    @Query("UPDATE RefreshSession rs SET rs.revoked = true WHERE rs.user.id = :userId AND rs.deviceIdHash = :deviceIdHash AND rs.revoked = false")
    int revokeByUserIdAndDeviceIdHash(@Param("userId") Long userId, @Param("deviceIdHash") String deviceIdHash);

    @Modifying
    @Query("UPDATE RefreshSession rs SET rs.revoked = true WHERE rs.user.id = :userId AND rs.revoked = false")
    int revokeAllByUserId(@Param("userId") Long userId);

    @Modifying
    @Query("DELETE FROM RefreshSession rs WHERE rs.user.id = :userId")
    void deleteAllByUserId(@Param("userId") Long userId);
}
