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

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}