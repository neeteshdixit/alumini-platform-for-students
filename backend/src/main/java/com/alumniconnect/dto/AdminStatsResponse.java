package com.alumniconnect.dto;

public class AdminStatsResponse {
    private long totalUsers;
    private long totalStudents;
    private long totalAlumni;
    private long totalPosts;
    private long totalConnections;
    private boolean adminExists;
    private String adminEmail;

    public AdminStatsResponse() {}

    public long getTotalUsers() { return totalUsers; }
    public void setTotalUsers(long totalUsers) { this.totalUsers = totalUsers; }

    public long getTotalStudents() { return totalStudents; }
    public void setTotalStudents(long totalStudents) { this.totalStudents = totalStudents; }

    public long getTotalAlumni() { return totalAlumni; }
    public void setTotalAlumni(long totalAlumni) { this.totalAlumni = totalAlumni; }

    public long getTotalPosts() { return totalPosts; }
    public void setTotalPosts(long totalPosts) { this.totalPosts = totalPosts; }

    public long getTotalConnections() { return totalConnections; }
    public void setTotalConnections(long totalConnections) { this.totalConnections = totalConnections; }

    public boolean isAdminExists() { return adminExists; }
    public void setAdminExists(boolean adminExists) { this.adminExists = adminExists; }

    public String getAdminEmail() { return adminEmail; }
    public void setAdminEmail(String adminEmail) { this.adminEmail = adminEmail; }
}
