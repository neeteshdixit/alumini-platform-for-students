package com.alumniconnect.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "trusted_devices", indexes = {
    @Index(name = "idx_trusted_devices_user_device", columnList = "user_id, device_id_hash")
})
public class TrustedDevice {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "device_id_hash", nullable = false, length = 128)
    private String deviceIdHash;

    @Column(name = "device_token_hash", length = 128)
    private String deviceTokenHash;

    @Column(name = "device_name", length = 180)
    private String deviceName;

    @Column(name = "user_agent", length = 500)
    private String userAgent;

    @Column(name = "ip_address", length = 80)
    private String ipAddress;

    @Column(name = "trusted_expires_at", nullable = false)
    private LocalDateTime trustedExpiresAt;

    @Column(name = "last_used_at", nullable = false)
    private LocalDateTime lastUsedAt = LocalDateTime.now();

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "revoked", nullable = false, columnDefinition = "boolean not null default false")
    private Boolean revoked = false;

    public TrustedDevice() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }

    public String getDeviceIdHash() { return deviceIdHash; }
    public void setDeviceIdHash(String deviceIdHash) { this.deviceIdHash = deviceIdHash; }

    public String getDeviceTokenHash() { return deviceTokenHash; }
    public void setDeviceTokenHash(String deviceTokenHash) { this.deviceTokenHash = deviceTokenHash; }

    public String getDeviceName() { return deviceName; }
    public void setDeviceName(String deviceName) { this.deviceName = deviceName; }

    public String getUserAgent() { return userAgent; }
    public void setUserAgent(String userAgent) { this.userAgent = userAgent; }

    public String getIpAddress() { return ipAddress; }
    public void setIpAddress(String ipAddress) { this.ipAddress = ipAddress; }

    public LocalDateTime getTrustedExpiresAt() { return trustedExpiresAt; }
    public void setTrustedExpiresAt(LocalDateTime trustedExpiresAt) { this.trustedExpiresAt = trustedExpiresAt; }

    public LocalDateTime getLastUsedAt() { return lastUsedAt; }
    public void setLastUsedAt(LocalDateTime lastUsedAt) { this.lastUsedAt = lastUsedAt; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public Boolean getRevoked() { return revoked; }
    public void setRevoked(Boolean revoked) { this.revoked = revoked; }
}
