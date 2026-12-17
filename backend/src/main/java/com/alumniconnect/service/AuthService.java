package com.alumniconnect.service;

import com.alumniconnect.dto.*;
import com.alumniconnect.model.RefreshSession;
import com.alumniconnect.model.TrustedDevice;
import com.alumniconnect.model.User;
import com.alumniconnect.repository.RefreshSessionRepository;
import com.alumniconnect.repository.TrustedDeviceRepository;
import com.alumniconnect.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.*;

@Service
public class AuthService {

    public static final int SESSION_DURATION_HOURS = 12;

    private final UserRepository userRepository;
    private final TrustedDeviceRepository trustedDeviceRepository;
    private final RefreshSessionRepository refreshSessionRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmailService emailService;
    private final JwtService jwtService;
    private final TokenCryptoService tokenCryptoService;
    private final AdminService adminService;
    private final SecureRandom secureRandom = new SecureRandom();

    @Value("${auth.refresh.remember-me-days:30}")
    private int rememberMeDays;

    @Value("${auth.refresh.session-hours:12}")
    private int sessionHours;

    @Value("${auth.trusted-device.days:30}")
    private int trustedDeviceDays;

    public AuthService(UserRepository userRepository,
                       TrustedDeviceRepository trustedDeviceRepository,
                       RefreshSessionRepository refreshSessionRepository,
                       PasswordEncoder passwordEncoder,
                       EmailService emailService,
                       JwtService jwtService,
                       TokenCryptoService tokenCryptoService,
                       AdminService adminService) {
        this.userRepository = userRepository;
        this.trustedDeviceRepository = trustedDeviceRepository;
        this.refreshSessionRepository = refreshSessionRepository;
        this.passwordEncoder = passwordEncoder;
        this.emailService = emailService;
        this.jwtService = jwtService;
        this.tokenCryptoService = tokenCryptoService;
        this.adminService = adminService;
    }

    public static class AuthBundle {
        public final UserResponse userResponse;
        public final String rawRefreshToken;
        public final String rawTrustedDeviceToken;
        public final boolean rememberMe;

        public AuthBundle(UserResponse userResponse, String rawRefreshToken, String rawTrustedDeviceToken, boolean rememberMe) {
            this.userResponse = userResponse;
            this.rawRefreshToken = rawRefreshToken;
            this.rawTrustedDeviceToken = rawTrustedDeviceToken;
            this.rememberMe = rememberMe;
        }
    }

    private String generateSixDigitOtp() {
        return String.format("%06d", secureRandom.nextInt(1_000_000));
    }

    private String hashOtp(String otp) {
        return tokenCryptoService.hmacHash(otp != null ? otp.trim() : "");
    }

    private boolean verifyOtpHash(String storedHash, String rawOtp) {
        if (storedHash == null || storedHash.isBlank() || rawOtp == null || rawOtp.isBlank()) {
            return false;
        }
        return tokenCryptoService.constantTimeEquals(storedHash, hashOtp(rawOtp));
    }

    private String resolveDeviceIdHash(String rawDeviceId) {
        if (rawDeviceId == null || rawDeviceId.isBlank()) return "";
        return tokenCryptoService.hmacHash(rawDeviceId.trim());
    }

