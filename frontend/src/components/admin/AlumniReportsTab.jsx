import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ensureValidSession,
  getAccessToken,
  getSessionToken,
} from "../../utils/authSession";
import { useToast } from "../common/ToastProvider";

const DEFAULT_DEPARTMENTS = [
  "Computer Science (CS/CSE)",
  "Information Technology (IT)",
  "Electronics and Communication (ECE)",
  "Mechanical Engineering",
  "Civil Engineering",
  "Electrical Engineering",
];

const INITIAL_FILTERS = {
  department: "",
  startYear: "",
  endYear: "",
  company: "",
  employmentStatus: "",
  location: "",
  gender: "",
};

export default function AlumniReportsTab({ adminUser }) {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [options, setOptions] = useState({
    departments: DEFAULT_DEPARTMENTS,
    passingYears: [],
    companies: [],
    locations: [],
    employmentStatuses: [
      "Employed",
      "Unemployed / Not Listed",
      "Verified Alumni",
      "Pending Verification",
    ],
    genders: [],
  });

  // Draft form filters vs committed report filters (updated when clicking Generate Report / Reset)
  const [draftFilters, setDraftFilters] = useState(INITIAL_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState(INITIAL_FILTERS);

  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [sortBy, setSortBy] = useState("passingYear");
  const [sortDir, setSortDir] = useState("desc");
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);

  const [reportData, setReportData] = useState({
    records: [],
    totalElements: 0,
    totalPages: 1,
    page: 0,
    size: 10,
    generatedAt: "",
    appliedFilters: {},
  });

  const [isLoading, setIsLoading] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isExportingExcel, setIsExportingExcel] = useState(false);
  const [errorBanner, setErrorBanner] = useState("");

  // Combined passing year dropdown options (DB years + standard recent decades)
  const yearDropdownOptions = useMemo(() => {
    const currentYear = new Date().getFullYear() + 2;
    const yearSet = new Set(options.passingYears || []);
    for (let y = currentYear; y >= 2000; y -= 1) {
      yearSet.add(y);
    }
    return Array.from(yearSet).sort((a, b) => b - a);
  }, [options.passingYears]);

  const buildAuthHeaders = useCallback(async () => {
    await ensureValidSession();
    const headers = {};
    const jwt = getAccessToken();
    const sess = getSessionToken();
    if (jwt) headers.Authorization = `Bearer ${jwt}`;
    if (sess) headers["X-Session-Token"] = sess;
    return headers;
  }, []);

  const buildQueryString = useCallback(
    (filters, extra = {}) => {
      const params = new URLSearchParams();
      if (adminUser?.id) params.set("adminId", String(adminUser.id));
      if (filters.department) params.set("department", filters.department);
      if (filters.startYear) params.set("startYear", String(filters.startYear));
      if (filters.endYear) params.set("endYear", String(filters.endYear));
      if (filters.company) params.set("company", filters.company);
      if (filters.employmentStatus) params.set("employmentStatus", filters.employmentStatus);
      if (filters.location) params.set("location", filters.location);
      if (extra.search !== undefined && extra.search !== "") params.set("search", extra.search);
      if (extra.sortBy) params.set("sortBy", extra.sortBy);
      if (extra.sortDir) params.set("sortDir", extra.sortDir);
      if (extra.page !== undefined) params.set("page", String(extra.page));
      if (extra.size !== undefined) params.set("size", String(extra.size));
      return params.toString();
    },
    [adminUser?.id]
  );

  // Load dynamic filter dropdown options from database
  const loadFilterOptions = useCallback(async () => {
    try {
      const headers = await buildAuthHeaders();
      const qs = adminUser?.id ? `?adminId=${adminUser.id}` : "";
      const res = await fetch(`http://localhost:8080/api/admin/reports/alumni/options${qs}`, {
        headers,
        credentials: "include",
      });
      const json = await res.json();
      if (res.ok && json.success && json.data) {
        setOptions({
          departments:
            json.data.departments && json.data.departments.length > 0
              ? json.data.departments
              : DEFAULT_DEPARTMENTS,
          passingYears: json.data.passingYears || [],
          companies: json.data.companies || [],
          locations: json.data.locations || [],
          employmentStatuses:
            json.data.employmentStatuses || [
              "Employed",
              "Unemployed / Not Listed",
              "Verified Alumni",
              "Pending Verification",
            ],
          genders: json.data.genders || [],
        });
      }
    } catch (err) {
      console.error("Failed to fetch alumni report filter options:", err);
    }
  }, [adminUser?.id, buildAuthHeaders]);

  const fetchReport = useCallback(
    async (filtersToUse, pageIdx, pageSize, searchVal, sortField, sortOrder) => {
      if (
        filtersToUse.startYear &&
        filtersToUse.endYear &&
        Number(filtersToUse.startYear) > Number(filtersToUse.endYear)
      ) {
        const msg = "Starting Passing Year cannot be greater than Ending Passing Year.";
        setErrorBanner(msg);
        showToast(msg, "error");
        return;
      }

      setIsLoading(true);
      setErrorBanner("");
      try {
        const headers = await buildAuthHeaders();
        const qs = buildQueryString(filtersToUse, {
          search: searchVal.trim(),
          sortBy: sortField,
          sortDir: sortOrder,
          page: pageIdx,
          size: pageSize,
        });

        const res = await fetch(`http://localhost:8080/api/admin/reports/alumni?${qs}`, {
          headers,
          credentials: "include",
        });
        const json = await res.json();
        if (res.ok && json.success && json.data) {
          setReportData(json.data);
        } else {
          const msg = json.message || "Failed to generate alumni report.";
          setErrorBanner(msg);
          showToast(msg, "error");
        }
      } catch (err) {
        const msg = "Unable to connect to backend server while fetching alumni report.";
        setErrorBanner(msg);
        showToast(msg, "error");
      } finally {
        setIsLoading(false);
      }
    },
    [buildAuthHeaders, buildQueryString, showToast]
  );

  // Initial load
  useEffect(() => {
    loadFilterOptions();
  }, [loadFilterOptions]);

  // Debounce search inside filtered results so pagination remains server-accurate
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setPage(0);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Re-fetch whenever committed filters, search, sorting, or pagination change
  useEffect(() => {
    fetchReport(appliedFilters, page, size, debouncedSearch, sortBy, sortDir);
  }, [appliedFilters, page, size, debouncedSearch, sortBy, sortDir, fetchReport]);

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setDraftFilters((prev) => ({ ...prev, [name]: value }));
  };

  const handleGenerateReport = (e) => {
    e.preventDefault();
    if (
      draftFilters.startYear &&
      draftFilters.endYear &&
      Number(draftFilters.startYear) > Number(draftFilters.endYear)
    ) {
      const msg = "Starting Passing Year cannot be greater than Ending Passing Year.";
      setErrorBanner(msg);
      showToast(msg, "error");
      return;
    }
    setPage(0);
    setAppliedFilters({ ...draftFilters });
  };

  const handleResetFilters = () => {
    setDraftFilters(INITIAL_FILTERS);
    setSearchTerm("");
    setDebouncedSearch("");
    setSortBy("passingYear");
    setSortDir("desc");
    setPage(0);
    setErrorBanner("");
    setAppliedFilters(INITIAL_FILTERS);
    showToast("Filters reset to all alumni.", "info");
  };

  const handleSortToggle = (field) => {
    if (sortBy === field) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortDir(field === "name" ? "asc" : "desc");
    }
    setPage(0);
  };

  const handleExport = async (format) => {
    const isPdf = format === "pdf";
    if (isPdf) setIsExportingPdf(true);
    else setIsExportingExcel(true);

    try {
      const headers = await buildAuthHeaders();
      const qs = buildQueryString(appliedFilters, {
        search: debouncedSearch.trim(),
        sortBy,
        sortDir,
      });
      const endpoint = isPdf
        ? `http://localhost:8080/api/admin/reports/alumni/export/pdf?${qs}`
        : `http://localhost:8080/api/admin/reports/alumni/export/excel?${qs}`;

      const res = await fetch(endpoint, { headers, credentials: "include" });
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(errText || `Failed to export ${format.toUpperCase()} report.`);
      }

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      const dateStr = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = isPdf ? `alumni-report-${dateStr}.pdf` : `alumni-report-${dateStr}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      showToast(
        `${isPdf ? "PDF" : "Excel (.xlsx)"} report downloaded (${reportData.totalElements} records).`,
        "success"
      );
    } catch (err) {
      showToast(err.message || "Report export failed.", "error");
    } finally {
      if (isPdf) setIsExportingPdf(false);
      else setIsExportingExcel(false);
    }
  };

  const startSerial = reportData.totalElements === 0 ? 0 : reportData.page * reportData.size + 1;
  const endSerial = Math.min(reportData.totalElements, (reportData.page + 1) * reportData.size);

  return (
    <div className="space-y-6">
      {/* ================================================================
          ADVANCED FILTERING PANEL
         ================================================================ */}
      <form
        onSubmit={handleGenerateReport}
        className="bg-slate-800/90 rounded-2xl border border-slate-700/80 p-5 sm:p-6 shadow-md space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-700/70 pb-4">
          <div>
            <h3 className="text-base sm:text-lg font-extrabold text-white flex items-center gap-2">
              <span>📊</span>
              <span>Alumni Reports &amp; Advanced Filtering</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Filter institutional alumni by department, passing batch range, company, location, or status and export clean PDF / Excel reports.
            </p>
          </div>
          {reportData.generatedAt && (
            <span className="text-[11px] font-mono text-slate-400 bg-slate-900/80 px-3 py-1.5 rounded-lg border border-slate-700 shrink-0">
              Last generated: {reportData.generatedAt}
            </span>
          )}
        </div>

        {errorBanner && (
          <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs font-semibold">
            ⚠️ {errorBanner}
          </div>
        )}

        {/* Primary Filters Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* A. Department Filter */}
          <div>
            <label
              htmlFor="filter-department"
              className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5"
            >
              Department / Branch
            </label>
            <select
              id="filter-department"
              name="department"
              value={draftFilters.department}
              onChange={handleFilterChange}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-100 outline-none focus:border-purple-500"
            >
              <option value="">All Departments</option>
              {options.departments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>

          {/* B. Starting Passing Year */}
          <div>
            <label
              htmlFor="filter-start-year"
              className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5"
            >
              Starting Passing Year (From)
            </label>
            <select
              id="filter-start-year"
              name="startYear"
              value={draftFilters.startYear}
              onChange={handleFilterChange}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-100 outline-none focus:border-purple-500"
            >
              <option value="">Any Start Year</option>
              {yearDropdownOptions.map((y) => (
                <option key={`start-${y}`} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          {/* B. Ending Passing Year */}
          <div>
            <label
              htmlFor="filter-end-year"
              className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5"
            >
              Ending Passing Year (To)
            </label>
            <select
              id="filter-end-year"
              name="endYear"
              value={draftFilters.endYear}
              onChange={handleFilterChange}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-100 outline-none focus:border-purple-500"
            >
              <option value="">Any End Year</option>
              {yearDropdownOptions.map((y) => (
                <option key={`end-${y}`} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          {/* C. Optional Additional Filters */}
          <div>
            <label
              htmlFor="filter-company"
              className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5"
            >
              Current Company (Optional)
            </label>
            <select
              id="filter-company"
              name="company"
              value={draftFilters.company}
              onChange={handleFilterChange}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-100 outline-none focus:border-purple-500"
            >
              <option value="">All Companies</option>
              {options.companies.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-employment-status"
              className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5"
            >
              Employment / Status (Optional)
            </label>
            <select
              id="filter-employment-status"
              name="employmentStatus"
              value={draftFilters.employmentStatus}
              onChange={handleFilterChange}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-100 outline-none focus:border-purple-500"
            >
              <option value="">All Statuses</option>
              {options.employmentStatuses.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-location"
              className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5"
            >
              Location (Optional)
            </label>
            <select
              id="filter-location"
              name="location"
              value={draftFilters.location}
              onChange={handleFilterChange}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-100 outline-none focus:border-purple-500"
            >
              <option value="">All Locations</option>
              {options.locations.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          </div>

          {options.genders && options.genders.length > 0 && (
            <div>
              <label
                htmlFor="filter-gender"
                className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5"
              >
                Gender (Optional)
              </label>
              <select
                id="filter-gender"
                name="gender"
                value={draftFilters.gender}
                onChange={handleFilterChange}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-100 outline-none focus:border-purple-500"
              >
                <option value="">All Genders</option>
                {options.genders.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Action Buttons Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-700/60">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="submit"
              disabled={isLoading}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white font-bold text-xs shadow-md transition-all cursor-pointer flex items-center gap-2"
            >
              <span>📋</span>
              <span>{isLoading ? "Generating..." : "Generate Report"}</span>
            </button>

            <button
              type="button"
              onClick={handleResetFilters}
              disabled={isLoading}
              className="px-4 py-2.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-slate-200 font-semibold text-xs border border-slate-600 transition-all cursor-pointer"
            >
              ↺ Reset Filters
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => handleExport("pdf")}
              disabled={isLoading || isExportingPdf}
              className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-60 text-white font-bold text-xs shadow-xs transition-all cursor-pointer flex items-center gap-1.5"
            >
              <span>📄</span>
              <span>{isExportingPdf ? "Exporting PDF..." : "Download PDF"}</span>
            </button>

            <button
              type="button"
              onClick={() => handleExport("excel")}
              disabled={isLoading || isExportingExcel}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white font-bold text-xs shadow-xs transition-all cursor-pointer flex items-center gap-1.5"
            >
              <span>📊</span>
              <span>{isExportingExcel ? "Exporting Excel..." : "Download Excel (.xlsx)"}</span>
            </button>
          </div>
        </div>
      </form>

      {/* ================================================================
          REPORT SUMMARY, SEARCH, SORT & RESULTS TABLE
         ================================================================ */}
      <div className="bg-slate-800/90 rounded-2xl border border-slate-700/80 p-5 sm:p-6 shadow-md space-y-4">
        {/* Metrics + In-Report Search & Sort Toolbar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="px-3.5 py-2 rounded-xl bg-indigo-500/20 border border-indigo-500/30 text-indigo-200 text-xs font-extrabold">
              Total Matching Alumni: {reportData.totalElements}
            </div>
            <span className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-slate-300">
              Department:{" "}
              <strong className="text-white">
                {reportData.appliedFilters?.department || "All Departments"}
              </strong>
            </span>
            <span className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-slate-300">
              Passing Year:{" "}
              <strong className="text-amber-300">
                {reportData.appliedFilters?.passingYearRange || "All Batches"}
              </strong>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search within filtered results..."
              className="w-full sm:w-64 px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-100 outline-none focus:border-purple-500"
            />

            <select
              aria-label="Sort field"
              value={`${sortBy}:${sortDir}`}
              onChange={(e) => {
                const [f, d] = e.target.value.split(":");
                setSortBy(f);
                setSortDir(d);
                setPage(0);
              }}
              className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-200 outline-none focus:border-purple-500"
            >
              <option value="passingYear:desc">Sort: Passing Year (Newest)</option>
              <option value="passingYear:asc">Sort: Passing Year (Oldest)</option>
              <option value="name:asc">Sort: Name (A → Z)</option>
              <option value="name:desc">Sort: Name (Z → A)</option>
            </select>

            <select
              aria-label="Rows per page"
              value={size}
              onChange={(e) => {
                setSize(Number(e.target.value));
                setPage(0);
              }}
              className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-200 outline-none focus:border-purple-500"
            >
              <option value={10}>10 / page</option>
              <option value={25}>25 / page</option>
              <option value={50}>50 / page</option>
            </select>
          </div>
        </div>

        {/* Loading State */}
        {isLoading ? (
          <div className="py-12 flex flex-col items-center justify-center gap-3 bg-slate-900/60 rounded-xl border border-slate-700/60">
            <div className="w-7 h-7 border-3 border-indigo-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-xs font-semibold text-slate-300">
              Generating customized alumni report from database...
            </p>
          </div>
        ) : reportData.records.length === 0 ? (
          /* Empty State */
          <div className="py-12 text-center bg-slate-900/60 rounded-xl border border-slate-700/60 space-y-2">
            <p className="text-2xl">🔍</p>
            <p className="text-sm font-bold text-slate-200">
              No alumni found for the selected filters.
            </p>
            <p className="text-xs text-slate-400">
              Try widening the passing year range or resetting optional filters.
            </p>
          </div>
        ) : (
          /* Data Table */
          <div className="overflow-x-auto rounded-xl border border-slate-700/70">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900/95 border-b border-slate-700 text-slate-300 uppercase text-[11px] font-bold">
                <tr>
                  <th className="py-3 px-3">S.No.</th>
                  <th
                    onClick={() => handleSortToggle("name")}
                    className="py-3 px-3 cursor-pointer hover:text-white select-none"
                    title="Click to sort by Alumni Name"
                  >
                    Alumni Name {sortBy === "name" ? (sortDir === "asc" ? "↑" : "↓") : ""}
                  </th>
                  <th className="py-3 px-3">Email</th>
                  <th className="py-3 px-3">Department</th>
                  <th
                    onClick={() => handleSortToggle("passingYear")}
                    className="py-3 px-3 cursor-pointer hover:text-white select-none whitespace-nowrap"
                    title="Click to sort by Passing Year"
                  >
                    Passing Year {sortBy === "passingYear" ? (sortDir === "asc" ? "↑" : "↓") : ""}
                  </th>
                  <th className="py-3 px-3">Current Company</th>
                  <th className="py-3 px-3">Designation</th>
                  <th className="py-3 px-3">Location</th>
                  <th className="py-3 px-3 text-right">Profile</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/50 bg-slate-800/40">
                {reportData.records.map((row, idx) => (
                  <tr key={row.id} className="hover:bg-slate-700/35 transition-colors">
                    <td className="py-3 px-3 font-mono text-slate-400">
                      {reportData.page * reportData.size + idx + 1}
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex flex-col">
                        <span className="font-bold text-white">{row.fullName || "-"}</span>
                        <span
                          className={`text-[10px] font-semibold ${
                            row.alumniVerified ? "text-emerald-400" : "text-amber-400"
                          }`}
                        >
                          {row.alumniVerified ? "✓ Verified Alumnus" : "⏳ Pending Verification"}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-3 font-mono text-[11px] text-slate-300">
                      {row.email || "-"}
                    </td>
                    <td className="py-3 px-3 text-slate-200">
                      {row.department || <span className="text-slate-500">Not Specified</span>}
                    </td>
                    <td className="py-3 px-3 font-bold text-amber-300">
                      {row.passingYear || "-"}
                    </td>
                    <td className="py-3 px-3 text-slate-200">
                      {row.company || <span className="text-slate-500">-</span>}
                    </td>
                    <td className="py-3 px-3 text-slate-300">
                      {row.designation || <span className="text-slate-500">-</span>}
                    </td>
                    <td className="py-3 px-3 text-slate-300">
                      {row.location || <span className="text-slate-500">-</span>}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => navigate(`/profile/${row.id}`)}
                        className="px-3 py-1.5 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/35 text-indigo-300 font-bold text-[11px] border border-indigo-500/30 transition-all cursor-pointer whitespace-nowrap"
                      >
                        View Profile →
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Bar */}
        {reportData.totalElements > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-700/60 text-xs text-slate-400">
            <span>
              Showing <strong className="text-slate-200">{startSerial}</strong>–
              <strong className="text-slate-200">{endSerial}</strong> of{" "}
              <strong className="text-slate-200">{reportData.totalElements}</strong> alumni
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={reportData.page <= 0 || isLoading}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-200 disabled:opacity-40 hover:bg-slate-700 cursor-pointer disabled:cursor-not-allowed"
              >
                ← Prev
              </button>
              <span className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-200 font-semibold">
                Page {reportData.page + 1} of {reportData.totalPages}
              </span>
              <button
                type="button"
                disabled={reportData.page + 1 >= reportData.totalPages || isLoading}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-200 disabled:opacity-40 hover:bg-slate-700 cursor-pointer disabled:cursor-not-allowed"
              >
                Next →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
