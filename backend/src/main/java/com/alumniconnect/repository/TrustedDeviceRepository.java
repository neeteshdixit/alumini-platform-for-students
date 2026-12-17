package com.alumniconnect.repository;

import com.alumniconnect.model.TrustedDevice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface TrustedDeviceRepository extends JpaRepository<TrustedDevice, Long> {

    Optional<TrustedDevice> findByUserIdAndDeviceIdHashAndRevokedFalse(Long userId, String deviceIdHash);

    Optional<TrustedDevice> findByUserIdAndDeviceTokenHashAndRevokedFalse(Long userId, String deviceTokenHash);

    List<TrustedDevice> findByUserIdAndRevokedFalseAndTrustedExpiresAtAfterOrderByLastUsedAtDesc(
            Long userId, LocalDateTime now);

    @Modifying
    @Query("UPDATE TrustedDevice td SET td.revoked = true WHERE td.user.id = :userId AND td.revoked = false")
    int revokeAllByUserId(@Param("userId") Long userId);

    @Modifying
    @Query("DELETE FROM TrustedDevice td WHERE td.user.id = :userId")
    void deleteAllByUserId(@Param("userId") Long userId);
}
