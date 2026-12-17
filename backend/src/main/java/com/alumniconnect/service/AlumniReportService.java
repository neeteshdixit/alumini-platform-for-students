package com.alumniconnect.service;

import com.alumniconnect.dto.AlumniReportFilterOptionsDto;
import com.alumniconnect.dto.AlumniReportResponseDto;
import com.alumniconnect.dto.AlumniReportRowDto;
import com.alumniconnect.model.Experience;
import com.alumniconnect.model.User;
import com.alumniconnect.repository.ExperienceRepository;
import com.alumniconnect.repository.UserRepository;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
public class AlumniReportService {

    private static final Pattern FOUR_DIGIT_YEAR = Pattern.compile("(19\\d{2}|20\\d{2}|2100)");
    private static final DateTimeFormatter REPORT_TS_FMT = DateTimeFormatter.ofPattern("dd MMM yyyy, hh:mm a");

    // Standard canonical department labels paired with known aliases stored in DB
    private static final Map<String, List<String>> DEPARTMENT_ALIASES = new LinkedHashMap<>();
    static {
        DEPARTMENT_ALIASES.put("Computer Science (CS/CSE)", List.of(
                "computer science (cs/cse)", "computer science", "cse", "cs",
                "computer science & engineering", "computer science and engineering", "cs & e"
        ));
        DEPARTMENT_ALIASES.put("Information Technology (IT)", List.of(
                "information technology (it)", "information technology", "it", "info tech"
        ));
        DEPARTMENT_ALIASES.put("Electronics and Communication (ECE)", List.of(
                "electronics and communication (ece)", "electronics and communication",
                "electronics & communication", "electronics and communication engineering",
                "electronics & communication engineering", "ece", "ec"
        ));
        DEPARTMENT_ALIASES.put("Mechanical Engineering", List.of(
                "mechanical engineering", "mechanical", "me"
        ));
        DEPARTMENT_ALIASES.put("Civil Engineering", List.of(
                "civil engineering", "civil", "ce"
        ));
        DEPARTMENT_ALIASES.put("Electrical Engineering", List.of(
                "electrical engineering", "electrical", "ee", "electrical & electronics engineering", "eee"
        ));
    }

    private final UserRepository userRepository;
    private final ExperienceRepository experienceRepository;
    private final JwtService jwtService;

    public AlumniReportService(UserRepository userRepository,
                               ExperienceRepository experienceRepository,
                               JwtService jwtService) {
        this.userRepository = userRepository;
        this.experienceRepository = experienceRepository;
        this.jwtService = jwtService;
    }

    public static class AdminAuthResult {
        private final boolean authorized;
        private final int statusCode;
        private final String message;
        private final User adminUser;

        public AdminAuthResult(boolean authorized, int statusCode, String message, User adminUser) {
            this.authorized = authorized;
            this.statusCode = statusCode;
            this.message = message;
            this.adminUser = adminUser;
        }

        public boolean isAuthorized() { return authorized; }
        public int getStatusCode() { return statusCode; }
        public String getMessage() { return message; }
        public User getAdminUser() { return adminUser; }
    }

    public static class ReportQuery {
        public String department;
        public Integer startYear;
        public Integer endYear;
        public String company;
        public String employmentStatus;
        public String location;
        public String search;
        public String sortBy = "passingYear";
        public String sortDir = "desc";
        public int page = 0;
        public int size = 10;
    }

    /**
     * Strictly verifies that the caller holds a valid JWT (or active session token)
     * belonging to a user whose role is ADMIN.
     */
    public AdminAuthResult authorizeAdmin(String authHeader, Long fallbackUserId, String fallbackSessionToken) {
        User resolvedUser = null;

        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            String bearer = authHeader.substring(7).trim();
            if (!bearer.isBlank()) {
                Map<String, Object> claims = jwtService.parseAndValidate(bearer);
                if (claims != null && claims.get("sub") != null) {
                    try {
                        Long uid = Long.valueOf(String.valueOf(claims.get("sub")));
                        resolvedUser = userRepository.findById(uid).orElse(null);
                    } catch (NumberFormatException ignored) {
                    }
                }
            }
        }

