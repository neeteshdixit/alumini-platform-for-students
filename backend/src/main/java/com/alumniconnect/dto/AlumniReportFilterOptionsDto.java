package com.alumniconnect.dto;

import java.util.List;

/**
 * Dynamic filter dropdown values extracted from the live alumni database.
 */
public class AlumniReportFilterOptionsDto {
    private List<String> departments;
    private List<Integer> passingYears;
    private List<String> companies;
    private List<String> locations;
    private List<String> employmentStatuses;
    private List<String> genders;

    public AlumniReportFilterOptionsDto() {}

    public List<String> getDepartments() { return departments; }
    public void setDepartments(List<String> departments) { this.departments = departments; }

    public List<Integer> getPassingYears() { return passingYears; }
    public void setPassingYears(List<Integer> passingYears) { this.passingYears = passingYears; }

    public List<String> getCompanies() { return companies; }
    public void setCompanies(List<String> companies) { this.companies = companies; }

    public List<String> getLocations() { return locations; }
    public void setLocations(List<String> locations) { this.locations = locations; }

    public List<String> getEmploymentStatuses() { return employmentStatuses; }
    public void setEmploymentStatuses(List<String> employmentStatuses) { this.employmentStatuses = employmentStatuses; }

    public List<String> getGenders() { return genders; }
    public void setGenders(List<String> genders) { this.genders = genders; }
}
