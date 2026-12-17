package com.alumniconnect.dto;

public class LoginResponse {
    private boolean otpRequired;
    private boolean emailVerificationRequired;
    private boolean trustedDevice;
    private String email;
    private UserResponse user;

    public LoginResponse() {}

    public boolean isOtpRequired() { return otpRequired; }
    public void setOtpRequired(boolean otpRequired) { this.otpRequired = otpRequired; }

    public boolean isEmailVerificationRequired() { return emailVerificationRequired; }
    public void setEmailVerificationRequired(boolean emailVerificationRequired) { this.emailVerificationRequired = emailVerificationRequired; }

    public boolean isTrustedDevice() { return trustedDevice; }
    public void setTrustedDevice(boolean trustedDevice) { this.trustedDevice = trustedDevice; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public UserResponse getUser() { return user; }
    public void setUser(UserResponse user) { this.user = user; }
}
