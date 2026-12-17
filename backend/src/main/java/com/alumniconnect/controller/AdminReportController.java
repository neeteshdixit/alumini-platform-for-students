package com.alumniconnect.controller;

import com.alumniconnect.dto.AlumniReportFilterOptionsDto;
import com.alumniconnect.dto.AlumniReportResponseDto;
import com.alumniconnect.dto.AlumniReportRowDto;
import com.alumniconnect.dto.ApiResponse;
import com.alumniconnect.service.AlumniReportExportService;
import com.alumniconnect.service.AlumniReportService;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/reports/alumni")
public class AdminReportController {

    private final AlumniReportService reportService;
    private final AlumniReportExportService exportService;

    public AdminReportController(AlumniReportService reportService,
                                 AlumniReportExportService exportService) {
        this.reportService = reportService;
        this.exportService = exportService;
    }

    @GetMapping("/options")
    public ResponseEntity<ApiResponse<AlumniReportFilterOptionsDto>> getFilterOptions(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestHeader(value = "X-Session-Token", required = false) String sessionToken,
            @RequestParam(value = "adminId", required = false) Long adminId) {
        AlumniReportService.AdminAuthResult auth = reportService.authorizeAdmin(authHeader, adminId, sessionToken);
        if (!auth.isAuthorized()) {
            return ResponseEntity.status(auth.getStatusCode()).body(ApiResponse.error(auth.getMessage()));
        }
        return ResponseEntity.ok(ApiResponse.success("Filter options retrieved.", reportService.getFilterOptions()));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<AlumniReportResponseDto>> getAlumniReport(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestHeader(value = "X-Session-Token", required = false) String sessionToken,
            @RequestParam(value = "adminId", required = false) Long adminId,
            @RequestParam(value = "department", required = false) String department,
            @RequestParam(value = "startYear", required = false) Integer startYear,
            @RequestParam(value = "endYear", required = false) Integer endYear,
            @RequestParam(value = "company", required = false) String company,
            @RequestParam(value = "employmentStatus", required = false) String employmentStatus,
            @RequestParam(value = "location", required = false) String location,
            @RequestParam(value = "search", required = false) String search,
            @RequestParam(value = "sortBy", defaultValue = "passingYear") String sortBy,
            @RequestParam(value = "sortDir", defaultValue = "desc") String sortDir,
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "10") int size) {

        AlumniReportService.AdminAuthResult auth = reportService.authorizeAdmin(authHeader, adminId, sessionToken);
        if (!auth.isAuthorized()) {
            return ResponseEntity.status(auth.getStatusCode()).body(ApiResponse.error(auth.getMessage()));
        }

        AlumniReportService.ReportQuery query = buildQuery(
                department, startYear, endYear, company, employmentStatus, location, search, sortBy, sortDir, page, size);
        try {
            AlumniReportResponseDto report = reportService.generatePaginatedReport(query);
            return ResponseEntity.ok(ApiResponse.success("Alumni report generated.", report));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(ApiResponse.error(ex.getMessage()));
        }
    }

