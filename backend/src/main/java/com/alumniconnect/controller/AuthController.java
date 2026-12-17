package com.alumniconnect.controller;

import com.alumniconnect.dto.*;
import com.alumniconnect.service.AuthService;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private static final String REFRESH_COOKIE_NAME = "ac_refresh_token";
    private static final String TRUSTED_DEVICE_COOKIE_NAME = "ac_trusted_device";

    private final AuthService authService;

    @Value("${auth.refresh.remember-me-days:30}")
    private int rememberMeDays;

    @Value("${auth.trusted-device.days:30}")
    private int trustedDeviceDays;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/signup")
    public ResponseEntity<ApiResponse<UserResponse>> signup(@RequestBody SignupRequest request) {
        ApiResponse<UserResponse> response = authService.register(request);
        if (!response.isSuccess()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/verify-signup-otp")
    public ResponseEntity<ApiResponse<UserResponse>> verifySignupOtp(@RequestBody VerifyOtpRequest request) {
        ApiResponse<UserResponse> response = authService.verifySignupOtp(request);
        if (!response.isSuccess()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
        }
        return ResponseEntity.ok(response);
    }

    @PostMapping("/resend-signup-otp")
    public ResponseEntity<ApiResponse<String>> resendSignupOtp(@RequestBody ForgotPasswordRequest request) {
        ApiResponse<String> response = authService.resendSignupOtp(request.getEmail());
        if (!response.isSuccess()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
        }
        return ResponseEntity.ok(response);
    }

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<LoginResponse>> login(
            @RequestBody LoginRequest request,
            HttpServletRequest httpReq,
            HttpServletResponse httpRes) {
        String trustedCookie = readCookie(httpReq, TRUSTED_DEVICE_COOKIE_NAME);
        String userAgent = httpReq.getHeader("User-Agent");
        String ipAddress = extractClientIp(httpReq);

        ApiResponse<Map<String, Object>> svcResp = authService.loginWithDeviceCheck(request, trustedCookie, userAgent, ipAddress);
        if (!svcResp.isSuccess()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(ApiResponse.error(svcResp.getMessage()));
        }

        Map<String, Object> data = svcResp.getData();
        LoginResponse loginResponse = (LoginResponse) data.get("loginResponse");
        AuthService.AuthBundle bundle = (AuthService.AuthBundle) data.get("bundle");
        if (bundle != null) {
            attachAuthCookies(httpRes, bundle);
        }

        return ResponseEntity.ok(ApiResponse.success(svcResp.getMessage(), loginResponse));
    }

    @PostMapping("/verify-login-otp")
    public ResponseEntity<ApiResponse<UserResponse>> verifyLoginOtp(
            @RequestBody VerifyOtpRequest request,
            HttpServletRequest httpReq,
            HttpServletResponse httpRes) {
        String userAgent = httpReq.getHeader("User-Agent");
        String ipAddress = extractClientIp(httpReq);

        ApiResponse<AuthService.AuthBundle> svcResp = authService.verifyLoginOtpWithDevice(request, userAgent, ipAddress);
        if (!svcResp.isSuccess()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(ApiResponse.error(svcResp.getMessage()));
        }

        AuthService.AuthBundle bundle = svcResp.getData();
        attachAuthCookies(httpRes, bundle);
        return ResponseEntity.ok(ApiResponse.success(svcResp.getMessage(), bundle.userResponse));
    }

    @PostMapping("/refresh")
    public ResponseEntity<ApiResponse<UserResponse>> refresh(
            @RequestBody(required = false) Map<String, String> body,
            HttpServletRequest httpReq,
            HttpServletResponse httpRes) {
        String rawRefresh = readCookie(httpReq, REFRESH_COOKIE_NAME);
        String rawDeviceId = body != null ? body.get("deviceId") : null;
        String ipAddress = extractClientIp(httpReq);

        ApiResponse<AuthService.AuthBundle> svcResp = authService.refreshSession(rawRefresh, rawDeviceId, ipAddress);
        if (!svcResp.isSuccess()) {
            clearCookie(httpRes, REFRESH_COOKIE_NAME, "/api/auth");
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(ApiResponse.error(svcResp.getMessage()));
        }

        AuthService.AuthBundle bundle = svcResp.getData();
        attachRefreshCookie(httpRes, bundle.rawRefreshToken, bundle.rememberMe);
        return ResponseEntity.ok(ApiResponse.success(svcResp.getMessage(), bundle.userResponse));
    }

    @GetMapping("/session")
    public ResponseEntity<ApiResponse<UserResponse>> validateSession(
            @RequestParam(value = "userId", required = false) Long userId,
            @RequestParam(value = "token", required = false) String token,
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        String bearerJwt = (authHeader != null && authHeader.startsWith("Bearer "))
                ? authHeader.substring(7).trim()
                : null;
        ApiResponse<UserResponse> response = authService.validateSession(userId, token, bearerJwt);
        if (!response.isSuccess()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(response);
        }
        return ResponseEntity.ok(response);
    }

    @PostMapping("/logout")
    public ResponseEntity<ApiResponse<String>> logout(
            @RequestParam(value = "userId", required = false) Long userId,
            HttpServletRequest httpReq,
            HttpServletResponse httpRes) {
        String rawRefresh = readCookie(httpReq, REFRESH_COOKIE_NAME);
        ApiResponse<String> resp = authService.logoutCurrentSession(userId, rawRefresh);
        // Only clear refresh token cookie; keep TRUSTED_DEVICE_COOKIE_NAME so trusted devices skip OTP on next login!
        clearCookie(httpRes, REFRESH_COOKIE_NAME, "/api/auth");
        return ResponseEntity.ok(resp);
    }

    @PostMapping("/logout-all")
    public ResponseEntity<ApiResponse<String>> logoutAll(
            @RequestParam("userId") Long userId,
            HttpServletResponse httpRes) {
        ApiResponse<String> resp = authService.logoutAllDevices(userId);
        clearCookie(httpRes, REFRESH_COOKIE_NAME, "/api/auth");
        clearCookie(httpRes, TRUSTED_DEVICE_COOKIE_NAME, "/api/auth");
        if (!resp.isSuccess()) {
            return ResponseEntity.badRequest().body(resp);
        }
        return ResponseEntity.ok(resp);
    }

    @GetMapping("/devices")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> getTrustedDevices(
            @RequestParam("userId") Long userId,
            @RequestParam(value = "deviceId", required = false) String deviceId,
            HttpServletRequest httpReq) {
        String trustedCookie = readCookie(httpReq, TRUSTED_DEVICE_COOKIE_NAME);
        ApiResponse<List<Map<String, Object>>> resp = authService.getTrustedDevices(userId, deviceId, trustedCookie);
        if (!resp.isSuccess()) {
            return ResponseEntity.badRequest().body(resp);
        }
        return ResponseEntity.ok(resp);
    }

    @DeleteMapping("/devices/{deviceId}")
    public ResponseEntity<ApiResponse<Map<String, Object>>> revokeTrustedDevice(
            @PathVariable("deviceId") Long deviceRecordId,
            @RequestParam("userId") Long userId,
            @RequestParam(value = "currentDeviceId", required = false) String currentDeviceId,
            HttpServletRequest httpReq,
            HttpServletResponse httpRes) {
        String trustedCookie = readCookie(httpReq, TRUSTED_DEVICE_COOKIE_NAME);
        ApiResponse<Map<String, Object>> resp = authService.revokeTrustedDevice(userId, deviceRecordId, currentDeviceId, trustedCookie);
        if (!resp.isSuccess()) {
            return ResponseEntity.badRequest().body(resp);
        }
        if (Boolean.TRUE.equals(resp.getData().get("revokedCurrent"))) {
            clearCookie(httpRes, REFRESH_COOKIE_NAME, "/api/auth");
            clearCookie(httpRes, TRUSTED_DEVICE_COOKIE_NAME, "/api/auth");
        }
        return ResponseEntity.ok(resp);
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<ApiResponse<String>> forgotPassword(@RequestBody ForgotPasswordRequest request) {
        ApiResponse<String> response = authService.sendForgotPasswordOtp(request.getEmail());
        if (!response.isSuccess()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
        }
        return ResponseEntity.ok(response);
    }

    @PostMapping("/reset-password")
    public ResponseEntity<ApiResponse<String>> resetPassword(
            @RequestBody ResetPasswordRequest request,
            HttpServletResponse httpRes) {
        ApiResponse<String> response = authService.resetPassword(request);
        if (!response.isSuccess()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
        }
        clearCookie(httpRes, REFRESH_COOKIE_NAME, "/api/auth");
        clearCookie(httpRes, TRUSTED_DEVICE_COOKIE_NAME, "/api/auth");
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/account")
    public ResponseEntity<ApiResponse<String>> deleteOwnAccount(
            @RequestBody Map<String, Object> body,
            HttpServletResponse httpRes) {
        Long userId = body != null && body.get("userId") != null
                ? Long.valueOf(String.valueOf(body.get("userId")))
                : null;
        String password = body != null && body.get("password") != null
                ? String.valueOf(body.get("password"))
                : null;

        ApiResponse<String> response = authService.deleteOwnAccount(userId, password);
        if (!response.isSuccess()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
        }
        clearCookie(httpRes, REFRESH_COOKIE_NAME, "/api/auth");
        clearCookie(httpRes, TRUSTED_DEVICE_COOKIE_NAME, "/api/auth");
        return ResponseEntity.ok(response);
    }

    private void attachAuthCookies(HttpServletResponse res, AuthService.AuthBundle bundle) {
        if (bundle.rawRefreshToken != null) {
            attachRefreshCookie(res, bundle.rawRefreshToken, bundle.rememberMe);
        }
        if (bundle.rawTrustedDeviceToken != null) {
            ResponseCookie deviceCookie = ResponseCookie.from(TRUSTED_DEVICE_COOKIE_NAME, bundle.rawTrustedDeviceToken)
                    .httpOnly(true)
                    .secure(true)
                    .sameSite("Lax")
                    .path("/api/auth")
                    .maxAge(Duration.ofDays(trustedDeviceDays))
                    .build();
            res.addHeader(HttpHeaders.SET_COOKIE, deviceCookie.toString());
        }
    }

    private void attachRefreshCookie(HttpServletResponse res, String rawRefreshToken, boolean rememberMe) {
        ResponseCookie.ResponseCookieBuilder builder = ResponseCookie.from(REFRESH_COOKIE_NAME, rawRefreshToken)
                .httpOnly(true)
                .secure(true)
                .sameSite("Lax")
                .path("/api/auth");
        if (rememberMe) {
            builder.maxAge(Duration.ofDays(rememberMeDays));
        }
        res.addHeader(HttpHeaders.SET_COOKIE, builder.build().toString());
    }

    private void clearCookie(HttpServletResponse res, String name, String path) {
        ResponseCookie cleared = ResponseCookie.from(name, "")
                .httpOnly(true)
                .secure(true)
                .sameSite("Lax")
                .path(path)
                .maxAge(0)
                .build();
        res.addHeader(HttpHeaders.SET_COOKIE, cleared.toString());
    }

    private String readCookie(HttpServletRequest req, String name) {
        Cookie[] cookies = req.getCookies();
        if (cookies == null) return null;
        for (Cookie c : cookies) {
            if (name.equals(c.getName())) {
                return c.getValue();
            }
        }
        return null;
    }

    private String extractClientIp(HttpServletRequest req) {
        String forwarded = req.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return req.getRemoteAddr();
    }
}
