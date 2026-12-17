package com.alumniconnect.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "refresh_sessions", indexes = {
    @Index(name = "idx_refresh_sessions_token_hash", columnList = "token_hash"),
    @Index(name = "idx_refresh_sessions_user", columnList = "user_id")
})
public class RefreshSession {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "token_hash", nullable = false, unique = true, length = 128)
    private String tokenHash;

    @Column(name = "token_family", nullable = false, length = 80)
    private String tokenFamily;

    @Column(name = "device_id_hash", length = 128)
    private String deviceIdHash;

    @Column(name = "device_name", length = 180)
    private String deviceName;

    @Column(name = "ip_address", length = 80)
    private String ipAddress;

    @Column(name = "remember_me", nullable = false, columnDefinition = "boolean not null default false")
    private Boolean rememberMe = false;

    @Column(name = "expires_at", nullable = false)
    private LocalDateTime expiresAt;

    @Column(name = "last_used_at", nullable = false)
    private LocalDateTime lastUsedAt = LocalDateTime.now();

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "revoked", nullable = false, columnDefinition = "boolean not null default false")
    private Boolean revoked = false;

    public RefreshSession() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }

    public String getTokenHash() { return tokenHash; }
    public void setTokenHash(String tokenHash) { this.tokenHash = tokenHash; }

    public String getTokenFamily() { return tokenFamily; }
    public void setTokenFamily(String tokenFamily) { this.tokenFamily = tokenFamily; }

    public String getDeviceIdHash() { return deviceIdHash; }
    public void setDeviceIdHash(String deviceIdHash) { this.deviceIdHash = deviceIdHash; }

    public String getDeviceName() { return deviceName; }
    public void setDeviceName(String deviceName) { this.deviceName = deviceName; }

    public String getIpAddress() { return ipAddress; }
    public void setIpAddress(String ipAddress) { this.ipAddress = ipAddress; }

    public Boolean getRememberMe() { return rememberMe; }
    public void setRememberMe(Boolean rememberMe) { this.rememberMe = rememberMe; }

    public LocalDateTime getExpiresAt() { return expiresAt; }
    public void setExpiresAt(LocalDateTime expiresAt) { this.expiresAt = expiresAt; }

    public LocalDateTime getLastUsedAt() { return lastUsedAt; }
    public void setLastUsedAt(LocalDateTime lastUsedAt) { this.lastUsedAt = lastUsedAt; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public Boolean getRevoked() { return revoked; }
    public void setRevoked(Boolean revoked) { this.revoked = revoked; }
}
