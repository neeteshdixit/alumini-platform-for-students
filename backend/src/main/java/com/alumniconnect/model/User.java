package com.alumniconnect.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "full_name", nullable = false, length = 100)
    private String fullName;

    @Column(name = "email", nullable = false, unique = true, length = 150)
    private String email;

    @Column(name = "password_hash", nullable = false, length = 255)
    private String passwordHash;

    @Column(name = "role", nullable = false, length = 20)
    private String role; // "STUDENT" ya "ALUMNI"

    @Column(name = "college", nullable = false, length = 150)
    private String college;

    // Student fields
    @Column(name = "roll_number", length = 50)
    private String rollNumber;

    @Column(name = "branch", length = 100)
    private String branch;

    // Alumni fields
    @Column(name = "company", length = 100)
    private String company;

    @Column(name = "designation", length = 100)
    private String designation;

    @Column(name = "batch", length = 20)
    private String batch; // e.g. "2020 - 2024"

    @Column(name = "batch_start", length = 10)
    private String batchStart; // e.g. "2020"

    @Column(name = "batch_end", length = 10)
    private String batchEnd; // e.g. "2024"

    @Column(name = "alumni_verified")
    private Boolean alumniVerified = false;

    @Column(name = "verification_document_url", length = 500)
    private String verificationDocumentUrl;

    @Column(name = "bio", columnDefinition = "TEXT")
    private String bio;

    @Column(name = "profile_picture", length = 500)
    private String profilePicture;

    @Column(name = "cover_image", length = 500)
    private String coverImage;

    @Column(name = "headline", length = 200)
    private String headline;

    @Column(name = "skills", columnDefinition = "TEXT")
    private String skills;

    @Column(name = "education", columnDefinition = "TEXT")
    private String education;

    @Column(name = "reset_otp", length = 128)
    private String resetOtp;

    @Column(name = "reset_otp_expiry")
    private LocalDateTime resetOtpExpiry;

    @Column(name = "email_verified")
    private Boolean emailVerified = true; // New signups explicitly set to false until OTP verified

    @Column(name = "email_otp", length = 128)
    private String emailOtp;

    @Column(name = "email_otp_expiry")
    private LocalDateTime emailOtpExpiry;

    @Column(name = "login_otp", length = 128)
    private String loginOtp;

    @Column(name = "login_otp_expiry")
    private LocalDateTime loginOtpExpiry;

    @Column(name = "session_token", length = 120)
    private String sessionToken;

    @Column(name = "session_expires_at")
    private LocalDateTime sessionExpiresAt;

    @Column(name = "created_at")
    private LocalDateTime createdAt = LocalDateTime.now();

    public User() {}

    // Getters and Setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }

    public String getRole() { return role; }
    public void setRole(String role) { this.role = role; }

    public String getCollege() { return college; }
    public void setCollege(String college) { this.college = college; }

    public String getRollNumber() { return rollNumber; }
    public void setRollNumber(String rollNumber) { this.rollNumber = rollNumber; }

    public String getBranch() { return branch; }
    public void setBranch(String branch) { this.branch = branch; }

    public String getCompany() { return company; }
    public void setCompany(String company) { this.company = company; }

    public String getDesignation() { return designation; }
    public void setDesignation(String designation) { this.designation = designation; }

    public String getBatch() { return batch; }
    public void setBatch(String batch) { this.batch = batch; }

    public String getBatchStart() { return batchStart; }
    public void setBatchStart(String batchStart) { this.batchStart = batchStart; }

    public String getBatchEnd() { return batchEnd; }
    public void setBatchEnd(String batchEnd) { this.batchEnd = batchEnd; }

    public Boolean getAlumniVerified() { return alumniVerified; }
    public void setAlumniVerified(Boolean alumniVerified) { this.alumniVerified = alumniVerified; }

    public String getVerificationDocumentUrl() { return verificationDocumentUrl; }
    public void setVerificationDocumentUrl(String verificationDocumentUrl) { this.verificationDocumentUrl = verificationDocumentUrl; }

    public String getBio() { return bio; }
    public void setBio(String bio) { this.bio = bio; }

    public String getProfilePicture() { return profilePicture; }
    public void setProfilePicture(String profilePicture) { this.profilePicture = profilePicture; }

    public String getCoverImage() { return coverImage; }
    public void setCoverImage(String coverImage) { this.coverImage = coverImage; }

    public String getHeadline() { return headline; }
    public void setHeadline(String headline) { this.headline = headline; }

    public String getSkills() { return skills; }
    public void setSkills(String skills) { this.skills = skills; }

    public String getEducation() { return education; }
    public void setEducation(String education) { this.education = education; }

    public String getResetOtp() { return resetOtp; }
    public void setResetOtp(String resetOtp) { this.resetOtp = resetOtp; }

    public LocalDateTime getResetOtpExpiry() { return resetOtpExpiry; }
    public void setResetOtpExpiry(LocalDateTime resetOtpExpiry) { this.resetOtpExpiry = resetOtpExpiry; }

    public Boolean getEmailVerified() { return emailVerified; }
    public void setEmailVerified(Boolean emailVerified) { this.emailVerified = emailVerified; }

    public String getEmailOtp() { return emailOtp; }
    public void setEmailOtp(String emailOtp) { this.emailOtp = emailOtp; }

    public LocalDateTime getEmailOtpExpiry() { return emailOtpExpiry; }
    public void setEmailOtpExpiry(LocalDateTime emailOtpExpiry) { this.emailOtpExpiry = emailOtpExpiry; }

    public String getLoginOtp() { return loginOtp; }
    public void setLoginOtp(String loginOtp) { this.loginOtp = loginOtp; }

    public LocalDateTime getLoginOtpExpiry() { return loginOtpExpiry; }
    public void setLoginOtpExpiry(LocalDateTime loginOtpExpiry) { this.loginOtpExpiry = loginOtpExpiry; }

    public String getSessionToken() { return sessionToken; }
    public void setSessionToken(String sessionToken) { this.sessionToken = sessionToken; }

    public LocalDateTime getSessionExpiresAt() { return sessionExpiresAt; }
    public void setSessionExpiresAt(LocalDateTime sessionExpiresAt) { this.sessionExpiresAt = sessionExpiresAt; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}