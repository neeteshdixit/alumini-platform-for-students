package com.alumniconnect.dto;

import com.alumniconnect.model.User;
import java.time.ZoneId;

public class UserResponse {
    private Long id;
    private String fullName;
    private String email;
    private String role;
    private String college;
    private String rollNumber;
    private String branch;
    private String company;
    private String designation;
    private String batch;
    private String batchStart;
    private String batchEnd;
    private Boolean alumniVerified;
    private String verificationDocumentUrl;
    private String bio;
    private String profilePicture;
    private String coverImage;
    private String headline;
    private String skills;
    private String education;
    private Boolean emailVerified;
    private String sessionToken;
    private Long sessionExpiresAt;
    private String accessToken;
    private Long accessTokenExpiresAt;
    private boolean rememberMe;

    public UserResponse() {}

    public static UserResponse fromUser(User user) {
        UserResponse resp = new UserResponse();
        resp.setId(user.getId());
        resp.setFullName(user.getFullName());
        resp.setEmail(user.getEmail());
        resp.setRole(user.getRole());
        resp.setCollege(user.getCollege());
        resp.setRollNumber(user.getRollNumber());
        resp.setBranch(user.getBranch());
        resp.setCompany(user.getCompany());
        resp.setDesignation(user.getDesignation());
        resp.setBatch(user.getBatch());
        resp.setBatchStart(user.getBatchStart());
        resp.setBatchEnd(user.getBatchEnd());
        resp.setAlumniVerified(user.getAlumniVerified());
        resp.setVerificationDocumentUrl(user.getVerificationDocumentUrl());
        resp.setBio(user.getBio());
        resp.setProfilePicture(user.getProfilePicture());
        resp.setCoverImage(user.getCoverImage());
        resp.setHeadline(user.getHeadline());
        resp.setSkills(user.getSkills());
        resp.setEducation(user.getEducation());
        resp.setEmailVerified(user.getEmailVerified() == null || user.getEmailVerified());
        resp.setSessionToken(user.getSessionToken());
        if (user.getSessionExpiresAt() != null) {
            resp.setSessionExpiresAt(
                user.getSessionExpiresAt().atZone(ZoneId.systemDefault()).toInstant().toEpochMilli()
            );
        }
        return resp;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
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

    public Boolean getEmailVerified() { return emailVerified; }
    public void setEmailVerified(Boolean emailVerified) { this.emailVerified = emailVerified; }

    public String getSessionToken() { return sessionToken; }
    public void setSessionToken(String sessionToken) { this.sessionToken = sessionToken; }

    public Long getSessionExpiresAt() { return sessionExpiresAt; }
    public void setSessionExpiresAt(Long sessionExpiresAt) { this.sessionExpiresAt = sessionExpiresAt; }

    public String getAccessToken() { return accessToken; }
    public void setAccessToken(String accessToken) { this.accessToken = accessToken; }

    public Long getAccessTokenExpiresAt() { return accessTokenExpiresAt; }
    public void setAccessTokenExpiresAt(Long accessTokenExpiresAt) { this.accessTokenExpiresAt = accessTokenExpiresAt; }

    public boolean isRememberMe() { return rememberMe; }
    public void setRememberMe(boolean rememberMe) { this.rememberMe = rememberMe; }
}