    public ApiResponse<UserResponse> register(SignupRequest request) {
        if (request.getEmail() == null || request.getEmail().isBlank()) {
            return ApiResponse.error("Email is required.");
        }
        if (request.getPassword() == null || request.getPassword().length() < 6) {
            return ApiResponse.error("Password must be at least 6 characters.");
        }

        String normalizedEmail = request.getEmail().trim().toLowerCase();
        Optional<User> existingOpt = userRepository.findByEmail(normalizedEmail);
        User user;

        if (existingOpt.isPresent()) {
            User existing = existingOpt.get();
            if (!Boolean.FALSE.equals(existing.getEmailVerified())) {
                return ApiResponse.error("An account with this email already exists.");
            }
            user = existing;
        } else {
            user = new User();
        }

        user.setFullName(request.getFullName() != null ? request.getFullName().trim() : "");
        user.setEmail(normalizedEmail);
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        user.setCollege(request.getCollege() != null ? request.getCollege() : "General Campus");

        String role = "STUDENT";
        if (request.getRole() != null) {
            if (request.getRole().equalsIgnoreCase("admin")) {
                boolean alreadyHasOtherAdmin = userRepository.existsByRole("ADMIN")
                        && (user.getId() == null || !"ADMIN".equalsIgnoreCase(user.getRole()));
                if (alreadyHasOtherAdmin) {
                    return ApiResponse.error("Access Denied: Super Admin account is already registered and locked. Only ONE Admin is allowed in the entire system!");
                }
                role = "ADMIN";
            } else if (request.getRole().equalsIgnoreCase("alumni")) {
                role = "ALUMNI";
            }
        }
        user.setRole(role);
        user.setBatchStart(request.getBatchStart());
        user.setBatchEnd(request.getBatchEnd());
        if (request.getBatchStart() != null && !request.getBatchStart().isBlank() &&
            request.getBatchEnd() != null && !request.getBatchEnd().isBlank()) {
            user.setBatch(request.getBatchStart().trim() + " - " + request.getBatchEnd().trim());
        } else if (request.getBatch() != null) {
            user.setBatch(request.getBatch().trim());
        }

        if ("STUDENT".equals(role)) {
            user.setRollNumber(request.getRollNumber());
            user.setBranch(request.getBranch());
            user.setAlumniVerified(false);
        } else if ("ALUMNI".equals(role)) {
            if (request.getBranch() != null && !request.getBranch().isBlank()) {
                user.setBranch(request.getBranch().trim());
            }
            user.setCompany(request.getCompany());
            user.setDesignation(request.getDesignation());
            user.setVerificationDocumentUrl(request.getVerificationDocumentUrl());
            user.setAlumniVerified(false);
        } else if ("ADMIN".equals(role)) {
            user.setCompany("Platform Administration");
            user.setDesignation("Super Administrator");
            user.setAlumniVerified(true);
        }

        String otp = generateSixDigitOtp();
        user.setEmailVerified(false);
        user.setEmailOtp(hashOtp(otp));
        user.setEmailOtpExpiry(LocalDateTime.now().plusMinutes(10));

        User savedUser = userRepository.save(user);
        boolean sentViaSmtp = emailService.sendVerificationOtpEmail(savedUser.getEmail(), savedUser.getFullName(), otp, "SIGNUP");
        if (!sentViaSmtp) {
            return ApiResponse.error("Could not send verification OTP email to " + savedUser.getEmail() + ". Please check Gmail SMTP credentials in application.properties.");
        }

        return ApiResponse.success(
                "Verification OTP sent to " + savedUser.getEmail() + "! Please verify your email to complete signup.",
                UserResponse.fromUser(savedUser)
        );
    }

    public ApiResponse<UserResponse> verifySignupOtp(VerifyOtpRequest request) {
        if (request.getEmail() == null || request.getEmail().isBlank() ||
            request.getOtp() == null || request.getOtp().isBlank()) {
            return ApiResponse.error("Email and 6-digit OTP are required.");
        }

        Optional<User> userOpt = userRepository.findByEmail(request.getEmail().trim().toLowerCase());
        if (userOpt.isEmpty()) {
            return ApiResponse.error("Account not found for this email.");
        }

        User user = userOpt.get();
        if (!verifyOtpHash(user.getEmailOtp(), request.getOtp())) {
            return ApiResponse.error("Invalid verification OTP. Please check and try again.");
        }
        if (user.getEmailOtpExpiry() == null || user.getEmailOtpExpiry().isBefore(LocalDateTime.now())) {
            return ApiResponse.error("Verification OTP has expired. Please click Resend OTP.");
        }

        user.setEmailVerified(true);
        user.setEmailOtp(null);
        user.setEmailOtpExpiry(null);
        User verified = userRepository.save(user);

        return ApiResponse.success("Email verified successfully! You can now sign in.", UserResponse.fromUser(verified));
    }

