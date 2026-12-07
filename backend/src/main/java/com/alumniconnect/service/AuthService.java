package com.alumniconnect.service;

import com.alumniconnect.dto.ApiResponse;
import com.alumniconnect.dto.LoginRequest;
import com.alumniconnect.dto.LoginResponse;
import com.alumniconnect.dto.ResetPasswordRequest;
import com.alumniconnect.dto.SignupRequest;
import com.alumniconnect.dto.UserResponse;
import com.alumniconnect.dto.VerifyOtpRequest;
import com.alumniconnect.model.User;
import com.alumniconnect.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;

@Service
public class AuthService {

    public static final int SESSION_DURATION_HOURS = 2;

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmailService emailService;
    private final SecureRandom secureRandom = new SecureRandom();

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder, EmailService emailService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.emailService = emailService;
    }

    private String generateSixDigitOtp() {
        return String.format("%06d", secureRandom.nextInt(1_000_000));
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
            // Allow overwriting unverified draft registration and re-sending OTP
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
            user.setCompany(request.getCompany());
            user.setDesignation(request.getDesignation());
            user.setVerificationDocumentUrl(request.getVerificationDocumentUrl());
            user.setAlumniVerified(false);
        } else if ("ADMIN".equals(role)) {
            user.setCompany("Platform Administration");
            user.setDesignation("Super Administrator");
            user.setAlumniVerified(true);
        }

        // Mark email unverified & generate signup verification OTP
        String otp = generateSixDigitOtp();
        user.setEmailVerified(false);
        user.setEmailOtp(otp);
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
        if (user.getEmailOtp() == null || !user.getEmailOtp().equals(request.getOtp().trim())) {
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
        user.setEmailOtp(otp);
        user.setEmailOtpExpiry(LocalDateTime.now().plusMinutes(10));
        userRepository.save(user);

        boolean sentViaSmtp = emailService.sendVerificationOtpEmail(user.getEmail(), user.getFullName(), otp, "SIGNUP");
        if (!sentViaSmtp) {
            return ApiResponse.error("Could not send verification OTP email to " + user.getEmail() + ". Please check Gmail SMTP credentials in application.properties.");
        }
        return ApiResponse.success("New verification OTP sent to " + user.getEmail() + "!", null);
    }

    /**
     * Step 1 of Login: Validate password, then send a 6-digit OTP to registered email.
     */
    public ApiResponse<LoginResponse> login(LoginRequest request) {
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

        // If user never verified their signup email, prompt signup OTP verification first
        if (Boolean.FALSE.equals(user.getEmailVerified())) {
            String signupOtp = generateSixDigitOtp();
            user.setEmailOtp(signupOtp);
            user.setEmailOtpExpiry(LocalDateTime.now().plusMinutes(10));
            userRepository.save(user);

            boolean sent = emailService.sendVerificationOtpEmail(user.getEmail(), user.getFullName(), signupOtp, "SIGNUP");
            if (!sent) {
                return ApiResponse.error("Your email is not verified yet, and we could not send the verification OTP email to " + user.getEmail() + ". Please check Gmail SMTP credentials in application.properties.");
            }
            LoginResponse resp = new LoginResponse();
            resp.setEmailVerificationRequired(true);
            resp.setOtpRequired(false);
            resp.setEmail(user.getEmail());

            return ApiResponse.success(
                    "Your email is not verified yet. A verification OTP has been sent to " + user.getEmail() + ".",
                    resp
            );
        }

        // Password correct & email verified -> issue 2FA Login OTP!
        String loginOtp = generateSixDigitOtp();
        user.setLoginOtp(loginOtp);
        user.setLoginOtpExpiry(LocalDateTime.now().plusMinutes(10));
        userRepository.save(user);

        boolean sentViaSmtp = emailService.sendVerificationOtpEmail(user.getEmail(), user.getFullName(), loginOtp, "LOGIN");
        if (!sentViaSmtp) {
            return ApiResponse.error("Could not send Login OTP email to " + user.getEmail() + ". Please check Gmail SMTP credentials in application.properties.");
        }

        LoginResponse resp = new LoginResponse();
        resp.setOtpRequired(true);
        resp.setEmailVerificationRequired(false);
        resp.setEmail(user.getEmail());

        return ApiResponse.success(
                "Password verified! Enter the 6-digit OTP sent to " + user.getEmail() + " to sign in.",
                resp
        );
    }

    /**
     * Step 2 of Login: Verify 6-digit Login OTP and grant a 2-hour persistent session.
     */
    public ApiResponse<UserResponse> verifyLoginOtp(VerifyOtpRequest request) {
        if (request.getEmail() == null || request.getEmail().isBlank() ||
            request.getOtp() == null || request.getOtp().isBlank()) {
            return ApiResponse.error("Email and 6-digit Login OTP are required.");
        }

        Optional<User> userOpt = userRepository.findByEmail(request.getEmail().trim().toLowerCase());
        if (userOpt.isEmpty()) {
            return ApiResponse.error("User not found.");
        }

        User user = userOpt.get();
        if (user.getLoginOtp() == null || !user.getLoginOtp().equals(request.getOtp().trim())) {
            return ApiResponse.error("Invalid login OTP. Please check your email and try again.");
        }
        if (user.getLoginOtpExpiry() == null || user.getLoginOtpExpiry().isBefore(LocalDateTime.now())) {
            return ApiResponse.error("Login OTP has expired. Please sign in again to get a fresh OTP.");
        }

        // Clear OTP & issue 2-hour active session
        user.setLoginOtp(null);
        user.setLoginOtpExpiry(null);
        user.setSessionToken(UUID.randomUUID().toString());
        user.setSessionExpiresAt(LocalDateTime.now().plusHours(SESSION_DURATION_HOURS));

        User loggedInUser = userRepository.save(user);
        return ApiResponse.success("Login verified! Active for the next 2 hours.", UserResponse.fromUser(loggedInUser));
    }

    public ApiResponse<UserResponse> validateSession(Long userId, String token) {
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
            return ApiResponse.error("Session expired after 2 hours. Please sign in again.");
        }

        return ApiResponse.success("Session valid.", UserResponse.fromUser(user));
    }

    public ApiResponse<String> logout(Long userId) {
        if (userId != null) {
            userRepository.findById(userId).ifPresent(user -> {
                user.setSessionToken(null);
                user.setSessionExpiresAt(null);
                userRepository.save(user);
            });
        }
        return ApiResponse.success("Logged out successfully.", null);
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
        user.setResetOtp(otp);
        user.setResetOtpExpiry(LocalDateTime.now().plusMinutes(10));
        userRepository.save(user);

        boolean sentViaSmtp = emailService.sendOtpEmail(user.getEmail(), user.getFullName(), otp);
        if (sentViaSmtp) {
            return ApiResponse.success("A 6-digit verification code has been sent to " + user.getEmail() + "!", null);
        } else {
            return ApiResponse.error("Could not send verification OTP email to " + user.getEmail() + ". Please check Gmail SMTP credentials in application.properties.");
        }
    }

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
        if (user.getResetOtp() == null || !user.getResetOtp().equals(request.getOtp().trim())) {
            return ApiResponse.error("Invalid OTP code. Please check and try again.");
        }
        if (user.getResetOtpExpiry() == null || user.getResetOtpExpiry().isBefore(LocalDateTime.now())) {
            return ApiResponse.error("OTP code has expired. Please request a new one.");
        }

        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        user.setResetOtp(null);
        user.setResetOtpExpiry(null);
        userRepository.save(user);

        return ApiResponse.success("Password reset successful! You can now sign in with your new password.", null);
    }
}