    @GetMapping("/export/pdf")
    public ResponseEntity<byte[]> exportPdf(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestHeader(value = "X-Session-Token", required = false) String sessionToken,
            @RequestParam(value = "adminId", required = false) Long adminId,
            @RequestParam(value = "department", required = false) String department,
            @RequestParam(value = "startYear", required = false) Integer startYear,
            @RequestParam(value = "endYear", required = false) Integer endYear,
            @RequestParam(value = "company", required = false) String company,
            @RequestParam(value = "employmentStatus", required = false) String employmentStatus,
            @RequestParam(value = "location", required = false) String location,
            @RequestParam(value = "search", required = false) String search,
            @RequestParam(value = "sortBy", defaultValue = "passingYear") String sortBy,
            @RequestParam(value = "sortDir", defaultValue = "desc") String sortDir) {

        AlumniReportService.AdminAuthResult auth = reportService.authorizeAdmin(authHeader, adminId, sessionToken);
        if (!auth.isAuthorized()) {
            return ResponseEntity.status(auth.getStatusCode())
                    .contentType(MediaType.TEXT_PLAIN)
                    .body(auth.getMessage().getBytes(StandardCharsets.UTF_8));
        }

        AlumniReportService.ReportQuery query = buildQuery(
                department, startYear, endYear, company, employmentStatus, location, search, sortBy, sortDir, 0, 10000);
        try {
            List<AlumniReportRowDto> rows = reportService.findAllMatchingAlumni(query);
            Map<String, Object> filters = reportService.buildFilterSummaryMap(query);
            byte[] pdfBytes = exportService.generatePdfReport(rows, filters);

            String filename = "alumni-report-" + LocalDate.now() + ".pdf";
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_PDF);
            headers.setContentDisposition(ContentDisposition.attachment().filename(filename).build());
            headers.setCacheControl(CacheControl.noStore());
            return new ResponseEntity<>(pdfBytes, headers, HttpStatus.OK);
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest()
                    .contentType(MediaType.TEXT_PLAIN)
                    .body(ex.getMessage().getBytes(StandardCharsets.UTF_8));
        }
    }

    @GetMapping("/export/excel")
    public ResponseEntity<byte[]> exportExcel(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestHeader(value = "X-Session-Token", required = false) String sessionToken,
            @RequestParam(value = "adminId", required = false) Long adminId,
            @RequestParam(value = "department", required = false) String department,
            @RequestParam(value = "startYear", required = false) Integer startYear,
            @RequestParam(value = "endYear", required = false) Integer endYear,
            @RequestParam(value = "company", required = false) String company,
            @RequestParam(value = "employmentStatus", required = false) String employmentStatus,
            @RequestParam(value = "location", required = false) String location,
            @RequestParam(value = "search", required = false) String search,
            @RequestParam(value = "sortBy", defaultValue = "passingYear") String sortBy,
            @RequestParam(value = "sortDir", defaultValue = "desc") String sortDir) {

        AlumniReportService.AdminAuthResult auth = reportService.authorizeAdmin(authHeader, adminId, sessionToken);
        if (!auth.isAuthorized()) {
            return ResponseEntity.status(auth.getStatusCode())
                    .contentType(MediaType.TEXT_PLAIN)
                    .body(auth.getMessage().getBytes(StandardCharsets.UTF_8));
        }

        AlumniReportService.ReportQuery query = buildQuery(
                department, startYear, endYear, company, employmentStatus, location, search, sortBy, sortDir, 0, 10000);
        try {
            List<AlumniReportRowDto> rows = reportService.findAllMatchingAlumni(query);
            Map<String, Object> filters = reportService.buildFilterSummaryMap(query);
            byte[] xlsxBytes = exportService.generateExcelReport(rows, filters);

            String filename = "alumni-report-" + LocalDate.now() + ".xlsx";
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.parseMediaType(
                    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"));
            headers.setContentDisposition(ContentDisposition.attachment().filename(filename).build());
            headers.setCacheControl(CacheControl.noStore());
            return new ResponseEntity<>(xlsxBytes, headers, HttpStatus.OK);
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest()
                    .contentType(MediaType.TEXT_PLAIN)
                    .body(ex.getMessage().getBytes(StandardCharsets.UTF_8));
        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .contentType(MediaType.TEXT_PLAIN)
                    .body(("Failed to generate Excel report: " + ex.getMessage()).getBytes(StandardCharsets.UTF_8));
        }
    }

    private AlumniReportService.ReportQuery buildQuery(String department, Integer startYear, Integer endYear,
                                                       String company, String employmentStatus, String location,
                                                       String search, String sortBy, String sortDir,
                                                       int page, int size) {
        AlumniReportService.ReportQuery q = new AlumniReportService.ReportQuery();
        q.department = department;
        q.startYear = startYear;
        q.endYear = endYear;
        q.company = company;
        q.employmentStatus = employmentStatus;
        q.location = location;
        q.search = search;
        q.sortBy = sortBy;
        q.sortDir = sortDir;
        q.page = page;
        q.size = size;
        return q;
    }
}
