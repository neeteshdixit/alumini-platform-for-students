package com.alumniconnect.dto;

import java.util.List;
import java.util.Map;

/**
 * Paginated report payload returned for filtered alumni report queries.
 */
public class AlumniReportResponseDto {
    private List<AlumniReportRowDto> records;
    private long totalElements;
    private int totalPages;
    private int page;
    private int size;
    private String generatedAt;
    private Map<String, Object> appliedFilters;

    public AlumniReportResponseDto() {}

    public List<AlumniReportRowDto> getRecords() { return records; }
    public void setRecords(List<AlumniReportRowDto> records) { this.records = records; }

    public long getTotalElements() { return totalElements; }
    public void setTotalElements(long totalElements) { this.totalElements = totalElements; }

    public int getTotalPages() { return totalPages; }
    public void setTotalPages(int totalPages) { this.totalPages = totalPages; }

    public int getPage() { return page; }
    public void setPage(int page) { this.page = page; }

    public int getSize() { return size; }
    public void setSize(int size) { this.size = size; }

    public String getGeneratedAt() { return generatedAt; }
    public void setGeneratedAt(String generatedAt) { this.generatedAt = generatedAt; }

    public Map<String, Object> getAppliedFilters() { return appliedFilters; }
    public void setAppliedFilters(Map<String, Object> appliedFilters) { this.appliedFilters = appliedFilters; }
}