    public ApiResponse<String> resendSignupOtp(String email) {
        if (email == null || email.isBlank()) {
            return ApiResponse.error("Email is required.");
        }

        Optional<User> userOpt = userRepository.findByEmail(email.trim().toLowerCase());
        if (userOpt.isEmpty()) {
            return ApiResponse.error("No account found with this email.");
        }

        User user = userOpt.get();
        String otp = generateSixDigitOtp();
        user.setEmailOtp(hashOtp(otp));
        user.setEmailOtpExpiry(LocalDateTime.now().plusMinutes(10));
        userRepository.save(user);

        boolean sentViaSmtp = emailService.sendVerificationOtpEmail(user.getEmail(), user.getFullName(), otp, "SIGNUP");
        if (!sentViaSmtp) {
            return ApiResponse.error("Could not send verification OTP email to " + user.getEmail() + ". Please check Gmail SMTP credentials in application.properties.");
        }
        return ApiResponse.success("New verification OTP sent to " + user.getEmail() + "!", null);
    }

    /**
     * Step 1 of Login: Validate password. If this device is already trusted (via HttpOnly device token),
     * issue JWT + Refresh token immediately without asking for OTP again.
     */
    @Transactional
    public ApiResponse<Map<String, Object>> loginWithDeviceCheck(LoginRequest request,
                                                                 String rawTrustedDeviceCookie,
                                                                 String userAgent,
                                                                 String ipAddress) {
        if (request.getEmail() == null || request.getPassword() == null) {
            return ApiResponse.error("Email and password are required.");
        }

        Optional<User> userOpt = userRepository.findByEmail(request.getEmail().trim().toLowerCase());
        if (userOpt.isEmpty()) {
            return ApiResponse.error("Invalid email or password.");
        }

        User user = userOpt.get();
        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            return ApiResponse.error("Invalid email or password.");
        }

        if (Boolean.FALSE.equals(user.getEmailVerified())) {
            String signupOtp = generateSixDigitOtp();
            user.setEmailOtp(hashOtp(signupOtp));
            user.setEmailOtpExpiry(LocalDateTime.now().plusMinutes(10));
            userRepository.save(user);

            boolean sent = emailService.sendVerificationOtpEmail(user.getEmail(), user.getFullName(), signupOtp, "SIGNUP");
            if (!sent) {
                return ApiResponse.error("Your email is not verified yet, and we could not send the verification OTP email to " + user.getEmail() + ".");
            }
            LoginResponse resp = new LoginResponse();
            resp.setEmailVerificationRequired(true);
            resp.setOtpRequired(false);
            resp.setEmail(user.getEmail());

            return ApiResponse.success(
                    "Your email is not verified yet. A verification OTP has been sent to " + user.getEmail() + ".",
                    Map.of("loginResponse", resp)
            );
        }

        // Check if this device has a valid non-revoked trusted-device record matching its HttpOnly cookie
        String deviceIdHash = resolveDeviceIdHash(request.getDeviceId());
        Optional<TrustedDevice> trustedOpt = findMatchingTrustedDevice(user.getId(), deviceIdHash, rawTrustedDeviceCookie);

        if (trustedOpt.isPresent()) {
            TrustedDevice td = trustedOpt.get();
            td.setLastUsedAt(LocalDateTime.now());
            if (ipAddress != null && !ipAddress.isBlank()) td.setIpAddress(ipAddress);
            if (request.getDeviceName() != null && !request.getDeviceName().isBlank()) td.setDeviceName(request.getDeviceName());
            trustedDeviceRepository.save(td);

            boolean remember = request.isRememberMe();
            AuthBundle bundle = createSessionBundle(user, td.getDeviceIdHash(), td.getDeviceName(), ipAddress, remember, null);

            LoginResponse resp = new LoginResponse();
            resp.setOtpRequired(false);
            resp.setEmailVerificationRequired(false);
            resp.setTrustedDevice(true);
            resp.setEmail(user.getEmail());
            resp.setUser(bundle.userResponse);

            Map<String, Object> result = new LinkedHashMap<>();
            result.put("loginResponse", resp);
            result.put("bundle", bundle);
            return ApiResponse.success("Welcome back! Trusted device recognized — signed in without OTP.", result);
        }

        // Unrecognized or revoked device -> Require 6-digit OTP
        String loginOtp = generateSixDigitOtp();
        user.setLoginOtp(hashOtp(loginOtp));
        user.setLoginOtpExpiry(LocalDateTime.now().plusMinutes(10));
        userRepository.save(user);

        boolean sentViaSmtp = emailService.sendVerificationOtpEmail(user.getEmail(), user.getFullName(), loginOtp, "LOGIN");
        if (!sentViaSmtp) {
            return ApiResponse.error("Could not send Login OTP email to " + user.getEmail() + ". Please check Gmail SMTP credentials in application.properties.");
        }