        if (resolvedUser == null && fallbackUserId != null && fallbackSessionToken != null && !fallbackSessionToken.isBlank()) {
            Optional<User> opt = userRepository.findById(fallbackUserId);
            if (opt.isPresent()) {
                User candidate = opt.get();
                if (fallbackSessionToken.equals(candidate.getSessionToken())
                        && candidate.getSessionExpiresAt() != null
                        && candidate.getSessionExpiresAt().isAfter(LocalDateTime.now())) {
                    resolvedUser = candidate;
                }
            }
        }

        if (resolvedUser == null) {
            return new AdminAuthResult(false, 401, "Authentication required. Please sign in as Super Admin.", null);
        }

        if (!"ADMIN".equalsIgnoreCase(resolvedUser.getRole())) {
            return new AdminAuthResult(false, 403, "Forbidden: Only Super Admin can access or export Alumni Reports.", null);
        }

        return new AdminAuthResult(true, 200, "Authorized", resolvedUser);
    }

    /**
     * Dynamically extracts filter dropdown values from actual alumni records stored in PostgreSQL.
     */
    public AlumniReportFilterOptionsDto getFilterOptions() {
        List<User> allAlumni = userRepository.findByRoleIgnoreCase("ALUMNI");
        Map<Long, List<Experience>> expByUser = loadExperiencesByUser(allAlumni);

        // Start with canonical department labels so standard choices are always clean,
        // and append any distinct non-canonical departments found in DB.
        LinkedHashSet<String> departments = new LinkedHashSet<>(DEPARTMENT_ALIASES.keySet());
        TreeSet<Integer> years = new TreeSet<>(Comparator.reverseOrder());
        TreeSet<String> companies = new TreeSet<>(String.CASE_INSENSITIVE_ORDER);
        TreeSet<String> locations = new TreeSet<>(String.CASE_INSENSITIVE_ORDER);

        for (User u : allAlumni) {
            String branch = safeTrim(u.getBranch());
            if (!branch.isEmpty()) {
                String canonical = mapToCanonicalDepartment(branch);
                if (canonical != null) {
                    departments.add(canonical);
                } else {
                    departments.add(branch);
                }
            }

            Integer passYear = extractPassingYear(u);
            if (passYear != null) {
                years.add(passYear);
            }

            String company = safeTrim(u.getCompany());
            if (!company.isEmpty()) {
                companies.add(company);
            }

            List<Experience> exps = expByUser.getOrDefault(u.getId(), Collections.emptyList());
            for (Experience e : exps) {
                String expComp = safeTrim(e.getCompany());
                if (!expComp.isEmpty() && company.isEmpty()) {
                    companies.add(expComp);
                }
                String loc = safeTrim(e.getLocation());
                if (!loc.isEmpty()) {
                    locations.add(loc);
                }
            }
        }

        AlumniReportFilterOptionsDto dto = new AlumniReportFilterOptionsDto();
        dto.setDepartments(new ArrayList<>(departments));
        dto.setPassingYears(new ArrayList<>(years));
        dto.setCompanies(new ArrayList<>(companies));
        dto.setLocations(new ArrayList<>(locations));
        dto.setEmploymentStatuses(List.of("Employed", "Unemployed / Not Listed", "Verified Alumni", "Pending Verification"));
        // Gender column does not exist in existing users table; keep empty unless populated
        dto.setGenders(Collections.emptyList());
        return dto;
    }

    /**
     * Validates inputs, executes dynamic PostgreSQL JPA Specification filtering, applies passing year
     * and experience-derived filters cleanly with AND logic, sorts, and returns a paginated report.
     */
    public AlumniReportResponseDto generatePaginatedReport(ReportQuery query) {
        validateQuery(query);
        List<AlumniReportRowDto> allMatching = findAllMatchingAlumni(query);

        int safeSize = Math.max(1, Math.min(100, query.size));
        int totalElements = allMatching.size();
        int totalPages = totalElements == 0 ? 1 : (int) Math.ceil((double) totalElements / safeSize);
        int safePage = Math.max(0, Math.min(query.page, Math.max(0, totalPages - 1)));

        int fromIdx = safePage * safeSize;
        int toIdx = Math.min(fromIdx + safeSize, totalElements);
        List<AlumniReportRowDto> pageSlice = fromIdx < toIdx
                ? allMatching.subList(fromIdx, toIdx)
                : Collections.emptyList();

        AlumniReportResponseDto resp = new AlumniReportResponseDto();
        resp.setRecords(pageSlice);
        resp.setTotalElements(totalElements);
        resp.setTotalPages(totalPages);
        resp.setPage(safePage);
        resp.setSize(safeSize);
        resp.setGeneratedAt(LocalDateTime.now().format(REPORT_TS_FMT));
        resp.setAppliedFilters(buildFilterSummaryMap(query));
        return resp;
    }

    /**
     * Returns ALL matching alumni rows (unpaginated) for PDF/Excel exports using identical AND filter semantics.
     */
    public List<AlumniReportRowDto> findAllMatchingAlumni(ReportQuery query) {
        validateQuery(query);

        Specification<User> spec = buildBaseSpecification(query);
        List<User> candidates = userRepository.findAll(spec);
        Map<Long, List<Experience>> expByUser = loadExperiencesByUser(candidates);

        String locFilter = safeTrim(query.location).toLowerCase();
        String empFilter = safeTrim(query.employmentStatus).toLowerCase();
        String companyFilter = safeTrim(query.company).toLowerCase();
        String searchFilter = safeTrim(query.search).toLowerCase();

        List<AlumniReportRowDto> results = new ArrayList<>();
        for (User u : candidates) {
            Integer passYear = extractPassingYear(u);

            // Inclusive passing year range check (AND condition)
            if (query.startYear != null && (passYear == null || passYear < query.startYear)) {
                continue;
            }
            if (query.endYear != null && (passYear == null || passYear > query.endYear)) {
                continue;
            }

            List<Experience> exps = expByUser.getOrDefault(u.getId(), Collections.emptyList());
            AlumniReportRowDto row = toReportRow(u, exps, passYear);

            if (!companyFilter.isEmpty()) {
                String rowComp = safeTrim(row.getCompany()).toLowerCase();
                if (!rowComp.contains(companyFilter)) {
                    continue;
                }
            }

            if (!locFilter.isEmpty()) {
                String rowLoc = safeTrim(row.getLocation()).toLowerCase();
                if (!rowLoc.contains(locFilter)) {
                    continue;
                }
            }

            if (!empFilter.isEmpty()) {
                if (!matchesEmploymentFilter(u, exps, empFilter)) {
                    continue;
                }
            }

            if (!searchFilter.isEmpty()) {
                if (!matchesSearch(row, searchFilter)) {
                    continue;
                }
            }

            results.add(row);
        }

        sortRows(results, query.sortBy, query.sortDir);
        return results;
    }

    public Map<String, Object> buildFilterSummaryMap(ReportQuery query) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("department", isAllOrBlank(query.department) ? "All Departments" : query.department.trim());
        map.put("passingYearRange", formatYearRange(query.startYear, query.endYear));
        map.put("startYear", query.startYear);
        map.put("endYear", query.endYear);
        map.put("company", safeTrim(query.company));
        map.put("employmentStatus", safeTrim(query.employmentStatus));
        map.put("location", safeTrim(query.location));
        map.put("search", safeTrim(query.search));
        return map;
    }

    public void validateQuery(ReportQuery query) {
        if (query.startYear != null && (query.startYear < 1950 || query.startYear > 2100)) {
            throw new IllegalArgumentException("Starting passing year must be between 1950 and 2100.");
        }
        if (query.endYear != null && (query.endYear < 1950 || query.endYear > 2100)) {
            throw new IllegalArgumentException("Ending passing year must be between 1950 and 2100.");
        }
        if (query.startYear != null && query.endYear != null && query.startYear > query.endYear) {
            throw new IllegalArgumentException("Starting passing year cannot be greater than ending passing year.");
        }
    }

    private Specification<User> buildBaseSpecification(ReportQuery query) {
        return (root, cq, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            // Always strictly query ALUMNI accounts (never Student or Admin)
            predicates.add(cb.equal(cb.lower(root.get("role")), "alumni"));

            if (!isAllOrBlank(query.department)) {
                List<String> aliases = resolveDepartmentAliases(query.department);
                Predicate branchNotNull = cb.isNotNull(root.get("branch"));
                List<Predicate> aliasMatches = new ArrayList<>();
                for (String alias : aliases) {
                    aliasMatches.add(cb.equal(cb.lower(cb.trim(root.get("branch"))), alias));
                }
                predicates.add(cb.and(branchNotNull, cb.or(aliasMatches.toArray(new Predicate[0]))));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }

    private List<String> resolveDepartmentAliases(String selectedDept) {
        String trimmedLower = safeTrim(selectedDept).toLowerCase();
        for (Map.Entry<String, List<String>> entry : DEPARTMENT_ALIASES.entrySet()) {
            if (entry.getKey().equalsIgnoreCase(trimmedLower) || entry.getValue().contains(trimmedLower)) {
                return entry.getValue();
            }
        }
        return List.of(trimmedLower);
    }

    private String mapToCanonicalDepartment(String branch) {
        String lower = safeTrim(branch).toLowerCase();
        for (Map.Entry<String, List<String>> entry : DEPARTMENT_ALIASES.entrySet()) {
            if (entry.getValue().contains(lower)) {
                return entry.getKey();
            }
        }
        return null;
    }

    private Map<Long, List<Experience>> loadExperiencesByUser(List<User> users) {
        if (users.isEmpty()) return Collections.emptyMap();
        List<Long> ids = users.stream().map(User::getId).collect(Collectors.toList());
        return experienceRepository.findByUserIdInOrderByCreatedAtDesc(ids)
                .stream()
                .collect(Collectors.groupingBy(e -> e.getUser().getId()));
    }

    private AlumniReportRowDto toReportRow(User u, List<Experience> exps, Integer passYear) {
        AlumniReportRowDto dto = new AlumniReportRowDto();
        dto.setId(u.getId());
        dto.setFullName(safeTrim(u.getFullName()));
        dto.setEmail(safeTrim(u.getEmail()));
        dto.setDepartment(safeTrim(u.getBranch()));
        dto.setPassingYear(passYear);
        dto.setBatch(safeTrim(u.getBatch()));
        dto.setCollege(safeTrim(u.getCollege()));
        dto.setAlumniVerified(Boolean.TRUE.equals(u.getAlumniVerified()));
        dto.setProfilePath("/profile/" + u.getId());

        Experience currentExp = exps.stream()
                .filter(e -> Boolean.TRUE.equals(e.getCurrentlyWorking()))
                .findFirst()
                .orElse(exps.isEmpty() ? null : exps.get(0));

        String company = safeTrim(u.getCompany());
        if (company.isEmpty() && currentExp != null) {
            company = safeTrim(currentExp.getCompany());
        }
        String designation = safeTrim(u.getDesignation());
        if (designation.isEmpty() && currentExp != null) {
            designation = safeTrim(currentExp.getTitle());
        }
        String location = exps.stream()
                .map(e -> safeTrim(e.getLocation()))
                .filter(loc -> !loc.isEmpty())
                .findFirst()
                .orElse("");

        boolean hasActiveJob = !company.isEmpty() || exps.stream().anyMatch(e -> Boolean.TRUE.equals(e.getCurrentlyWorking()));
        String empStatus = hasActiveJob ? "Employed" : "Unemployed / Not Listed";

        dto.setCompany(company);
        dto.setDesignation(designation);
        dto.setLocation(location);
        dto.setEmploymentStatus(empStatus);
        return dto;
    }

    private boolean matchesEmploymentFilter(User u, List<Experience> exps, String empFilterLower) {
        boolean hasActiveJob = !safeTrim(u.getCompany()).isEmpty()
                || exps.stream().anyMatch(e -> Boolean.TRUE.equals(e.getCurrentlyWorking()));
        boolean verified = Boolean.TRUE.equals(u.getAlumniVerified());

        return switch (empFilterLower) {
            case "employed" -> hasActiveJob;
            case "unemployed / not listed", "not listed", "unemployed" -> !hasActiveJob;
            case "verified alumni", "verified" -> verified;
            case "pending verification", "pending", "unverified" -> !verified;
            default -> true;
        };
    }

    private boolean matchesSearch(AlumniReportRowDto row, String q) {
        return row.getFullName().toLowerCase().contains(q)
                || row.getEmail().toLowerCase().contains(q)
                || row.getDepartment().toLowerCase().contains(q)
                || row.getCompany().toLowerCase().contains(q)
                || row.getDesignation().toLowerCase().contains(q)
                || row.getLocation().toLowerCase().contains(q)
                || (row.getPassingYear() != null && String.valueOf(row.getPassingYear()).contains(q));
    }

    private void sortRows(List<AlumniReportRowDto> rows, String sortBy, String sortDir) {
        boolean asc = !"desc".equalsIgnoreCase(sortDir);
        String field = safeTrim(sortBy).toLowerCase();

        Comparator<AlumniReportRowDto> comparator = switch (field) {
            case "name", "fullname" -> Comparator.comparing(
                    r -> safeTrim(r.getFullName()).toLowerCase(),
                    Comparator.naturalOrder()
            );
            case "company" -> Comparator.comparing(
                    r -> safeTrim(r.getCompany()).toLowerCase(),
                    Comparator.naturalOrder()
            );
            case "department", "branch" -> Comparator.comparing(
                    r -> safeTrim(r.getDepartment()).toLowerCase(),
                    Comparator.naturalOrder()
            );
            default -> Comparator.comparing(
                    AlumniReportRowDto::getPassingYear,
                    Comparator.nullsLast(Comparator.naturalOrder())
            );
        };

        if (!asc) {
            comparator = comparator.reversed();
        }
        // Deterministic secondary tie-breaker by name then ID
        comparator = comparator.thenComparing(r -> safeTrim(r.getFullName()).toLowerCase())
                .thenComparing(AlumniReportRowDto::getId, Comparator.nullsLast(Comparator.naturalOrder()));

        rows.sort(comparator);
    }

    /**
     * Parses effective passing year from batchEnd, falling back to the final 4-digit year in batch.
     */
    public Integer extractPassingYear(User u) {
        Integer fromEnd = parseYear(u.getBatchEnd());
        if (fromEnd != null) return fromEnd;

        String batch = safeTrim(u.getBatch());
        if (batch.isEmpty()) return null;

        Matcher m = FOUR_DIGIT_YEAR.matcher(batch);
        Integer lastFound = null;
        while (m.find()) {
            lastFound = parseYear(m.group(1));
        }
        return lastFound;
    }

    private Integer parseYear(String raw) {
        if (raw == null || raw.isBlank()) return null;
        Matcher m = FOUR_DIGIT_YEAR.matcher(raw.trim());
        if (m.find()) {
            try {
                return Integer.parseInt(m.group(1));
            } catch (NumberFormatException ignored) {
            }
        }
        return null;
    }

    private String formatYearRange(Integer start, Integer end) {
        if (start != null && end != null) return start + " - " + end;
        if (start != null) return start + " onwards";
        if (end != null) return "Up to " + end;
        return "All Batches";
    }

    private boolean isAllOrBlank(String val) {
        if (val == null || val.isBlank()) return true;
        String lower = val.trim().toLowerCase();
        return "all".equals(lower) || "all departments".equals(lower);
    }

    private String safeTrim(String val) {
        return val == null ? "" : val.trim();
    }
}
