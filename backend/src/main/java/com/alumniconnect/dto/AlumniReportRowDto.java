package com.alumniconnect.dto;

/**
 * Public-safe projection representing one alumnus row in Admin Alumni Reports.
 * Deliberately excludes passwords, OTPs, and session/auth secrets.
 */
public class AlumniReportRowDto {
    private Long id;
    private String fullName;
    private String email;
    private String department;
    private Integer passingYear;
    private String batch;
    private String company;
    private String designation;
    private String location;
    private String employmentStatus;
    private Boolean alumniVerified;
    private String college;
    private String profilePath;

    public AlumniReportRowDto() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getDepartment() { return department; }
    public void setDepartment(String department) { this.department = department; }

    public Integer getPassingYear() { return passingYear; }
    public void setPassingYear(Integer passingYear) { this.passingYear = passingYear; }

    public String getBatch() { return batch; }
    public void setBatch(String batch) { this.batch = batch; }

    public String getCompany() { return company; }
    public void setCompany(String company) { this.company = company; }

    public String getDesignation() { return designation; }
    public void setDesignation(String designation) { this.designation = designation; }

    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }

    public String getEmploymentStatus() { return employmentStatus; }
    public void setEmploymentStatus(String employmentStatus) { this.employmentStatus = employmentStatus; }

    public Boolean getAlumniVerified() { return alumniVerified; }
    public void setAlumniVerified(Boolean alumniVerified) { this.alumniVerified = alumniVerified; }

    public String getCollege() { return college; }
    public void setCollege(String college) { this.college = college; }

    public String getProfilePath() { return profilePath; }
    public void setProfilePath(String profilePath) { this.profilePath = profilePath; }
}
