package com.alumniconnect.dto;

public class SignupRequest {
    private String fullName;
    private String email;
    private String password;
    private String college;
    private String role; // "student" ya "alumni"
    private String rollNumber;
    private String branch;
    private String company;
    private String designation;
    private String batch;
    private String batchStart;
    private String batchEnd;
    private String verificationDocumentUrl;

    public SignupRequest() {}

    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }
    public String getCollege() { return college; }
    public void setCollege(String college) { this.college = college; }
    public String getRole() { return role; }
    public void setRole(String role) { this.role = role; }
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

    public String getVerificationDocumentUrl() { return verificationDocumentUrl; }
    public void setVerificationDocumentUrl(String verificationDocumentUrl) { this.verificationDocumentUrl = verificationDocumentUrl; }
}