        LoginResponse resp = new LoginResponse();
        resp.setOtpRequired(true);
        resp.setEmailVerificationRequired(false);
        resp.setTrustedDevice(false);
        resp.setEmail(user.getEmail());

        return ApiResponse.success(
                "Password verified! Enter the 6-digit OTP sent to " + user.getEmail() + " to sign in.",
                Map.of("loginResponse", resp)
        );
    }

    private Optional<TrustedDevice> findMatchingTrustedDevice(Long userId, String deviceIdHash, String rawTrustedDeviceCookie) {
        LocalDateTime now = LocalDateTime.now();
        if (rawTrustedDeviceCookie != null && !rawTrustedDeviceCookie.isBlank()) {
            String tokenHash = tokenCryptoService.hashSha256(rawTrustedDeviceCookie.trim());
            Optional<TrustedDevice> byCookie = trustedDeviceRepository.findByUserIdAndDeviceTokenHashAndRevokedFalse(userId, tokenHash);
            if (byCookie.isPresent()) {
                TrustedDevice td = byCookie.get();
                if (td.getTrustedExpiresAt() != null && td.getTrustedExpiresAt().isAfter(now)) {
                    // If deviceIdHash is also supplied, ensure it belongs to the same device
                    if (deviceIdHash.isEmpty() || td.getDeviceIdHash().isEmpty() || td.getDeviceIdHash().equals(deviceIdHash)) {
                        return Optional.of(td);
                    }
                }
            }
        }
        return Optional.empty();
    }

    /**
     * Step 2 of Login: Verify 6-digit Login OTP, issue JWT + Refresh Token, and register Trusted Device if Remember Me is enabled.
     */
    @Transactional
    public ApiResponse<AuthBundle> verifyLoginOtpWithDevice(VerifyOtpRequest request, String userAgent, String ipAddress) {
        if (request.getEmail() == null || request.getEmail().isBlank() ||
            request.getOtp() == null || request.getOtp().isBlank()) {
            return ApiResponse.error("Email and 6-digit Login OTP are required.");
        }

        Optional<User> userOpt = userRepository.findByEmail(request.getEmail().trim().toLowerCase());
        if (userOpt.isEmpty()) {
            return ApiResponse.error("User not found.");
        }

        User user = userOpt.get();
        if (!verifyOtpHash(user.getLoginOtp(), request.getOtp())) {
            return ApiResponse.error("Invalid login OTP. Please check your email and try again.");
        }
        if (user.getLoginOtpExpiry() == null || user.getLoginOtpExpiry().isBefore(LocalDateTime.now())) {
            return ApiResponse.error("Login OTP has expired. Please sign in again to get a fresh OTP.");
        }

        user.setLoginOtp(null);
        user.setLoginOtpExpiry(null);
        userRepository.save(user);

        String deviceIdHash = resolveDeviceIdHash(request.getDeviceId());
        String deviceName = resolveDeviceName(request.getDeviceName(), userAgent);
        String rawTrustedDeviceToken = null;

        if (request.isRememberMe()) {
            rawTrustedDeviceToken = tokenCryptoService.generateOpaqueToken(32);
            String tokenHash = tokenCryptoService.hashSha256(rawTrustedDeviceToken);

            TrustedDevice td = (!deviceIdHash.isEmpty())
                    ? trustedDeviceRepository.findByUserIdAndDeviceIdHashAndRevokedFalse(user.getId(), deviceIdHash)
                            .orElseGet(TrustedDevice::new)
                    : new TrustedDevice();

            td.setUser(user);
            td.setDeviceIdHash(deviceIdHash.isEmpty() ? tokenCryptoService.hmacHash(UUID.randomUUID().toString()) : deviceIdHash);
            td.setDeviceTokenHash(tokenHash);
            td.setDeviceName(deviceName);
            td.setUserAgent(userAgent != null && userAgent.length() > 490 ? userAgent.substring(0, 490) : userAgent);
            td.setIpAddress(ipAddress);
            td.setTrustedExpiresAt(LocalDateTime.now().plusDays(trustedDeviceDays));
            td.setLastUsedAt(LocalDateTime.now());
            td.setRevoked(false);
            trustedDeviceRepository.save(td);
        }

        AuthBundle bundle = createSessionBundle(user, deviceIdHash, deviceName, ipAddress, request.isRememberMe(), rawTrustedDeviceToken);
        return ApiResponse.success("Login verified!", bundle);
    }

    private AuthBundle createSessionBundle(User user, String deviceIdHash, String deviceName,
                                           String ipAddress, boolean rememberMe, String rawTrustedDeviceToken) {
        String rawRefreshToken = tokenCryptoService.generateOpaqueToken(40);
        String refreshHash = tokenCryptoService.hashSha256(rawRefreshToken);

        RefreshSession session = new RefreshSession();
        session.setUser(user);
        session.setTokenHash(refreshHash);
        session.setTokenFamily(UUID.randomUUID().toString());
        session.setDeviceIdHash(deviceIdHash);
        session.setDeviceName(deviceName);
        session.setIpAddress(ipAddress);
        session.setRememberMe(rememberMe);
        session.setExpiresAt(rememberMe
                ? LocalDateTime.now().plusDays(rememberMeDays)
                : LocalDateTime.now().plusHours(sessionHours));
        session.setLastUsedAt(LocalDateTime.now());
        session.setRevoked(false);
        refreshSessionRepository.save(session);

        // Keep legacy sessionToken fields synchronized
        LocalDateTime legacyExp = rememberMe
                ? LocalDateTime.now().plusDays(rememberMeDays)
                : LocalDateTime.now().plusHours(sessionHours);
        user.setSessionToken(refreshHash.substring(0, 32));
        user.setSessionExpiresAt(legacyExp);
        User savedUser = userRepository.save(user);

        UserResponse userResp = buildAuthUserResponse(savedUser, deviceIdHash, rememberMe);
        return new AuthBundle(userResp, rawRefreshToken, rawTrustedDeviceToken, rememberMe);
    }

    private UserResponse buildAuthUserResponse(User user, String deviceIdHash, boolean rememberMe) {
        UserResponse resp = UserResponse.fromUser(user);
        String jwt = jwtService.generateAccessToken(user, deviceIdHash);
        long expMs = System.currentTimeMillis() + (jwtService.getAccessExpirationSeconds() * 1000L);
        resp.setAccessToken(jwt);
        resp.setAccessTokenExpiresAt(expMs);
        resp.setRememberMe(rememberMe);
        if (user.getSessionExpiresAt() != null) {
            resp.setSessionExpiresAt(user.getSessionExpiresAt().atZone(ZoneId.systemDefault()).toInstant().toEpochMilli());
        }
        return resp;
    }

    /**
     * Rotates the HttpOnly refresh token and issues a fresh short-lived JWT access token.
     */
    @Transactional
    public ApiResponse<AuthBundle> refreshSession(String rawRefreshToken, String rawDeviceId, String ipAddress) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) {
            return ApiResponse.error("Refresh token missing.");
        }

        String tokenHash = tokenCryptoService.hashSha256(rawRefreshToken.trim());
        Optional<RefreshSession> sessionOpt = refreshSessionRepository.findByTokenHash(tokenHash);
        if (sessionOpt.isEmpty()) {
            return ApiResponse.error("Invalid refresh session.");
        }

        RefreshSession existing = sessionOpt.get();
        if (Boolean.TRUE.equals(existing.getRevoked())) {
            // Reuse detection! Revoke entire token family and force OTP on this device
            refreshSessionRepository.revokeFamily(existing.getTokenFamily());
            if (existing.getDeviceIdHash() != null && !existing.getDeviceIdHash().isBlank()) {
                trustedDeviceRepository.findByUserIdAndDeviceIdHashAndRevokedFalse(existing.getUser().getId(), existing.getDeviceIdHash())
                        .ifPresent(td -> {
                            td.setRevoked(true);
                            trustedDeviceRepository.save(td);
                        });
            }
            return ApiResponse.error("Suspicious refresh token reuse detected. Session revoked; please sign in again.");
        }

        if (existing.getExpiresAt() == null || existing.getExpiresAt().isBefore(LocalDateTime.now())) {
            existing.setRevoked(true);
            refreshSessionRepository.save(existing);
            return ApiResponse.error("Refresh session expired. Please sign in again.");
        }

        User user = existing.getUser();
        boolean rememberMe = Boolean.TRUE.equals(existing.getRememberMe());

        // Rotate: revoke old refresh token, create new one in same family
        existing.setRevoked(true);
        refreshSessionRepository.save(existing);

        String nextRawRefresh = tokenCryptoService.generateOpaqueToken(40);
        String nextHash = tokenCryptoService.hashSha256(nextRawRefresh);

        RefreshSession nextSession = new RefreshSession();
        nextSession.setUser(user);
        nextSession.setTokenHash(nextHash);
        nextSession.setTokenFamily(existing.getTokenFamily());
        nextSession.setDeviceIdHash(existing.getDeviceIdHash());
        nextSession.setDeviceName(existing.getDeviceName());
        nextSession.setIpAddress(ipAddress != null ? ipAddress : existing.getIpAddress());
        nextSession.setRememberMe(rememberMe);
        nextSession.setExpiresAt(rememberMe
                ? LocalDateTime.now().plusDays(rememberMeDays)
                : LocalDateTime.now().plusHours(sessionHours));
        nextSession.setLastUsedAt(LocalDateTime.now());
        nextSession.setRevoked(false);
        refreshSessionRepository.save(nextSession);

        // Update trusted device lastUsedAt if present
        String deviceIdHash = existing.getDeviceIdHash() != null ? existing.getDeviceIdHash() : resolveDeviceIdHash(rawDeviceId);
        if (!deviceIdHash.isEmpty()) {
            trustedDeviceRepository.findByUserIdAndDeviceIdHashAndRevokedFalse(user.getId(), deviceIdHash)
                    .ifPresent(td -> {
                        td.setLastUsedAt(LocalDateTime.now());
                        trustedDeviceRepository.save(td);
                    });
        }

        UserResponse userResp = buildAuthUserResponse(user, deviceIdHash, rememberMe);
        return ApiResponse.success("Session refreshed.", new AuthBundle(userResp, nextRawRefresh, null, rememberMe));
    }

    public ApiResponse<UserResponse> validateSession(Long userId, String token, String bearerJwt) {
        // Support validating JWT access token first
        if (bearerJwt != null && !bearerJwt.isBlank()) {
            Map<String, Object> claims = jwtService.parseAndValidate(bearerJwt);
            if (claims != null) {
                Long claimUserId = Long.valueOf(String.valueOf(claims.get("sub")));
                Optional<User> userOpt = userRepository.findById(claimUserId);
                if (userOpt.isPresent()) {
                    UserResponse resp = UserResponse.fromUser(userOpt.get());
                    resp.setAccessToken(bearerJwt);
                    resp.setAccessTokenExpiresAt(Long.parseLong(String.valueOf(claims.get("exp"))) * 1000L);
                    return ApiResponse.success("JWT session valid.", resp);
                }
            }
        }

        if (userId == null || token == null || token.isBlank()) {
            return ApiResponse.error("Session missing.");
        }
        Optional<User> userOpt = userRepository.findById(userId);
        if (userOpt.isEmpty()) {
            return ApiResponse.error("User not found.");
        }

        User user = userOpt.get();
        if (user.getSessionToken() == null || !user.getSessionToken().equals(token)) {
            return ApiResponse.error("Invalid session token.");
        }
        if (user.getSessionExpiresAt() == null || user.getSessionExpiresAt().isBefore(LocalDateTime.now())) {
            return ApiResponse.error("Session expired. Please sign in again.");
        }

        return ApiResponse.success("Session valid.", UserResponse.fromUser(user));
    }

    /**
     * Logs out ONLY the active refresh session on this device.
     * Deliberately preserves TrustedDevice verification so Remember Me devices can sign back in without OTP!
     */
    @Transactional
    public ApiResponse<String> logoutCurrentSession(Long userId, String rawRefreshToken) {
        if (rawRefreshToken != null && !rawRefreshToken.isBlank()) {
            String hash = tokenCryptoService.hashSha256(rawRefreshToken.trim());
            refreshSessionRepository.findByTokenHash(hash).ifPresent(rs -> {
                rs.setRevoked(true);
                refreshSessionRepository.save(rs);
            });
        }
        if (userId != null) {
            userRepository.findById(userId).ifPresent(user -> {
                user.setSessionToken(null);
                user.setSessionExpiresAt(null);
                userRepository.save(user);
            });
        }
        return ApiResponse.success("Logged out cleanly. Your trusted device preference is preserved.", null);
    }

    /**
     * Logs out from ALL devices: revokes all refresh sessions AND revokes all trusted devices.
     */
    @Transactional
    public ApiResponse<String> logoutAllDevices(Long userId) {
        if (userId == null) {
            return ApiResponse.error("User ID is required.");
        }
        refreshSessionRepository.revokeAllByUserId(userId);
        trustedDeviceRepository.revokeAllByUserId(userId);
        userRepository.findById(userId).ifPresent(user -> {
            user.setSessionToken(null);
            user.setSessionExpiresAt(null);
            userRepository.save(user);
        });
        return ApiResponse.success("Logged out from all devices and revoked all trusted devices.", null);
    }

    public ApiResponse<List<Map<String, Object>>> getTrustedDevices(Long userId, String currentRawDeviceId, String rawTrustedCookie) {
        if (userId == null) {
            return ApiResponse.error("User ID is required.");
        }
        String currentDeviceIdHash = resolveDeviceIdHash(currentRawDeviceId);
        String currentCookieHash = (rawTrustedCookie != null && !rawTrustedCookie.isBlank())
                ? tokenCryptoService.hashSha256(rawTrustedCookie.trim())
                : "";

        List<TrustedDevice> list = trustedDeviceRepository
                .findByUserIdAndRevokedFalseAndTrustedExpiresAtAfterOrderByLastUsedAtDesc(userId, LocalDateTime.now());

        List<Map<String, Object>> result = new ArrayList<>();
        for (TrustedDevice td : list) {
            boolean isCurrent = (!currentCookieHash.isEmpty() && currentCookieHash.equals(td.getDeviceTokenHash()))
                    || (!currentDeviceIdHash.isEmpty() && currentDeviceIdHash.equals(td.getDeviceIdHash()));

            Map<String, Object> item = new LinkedHashMap<>();
            item.put("id", td.getId());
            item.put("deviceName", td.getDeviceName() != null ? td.getDeviceName() : "Trusted Browser");
            item.put("ipAddress", td.getIpAddress() != null ? td.getIpAddress() : "Unknown");
            item.put("createdAt", td.getCreatedAt());
            item.put("lastUsedAt", td.getLastUsedAt());
            item.put("trustedExpiresAt", td.getTrustedExpiresAt());
            item.put("currentDevice", isCurrent);
            result.add(item);
        }
        return ApiResponse.success("Trusted devices retrieved.", result);
    }

    @Transactional
    public ApiResponse<Map<String, Object>> revokeTrustedDevice(Long userId, Long deviceRecordId, String currentRawDeviceId, String rawTrustedCookie) {
        if (userId == null || deviceRecordId == null) {
            return ApiResponse.error("User ID and device ID are required.");
        }
        Optional<TrustedDevice> opt = trustedDeviceRepository.findById(deviceRecordId);
        if (opt.isEmpty()) {
            return ApiResponse.error("Trusted device not found.");
        }
        TrustedDevice td = opt.get();
        if (!td.getUser().getId().equals(userId)) {
            return ApiResponse.error("Unauthorized: You can only remove your own trusted devices.");
        }

        String currentDeviceIdHash = resolveDeviceIdHash(currentRawDeviceId);
        String currentCookieHash = (rawTrustedCookie != null && !rawTrustedCookie.isBlank())
                ? tokenCryptoService.hashSha256(rawTrustedCookie.trim())
                : "";
        boolean revokedCurrent = (!currentCookieHash.isEmpty() && currentCookieHash.equals(td.getDeviceTokenHash()))
                || (!currentDeviceIdHash.isEmpty() && currentDeviceIdHash.equals(td.getDeviceIdHash()));

        td.setRevoked(true);
        trustedDeviceRepository.save(td);
        if (td.getDeviceIdHash() != null && !td.getDeviceIdHash().isBlank()) {
            refreshSessionRepository.revokeByUserIdAndDeviceIdHash(userId, td.getDeviceIdHash());
        }

        return ApiResponse.success("Trusted device removed. Next login from that device will require OTP.",
                Map.of("revokedCurrent", revokedCurrent));
    }

    public ApiResponse<String> sendForgotPasswordOtp(String email) {
        if (email == null || email.trim().isBlank()) {
            return ApiResponse.error("Please enter your registered email address.");
        }

        Optional<User> userOpt = userRepository.findByEmail(email.trim().toLowerCase());
        if (userOpt.isEmpty()) {
            return ApiResponse.error("No account found with this email address.");
        }

        User user = userOpt.get();
        String otp = generateSixDigitOtp();
        user.setResetOtp(hashOtp(otp));
        user.setResetOtpExpiry(LocalDateTime.now().plusMinutes(10));
        userRepository.save(user);

        boolean sentViaSmtp = emailService.sendOtpEmail(user.getEmail(), user.getFullName(), otp);
        if (sentViaSmtp) {
            return ApiResponse.success("A 6-digit verification code has been sent to " + user.getEmail() + "!", null);
        } else {
            return ApiResponse.error("Could not send verification OTP email to " + user.getEmail() + ". Please check Gmail SMTP credentials in application.properties.");
        }
    }

    /**
     * Password reset revokes all active refresh sessions and trusted devices so every device must re-verify OTP.
     */
    @Transactional
    public ApiResponse<String> resetPassword(ResetPasswordRequest request) {
        if (request.getEmail() == null || request.getEmail().isBlank() ||
            request.getOtp() == null || request.getOtp().isBlank()) {
            return ApiResponse.error("Email and 6-digit OTP are required.");
        }
        if (request.getNewPassword() == null || request.getNewPassword().length() < 6) {
            return ApiResponse.error("New password must be at least 6 characters.");
        }

        Optional<User> userOpt = userRepository.findByEmail(request.getEmail().trim().toLowerCase());
        if (userOpt.isEmpty()) {
            return ApiResponse.error("No account found with this email address.");
        }

        User user = userOpt.get();
        if (!verifyOtpHash(user.getResetOtp(), request.getOtp())) {
            return ApiResponse.error("Invalid OTP code. Please check and try again.");
        }
        if (user.getResetOtpExpiry() == null || user.getResetOtpExpiry().isBefore(LocalDateTime.now())) {
            return ApiResponse.error("OTP code has expired. Please request a new one.");
        }

        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        user.setResetOtp(null);
        user.setResetOtpExpiry(null);
        user.setSessionToken(null);
        user.setSessionExpiresAt(null);
        userRepository.save(user);

        // Require OTP again on all devices after password change
        refreshSessionRepository.revokeAllByUserId(user.getId());
        trustedDeviceRepository.revokeAllByUserId(user.getId());

        return ApiResponse.success("Password reset successful! All devices will verify OTP on next sign in.", null);
    }

    /**
     * Allows any authenticated user to permanently delete their own account after confirming their password.
     */
    @Transactional
    public ApiResponse<String> deleteOwnAccount(Long userId, String password) {
        if (userId == null) {
            return ApiResponse.error("User ID is required.");
        }
        if (password == null || password.isBlank()) {
            return ApiResponse.error("Please enter your current password to confirm account deletion.");
        }

        Optional<User> userOpt = userRepository.findById(userId);
        if (userOpt.isEmpty()) {
            return ApiResponse.error("Account not found.");
        }

        User user = userOpt.get();
        if (!passwordEncoder.matches(password, user.getPasswordHash())) {
            return ApiResponse.error("Incorrect password. Account deletion cancelled.");
        }

        String deletedEmail = user.getEmail();
        adminService.purgeUserAndRelatedData(user);
        return ApiResponse.success("Your account (" + deletedEmail + ") has been permanently deleted.", null);
    }

    private String resolveDeviceName(String clientDeviceName, String userAgent) {
        if (clientDeviceName != null && !clientDeviceName.isBlank()) {
            return clientDeviceName.trim();
        }
        if (userAgent == null || userAgent.isBlank()) {
            return "Web Browser";
        }
        String ua = userAgent.toLowerCase();
        String browser = ua.contains("edg") ? "Edge" : ua.contains("chrome") ? "Chrome" : ua.contains("firefox") ? "Firefox" : ua.contains("safari") ? "Safari" : "Browser";
        String os = ua.contains("windows") ? "Windows" : ua.contains("mac") ? "macOS" : ua.contains("android") ? "Android" : ua.contains("iphone") || ua.contains("ipad") ? "iOS" : ua.contains("linux") ? "Linux" : "Device";
        return browser + " on " + os;
    }
}
