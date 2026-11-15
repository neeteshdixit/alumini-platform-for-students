package com.alumniconnect.dto;

import com.alumniconnect.model.Experience;

public class ExperienceDto {
    private Long id;
    private Long userId;
    private String title;
    private String company;
    private String location;
    private String startDate;
    private String endDate;
    private Boolean currentlyWorking;
    private String description;

    public ExperienceDto() {}

    public static ExperienceDto fromEntity(Experience exp) {
        ExperienceDto dto = new ExperienceDto();
        dto.setId(exp.getId());
        if (exp.getUser() != null) {
            dto.setUserId(exp.getUser().getId());
        }
        dto.setTitle(exp.getTitle());
        dto.setCompany(exp.getCompany());
        dto.setLocation(exp.getLocation());
        dto.setStartDate(exp.getStartDate());
        dto.setEndDate(exp.getEndDate());
        dto.setCurrentlyWorking(exp.getCurrentlyWorking());
        dto.setDescription(exp.getDescription());
        return dto;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getCompany() { return company; }
    public void setCompany(String company) { this.company = company; }

    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }

    public String getStartDate() { return startDate; }
    public void setStartDate(String startDate) { this.startDate = startDate; }

    public String getEndDate() { return endDate; }
    public void setEndDate(String endDate) { this.endDate = endDate; }

    public Boolean getCurrentlyWorking() { return currentlyWorking; }
    public void setCurrentlyWorking(Boolean currentlyWorking) { this.currentlyWorking = currentlyWorking; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
}
