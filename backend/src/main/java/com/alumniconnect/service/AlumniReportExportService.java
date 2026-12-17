package com.alumniconnect.service;

import com.alumniconnect.dto.AlumniReportRowDto;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;

/**
 * Generates clean, styled PDF (1.4) and Excel (.xlsx) reports containing
 * ONLY the filtered alumni rows and report metadata.
 */
@Service
public class AlumniReportExportService {

    private static final DateTimeFormatter TS_FMT = DateTimeFormatter.ofPattern("dd MMM yyyy, hh:mm a");

    // =========================================================================
    // 1. PDF GENERATOR (Landscape A4, Multi-Page, Repeating Navy Header)
    // =========================================================================
    public byte[] generatePdfReport(List<AlumniReportRowDto> rows, Map<String, Object> filters) {
        final float pageW = 842f;
        final float pageH = 595f;
        final float marginX = 36f;
        final float tableW = pageW - 2 * marginX; // 770f
        final float bottomLimit = 46f;

        String dept = strVal(filters.get("department"), "All Departments");
        String yearRange = strVal(filters.get("passingYearRange"), "All Batches");
        String generatedAt = LocalDateTime.now().format(TS_FMT);
        String extraSummary = buildExtraFilterSummary(filters);
        String totalStr = String.valueOf(rows.size());

        float[] colWidths = {34f, 112f, 148f, 112f, 54f, 108f, 102f, 100f}; // sum = 770f
        String[] headers = {"S.No.", "Alumni Name", "Email", "Department", "Year", "Company", "Designation", "Location"};

        List<StringBuilder> pageStreams = new ArrayList<>();
        StringBuilder cur = new StringBuilder();
        float y = pageH - 34f;

        // Top Header Banner (Page 1)
        cur.append("0.118 0.227 0.541 rg\n");
        cur.append(String.format(Locale.US, "%.2f %.2f %.2f %.2f re f\n", marginX, y - 42f, tableW, 42f));
        cur.append("BT /F2 15 Tf 1 1 1 rg ");
        cur.append(String.format(Locale.US, "%.2f %.2f Td (%s) Tj ET\n", marginX + 14f, y - 21f, pdfEsc("AlumniConnect - Institutional Alumni Report")));
        cur.append("BT /F1 9 Tf 0.85 0.91 1 rg ");
        cur.append(String.format(Locale.US, "%.2f %.2f Td (%s) Tj ET\n", marginX + 14f, y - 34f, pdfEsc("Generated: " + generatedAt + "   |   Total Matching Alumni: " + totalStr)));
        y -= 50f;

        // Metadata Filter Box
        float metaBoxH = 44f;
        cur.append("0.969 0.976 0.992 rg\n");
        cur.append(String.format(Locale.US, "%.2f %.2f %.2f %.2f re f\n", marginX, y - metaBoxH, tableW, metaBoxH));
        cur.append("0.80 0.84 0.90 RG 0.75 w\n");
        cur.append(String.format(Locale.US, "%.2f %.2f %.2f %.2f re S\n", marginX, y - metaBoxH, tableW, metaBoxH));

        cur.append("BT /F2 9 Tf 0.06 0.09 0.16 rg ");
        cur.append(String.format(Locale.US, "%.2f %.2f Td (%s) Tj ET\n", marginX + 12f, y - 16f, pdfEsc("Department: ")));
        cur.append("BT /F1 9 Tf 0.15 0.20 0.28 rg ");
        cur.append(String.format(Locale.US, "%.2f %.2f Td (%s) Tj ET\n", marginX + 76f, y - 16f, pdfEsc(truncate(dept, 42))));

        cur.append("BT /F2 9 Tf 0.06 0.09 0.16 rg ");
        cur.append(String.format(Locale.US, "%.2f %.2f Td (%s) Tj ET\n", marginX + 340f, y - 16f, pdfEsc("Passing Year Range: ")));
        cur.append("BT /F1 9 Tf 0.15 0.20 0.28 rg ");
        cur.append(String.format(Locale.US, "%.2f %.2f Td (%s) Tj ET\n", marginX + 444f, y - 16f, pdfEsc(yearRange)));

        cur.append("BT /F2 9 Tf 0.06 0.09 0.16 rg ");
        cur.append(String.format(Locale.US, "%.2f %.2f Td (%s) Tj ET\n", marginX + 12f, y - 32f, pdfEsc("Additional Filters: ")));
        cur.append("BT /F1 9 Tf 0.15 0.20 0.28 rg ");
        cur.append(String.format(Locale.US, "%.2f %.2f Td (%s) Tj ET\n", marginX + 98f, y - 32f, pdfEsc(truncate(extraSummary, 95))));

        y -= (metaBoxH + 12f);

        // Draw Initial Table Header
        y = drawPdfTableHeader(cur, marginX, y, tableW, colWidths, headers);

        if (rows.isEmpty()) {
            float emptyH = 34f;
            cur.append("0.98 0.98 0.99 rg\n");
            cur.append(String.format(Locale.US, "%.2f %.2f %.2f %.2f re f\n", marginX, y - emptyH, tableW, emptyH));
            cur.append("0.80 0.84 0.90 RG 0.5 w\n");
            cur.append(String.format(Locale.US, "%.2f %.2f %.2f %.2f re S\n", marginX, y - emptyH, tableW, emptyH));
            cur.append("BT /F2 10 Tf 0.35 0.40 0.48 rg ");
            cur.append(String.format(Locale.US, "%.2f %.2f Td (%s) Tj ET\n", marginX + 260f, y - 21f, pdfEsc("No alumni found for the selected filters.")));
        } else {
            for (int i = 0; i < rows.size(); i++) {
                AlumniReportRowDto r = rows.get(i);
                String[] cells = {
                        String.valueOf(i + 1),
                        nonEmptyOrDash(r.getFullName()),
                        nonEmptyOrDash(r.getEmail()),
                        nonEmptyOrDash(r.getDepartment()),
                        r.getPassingYear() != null ? String.valueOf(r.getPassingYear()) : "-",
                        nonEmptyOrDash(r.getCompany()),
                        nonEmptyOrDash(r.getDesignation()),
                        nonEmptyOrDash(r.getLocation())
                };

                List<List<String>> wrappedCols = new ArrayList<>();
                int maxLines = 1;
                for (int c = 0; c < cells.length; c++) {
                    float availW = colWidths[c] - 10f;
                    List<String> lines = wrapText(cells[c], availW, 8.2f);
                    wrappedCols.add(lines);
                    if (lines.size() > maxLines) {
                        maxLines = lines.size();
                    }
                }

                float rowH = Math.max(20f, 8f + maxLines * 10.5f);
                if (y - rowH < bottomLimit) {
                    pageStreams.add(cur);
                    cur = new StringBuilder();
                    y = pageH - 36f;

                    // Continuation header bar
                    cur.append("BT /F2 10 Tf 0.118 0.227 0.541 rg ");
                    cur.append(String.format(Locale.US, "%.2f %.2f Td (%s) Tj ET\n", marginX, y - 10f,
                            pdfEsc("AlumniConnect - Institutional Alumni Report (Continued)")));
                    y -= 20f;
                    y = drawPdfTableHeader(cur, marginX, y, tableW, colWidths, headers);
                }

                // Zebra striping
                if (i % 2 == 1) {
                    cur.append("0.973 0.980 0.988 rg\n");
                    cur.append(String.format(Locale.US, "%.2f %.2f %.2f %.2f re f\n", marginX, y - rowH, tableW, rowH));
                }

                // Cell border & vertical dividers
                cur.append("0.82 0.85 0.90 RG 0.45 w\n");
                cur.append(String.format(Locale.US, "%.2f %.2f %.2f %.2f re S\n", marginX, y - rowH, tableW, rowH));
                float xPos = marginX;
                for (int c = 0; c < colWidths.length; c++) {
                    if (c > 0) {
                        cur.append(String.format(Locale.US, "%.2f %.2f m %.2f %.2f l S\n", xPos, y, xPos, y - rowH));
                    }
                    List<String> lines = wrappedCols.get(c);
                    String font = (c == 0 || c == 1) ? "/F2" : "/F1";
                    for (int ln = 0; ln < lines.size(); ln++) {
                        float textY = y - 12.5f - (ln * 10.5f);
                        cur.append(String.format(Locale.US, "BT %s 8.2 Tf 0.08 0.12 0.18 rg %.2f %.2f Td (%s) Tj ET\n",
                                font, xPos + 5f, textY, pdfEsc(lines.get(ln))));
                    }
                    xPos += colWidths[c];
                }
                y -= rowH;
            }
        }

        pageStreams.add(cur);

        // Append footer page numbers ("Page X of Y") to every page
        int totalPages = pageStreams.size();
        for (int p = 0; p < totalPages; p++) {
            StringBuilder s = pageStreams.get(p);
            s.append("BT /F1 8 Tf 0.45 0.50 0.58 rg ");
            s.append(String.format(Locale.US, "%.2f 22 Td (%s) Tj ET\n",
                    marginX, pdfEsc("AlumniConnect Admin Portal  |  Confidential Institutional Directory")));
            s.append("BT /F2 8 Tf 0.30 0.35 0.44 rg ");
            s.append(String.format(Locale.US, "%.2f 22 Td (%s) Tj ET\n",
                    pageW - marginX - 65f, pdfEsc("Page " + (p + 1) + " of " + totalPages)));
        }

        return assemblePdfDocument(pageStreams, pageW, pageH);
    }

    private float drawPdfTableHeader(StringBuilder cur, float marginX, float y, float tableW, float[] colWidths, String[] headers) {
        float headerH = 22f;
        cur.append("0.118 0.227 0.541 rg\n");
        cur.append(String.format(Locale.US, "%.2f %.2f %.2f %.2f re f\n", marginX, y - headerH, tableW, headerH));
        float xPos = marginX;
        for (int c = 0; c < headers.length; c++) {
            cur.append(String.format(Locale.US, "BT /F2 8.5 Tf 1 1 1 rg %.2f %.2f Td (%s) Tj ET\n",
                    xPos + 5f, y - 14.5f, pdfEsc(headers[c])));
            xPos += colWidths[c];
        }
        return y - headerH;
    }

    private byte[] assemblePdfDocument(List<StringBuilder> pageStreams, float pageW, float pageH) {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        List<Integer> offsets = new ArrayList<>();
        writeAscii(out, "%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n");

        int pageCount = pageStreams.size();
        // Object numbers:
        // 1: Catalog, 2: Pages, 3: Font Helvetica, 4: Font Helvetica-Bold
        // For page i (0..pageCount-1): Page obj = 5 + i*2, Content obj = 6 + i*2
        StringBuilder kids = new StringBuilder();
        for (int i = 0; i < pageCount; i++) {
            if (i > 0) kids.append(' ');
            kids.append(5 + i * 2).append(" 0 R");
        }

        // Obj 1: Catalog
        offsets.add(out.size());
        writeAscii(out, "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");

        // Obj 2: Pages
        offsets.add(out.size());
        writeAscii(out, "2 0 obj\n<< /Type /Pages /Kids [" + kids + "] /Count " + pageCount + " >>\nendobj\n");

        // Obj 3: Font Regular
        offsets.add(out.size());
        writeAscii(out, "3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n");

        // Obj 4: Font Bold
        offsets.add(out.size());
        writeAscii(out, "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n");

        for (int i = 0; i < pageCount; i++) {
            int pageObjId = 5 + i * 2;
            int contentObjId = 6 + i * 2;
            byte[] streamBytes = pageStreams.get(i).toString().getBytes(StandardCharsets.ISO_8859_1);

            offsets.add(out.size());
            writeAscii(out, String.format(Locale.US,
                    "%d 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 %.2f %.2f] " +
                    "/Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents %d 0 R >>\nendobj\n",
                    pageObjId, pageW, pageH, contentObjId));

            offsets.add(out.size());
            writeAscii(out, contentObjId + " 0 obj\n<< /Length " + streamBytes.length + " >>\nstream\n");
            try {
                out.write(streamBytes);
            } catch (IOException ignored) {
            }
            writeAscii(out, "\nendstream\nendobj\n");
        }

        int xrefPos = out.size();
        int totalObjs = offsets.size() + 1;
        writeAscii(out, "xref\n0 " + totalObjs + "\n");
        writeAscii(out, "0000000000 65535 f \n");
        for (int off : offsets) {
            writeAscii(out, String.format(Locale.US, "%010d 00000 n \n", off));
        }
        writeAscii(out, "trailer\n<< /Size " + totalObjs + " /Root 1 0 R >>\nstartxref\n" + xrefPos + "\n%%EOF\n");
        return out.toByteArray();
    }

    // =========================================================================
    // 2. EXCEL (.XLSX) GENERATOR (Genuine OOXML SpreadsheetML Package)
    // =========================================================================
    public byte[] generateExcelReport(List<AlumniReportRowDto> rows, Map<String, Object> filters) throws IOException {
        String dept = strVal(filters.get("department"), "All Departments");
        String yearRange = strVal(filters.get("passingYearRange"), "All Batches");
        String extraSummary = buildExtraFilterSummary(filters);
        String generatedAt = LocalDateTime.now().format(TS_FMT);

        // Shared String pool to keep XML compact & Excel-friendly
        List<String> sharedStrings = new ArrayList<>();
        Map<String, Integer> stringIndexMap = new HashMap<>();

        StringBuilder sheetRows = new StringBuilder();
        int excelRowNum = 1;

        // Row 1: Title Banner
        sheetRows.append(buildSingleSpanRow(excelRowNum++, "AlumniConnect - Institutional Alumni Report", 1, sharedStrings, stringIndexMap));
        // Rows 2-5: Metadata rows
        sheetRows.append(buildKeyValueRow(excelRowNum++, "Selected Department:", dept, sharedStrings, stringIndexMap));
        sheetRows.append(buildKeyValueRow(excelRowNum++, "Passing Year Range:", yearRange, sharedStrings, stringIndexMap));
        sheetRows.append(buildKeyValueRow(excelRowNum++, "Additional Filters:", extraSummary, sharedStrings, stringIndexMap));
        sheetRows.append(buildKeyValueRow(excelRowNum++, "Generated Date:", generatedAt + "  |  Total Matching Alumni: " + rows.size(), sharedStrings, stringIndexMap));
        excelRowNum++; // blank spacer row (Row 6)

        // Row 7: Table Column Headers
        String[] headers = {
                "S.No.", "Alumni Name", "Email", "Department",
                "Passing Year", "Current Company", "Designation", "Location", "Verification Status"
        };
        sheetRows.append(buildStyledRow(excelRowNum++, headers, 2, sharedStrings, stringIndexMap));

        if (rows.isEmpty()) {
            sheetRows.append(buildSingleSpanRow(excelRowNum++, "No alumni found for the selected filters.", 4, sharedStrings, stringIndexMap));
        } else {
            for (int i = 0; i < rows.size(); i++) {
                AlumniReportRowDto r = rows.get(i);
                int styleIdx = (i % 2 == 1) ? 4 : 3;
                String[] vals = {
                        String.valueOf(i + 1),
                        nonEmptyOrDash(r.getFullName()),
                        nonEmptyOrDash(r.getEmail()),
                        nonEmptyOrDash(r.getDepartment()),
                        r.getPassingYear() != null ? String.valueOf(r.getPassingYear()) : "-",
                        nonEmptyOrDash(r.getCompany()),
                        nonEmptyOrDash(r.getDesignation()),
                        nonEmptyOrDash(r.getLocation()),
                        Boolean.TRUE.equals(r.getAlumniVerified()) ? "Verified Alumnus" : "Pending Verification"
                };
                sheetRows.append(buildStyledRow(excelRowNum++, vals, styleIdx, sharedStrings, stringIndexMap));
            }
        }

        StringBuilder sheetXml = new StringBuilder();
        sheetXml.append("<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>")
                .append("<worksheet xmlns=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\">")
                .append("<cols>")
                .append("<col min=\"1\" max=\"1\" width=\"8\" customWidth=\"1\"/>")
                .append("<col min=\"2\" max=\"2\" width=\"24\" customWidth=\"1\"/>")
                .append("<col min=\"3\" max=\"3\" width=\"30\" customWidth=\"1\"/>")
                .append("<col min=\"4\" max=\"4\" width=\"28\" customWidth=\"1\"/>")
                .append("<col min=\"5\" max=\"5\" width=\"14\" customWidth=\"1\"/>")
                .append("<col min=\"6\" max=\"6\" width=\"22\" customWidth=\"1\"/>")
                .append("<col min=\"7\" max=\"7\" width=\"22\" customWidth=\"1\"/>")
                .append("<col min=\"8\" max=\"8\" width=\"20\" customWidth=\"1\"/>")
                .append("<col min=\"9\" max=\"9\" width=\"20\" customWidth=\"1\"/>")
                .append("</cols>")
                .append("<sheetData>")
                .append(sheetRows)
                .append("</sheetData>")
                .append("<mergeCells count=\"").append(rows.isEmpty() ? 6 : 5).append("\">")
                .append("<mergeCell ref=\"A1:I1\"/>")
                .append("<mergeCell ref=\"B2:I2\"/>")
                .append("<mergeCell ref=\"B3:I3\"/>")
                .append("<mergeCell ref=\"B4:I4\"/>")
                .append("<mergeCell ref=\"B5:I5\"/>")
                .append(rows.isEmpty() ? "<mergeCell ref=\"A8:I8\"/>" : "")
                .append("</mergeCells>")
                .append("</worksheet>");

        StringBuilder sstXml = new StringBuilder();
        sstXml.append("<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>")
              .append("<sst xmlns=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\" count=\"")
              .append(sharedStrings.size()).append("\" uniqueCount=\"").append(sharedStrings.size()).append("\">");
        for (String s : sharedStrings) {
            sstXml.append("<si><t xml:space=\"preserve\">").append(xmlEsc(s)).append("</t></si>");
        }
        sstXml.append("</sst>");

        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        try (ZipOutputStream zos = new ZipOutputStream(baos)) {
            writeZipEntry(zos, "[Content_Types].xml", CONTENT_TYPES_XML);
            writeZipEntry(zos, "_rels/.rels", ROOT_RELS_XML);
            writeZipEntry(zos, "xl/_rels/workbook.xml.rels", WORKBOOK_RELS_XML);
            writeZipEntry(zos, "xl/workbook.xml", WORKBOOK_XML);
            writeZipEntry(zos, "xl/styles.xml", STYLES_XML);
            writeZipEntry(zos, "xl/sharedStrings.xml", sstXml.toString());
            writeZipEntry(zos, "xl/worksheets/sheet1.xml", sheetXml.toString());
        }
        return baos.toByteArray();
    }

    private String buildSingleSpanRow(int rowNum, String text, int styleIdx, List<String> pool, Map<String, Integer> idxMap) {
        int sIdx = internString(text, pool, idxMap);
        return "<row r=\"" + rowNum + "\" ht=\"24\" customHeight=\"1\">"
                + "<c r=\"A" + rowNum + "\" t=\"s\" s=\"" + styleIdx + "\"><v>" + sIdx + "</v></c>"
                + "</row>";
    }

    private String buildKeyValueRow(int rowNum, String key, String value, List<String> pool, Map<String, Integer> idxMap) {
        int kIdx = internString(key, pool, idxMap);
        int vIdx = internString(value, pool, idxMap);
        return "<row r=\"" + rowNum + "\" ht=\"19\" customHeight=\"1\">"
                + "<c r=\"A" + rowNum + "\" t=\"s\" s=\"5\"><v>" + kIdx + "</v></c>"
                + "<c r=\"B" + rowNum + "\" t=\"s\" s=\"0\"><v>" + vIdx + "</v></c>"
                + "</row>";
    }

    private String buildStyledRow(int rowNum, String[] values, int styleIdx, List<String> pool, Map<String, Integer> idxMap) {
        StringBuilder sb = new StringBuilder();
        sb.append("<row r=\"").append(rowNum).append("\" ht=\"21\" customHeight=\"1\">");
        for (int c = 0; c < values.length; c++) {
            String cellRef = String.valueOf((char) ('A' + c)) + rowNum;
            int sIdx = internString(values[c], pool, idxMap);
            sb.append("<c r=\"").append(cellRef).append("\" t=\"s\" s=\"").append(styleIdx).append("\"><v>")
              .append(sIdx).append("</v></c>");
        }
        sb.append("</row>");
        return sb.toString();
    }

    private int internString(String val, List<String> pool, Map<String, Integer> idxMap) {
        String clean = sanitizeControlChars(val == null ? "" : val);
        return idxMap.computeIfAbsent(clean, k -> {
            int next = pool.size();
            pool.add(k);
            return next;
        });
    }

    private void writeZipEntry(ZipOutputStream zos, String name, String content) throws IOException {
        zos.putNextEntry(new ZipEntry(name));
        zos.write(content.getBytes(StandardCharsets.UTF_8));
        zos.closeEntry();
    }

    // =========================================================================
    // Helpers
    // =========================================================================
    private String buildExtraFilterSummary(Map<String, Object> filters) {
        List<String> parts = new ArrayList<>();
        String comp = strVal(filters.get("company"), "");
        String emp = strVal(filters.get("employmentStatus"), "");
        String loc = strVal(filters.get("location"), "");
        String q = strVal(filters.get("search"), "");
        if (!comp.isEmpty()) parts.add("Company=" + comp);
        if (!emp.isEmpty()) parts.add("Status=" + emp);
        if (!loc.isEmpty()) parts.add("Location=" + loc);
        if (!q.isEmpty()) parts.add("Search=\"" + q + "\"");
        return parts.isEmpty() ? "None" : String.join(" | ", parts);
    }

    private List<String> wrapText(String text, float availWidthPt, float fontSizePt) {
        if (text == null || text.isEmpty()) return List.of("-");
        // Average Helvetica glyph width ~ 0.52 * fontSizePt
        int maxChars = Math.max(6, (int) Math.floor(availWidthPt / (fontSizePt * 0.54f)));
        List<String> result = new ArrayList<>();
        String[] words = text.split("\\s+");
        StringBuilder line = new StringBuilder();
        for (String w : words) {
            if (w.length() > maxChars) {
                if (line.length() > 0) {
                    result.add(line.toString());
                    line.setLength(0);
                }
                int pos = 0;
                while (pos < w.length()) {
                    int end = Math.min(w.length(), pos + maxChars);
                    result.add(w.substring(pos, end));
                    pos = end;
                }
                continue;
            }
            if (line.length() == 0) {
                line.append(w);
            } else if (line.length() + 1 + w.length() <= maxChars) {
                line.append(' ').append(w);
            } else {
                result.add(line.toString());
                line.setLength(0);
                line.append(w);
            }
        }
        if (line.length() > 0) {
            result.add(line.toString());
        }
        return result.isEmpty() ? List.of("-") : result;
    }

    private String pdfEsc(String s) {
        if (s == null) return "";
        StringBuilder sb = new StringBuilder(s.length());
        for (int i = 0; i < s.length(); i++) {
            char ch = s.charAt(i);
            if (ch == '\\' || ch == '(' || ch == ')') {
                sb.append('\\').append(ch);
            } else if (ch >= 32 && ch <= 126) {
                sb.append(ch);
            } else if (ch >= 160 && ch <= 255) {
                sb.append(ch);
            } else {
                sb.append(' ');
            }
        }
        return sb.toString();
    }

    private String xmlEsc(String s) {
        return s.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&apos;");
    }

    private String sanitizeControlChars(String s) {
        StringBuilder sb = new StringBuilder(s.length());
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            if (c == '\t' || c == '\n' || c == '\r' || c >= 0x20) {
                sb.append(c);
            }
        }
        return sb.toString();
    }

    private void writeAscii(ByteArrayOutputStream out, String text) {
        byte[] b = text.getBytes(StandardCharsets.ISO_8859_1);
        out.write(b, 0, b.length);
    }

    private String nonEmptyOrDash(String s) {
        return (s == null || s.isBlank()) ? "-" : s.trim();
    }

    private String strVal(Object o, String fallback) {
        if (o == null) return fallback;
        String s = String.valueOf(o).trim();
        return s.isEmpty() ? fallback : s;
    }

    private String truncate(String s, int max) {
        if (s == null) return "";
        return s.length() <= max ? s : s.substring(0, max - 3) + "...";
    }

    private static final String CONTENT_TYPES_XML =
            "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>"
            + "<Types xmlns=\"http://schemas.openxmlformats.org/package/2006/content-types\">"
            + "<Default Extension=\"rels\" ContentType=\"application/vnd.openxmlformats-package.relationships+xml\"/>"
            + "<Default Extension=\"xml\" ContentType=\"application/xml\"/>"
            + "<Override PartName=\"/xl/workbook.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml\"/>"
            + "<Override PartName=\"/xl/worksheets/sheet1.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml\"/>"
            + "<Override PartName=\"/xl/styles.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml\"/>"
            + "<Override PartName=\"/xl/sharedStrings.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml\"/>"
            + "</Types>";

    private static final String ROOT_RELS_XML =
            "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>"
            + "<Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\">"
            + "<Relationship Id=\"rId1\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument\" Target=\"xl/workbook.xml\"/>"
            + "</Relationships>";

    private static final String WORKBOOK_RELS_XML =
            "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>"
            + "<Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\">"
            + "<Relationship Id=\"rId1\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet\" Target=\"worksheets/sheet1.xml\"/>"
            + "<Relationship Id=\"rId2\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles\" Target=\"styles.xml\"/>"
            + "<Relationship Id=\"rId3\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings\" Target=\"sharedStrings.xml\"/>"
            + "</Relationships>";

    private static final String WORKBOOK_XML =
            "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>"
            + "<workbook xmlns=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\" xmlns:r=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships\">"
            + "<sheets><sheet name=\"Alumni Report\" sheetId=\"1\" r:id=\"rId1\"/></sheets>"
            + "</workbook>";

    // Styles:
    // 0: Normal body
    // 1: Title Banner (white bold 13pt on #1E3A8A)
    // 2: Table Header (white bold 10pt on #1E3A8A, thin border)
    // 3: Table Body Even (dark text, white bg, thin border)
    // 4: Table Body Odd (dark text, #F8FAFC bg, thin border)
    // 5: Bold Metadata Key
    private static final String STYLES_XML =
            "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>"
            + "<styleSheet xmlns=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\">"
            + "<fonts count=\"4\">"
            + "  <font><sz val=\"10\"/><name val=\"Calibri\"/><color rgb=\"FF0F172A\"/></font>"
            + "  <font><b/><sz val=\"13\"/><name val=\"Calibri\"/><color rgb=\"FFFFFFFF\"/></font>"
            + "  <font><b/><sz val=\"10\"/><name val=\"Calibri\"/><color rgb=\"FFFFFFFF\"/></font>"
            + "  <font><b/><sz val=\"10\"/><name val=\"Calibri\"/><color rgb=\"FF1E3A8A\"/></font>"
            + "</fonts>"
            + "<fills count=\"4\">"
            + "  <fill><patternFill patternType=\"none\"/></fill>"
            + "  <fill><patternFill patternType=\"gray125\"/></fill>"
            + "  <fill><patternFill patternType=\"solid\"><fgColor rgb=\"FF1E3A8A\"/></patternFill></fill>"
            + "  <fill><patternFill patternType=\"solid\"><fgColor rgb=\"FFF8FAFC\"/></patternFill></fill>"
            + "</fills>"
            + "<borders count=\"2\">"
            + "  <border><left/><right/><top/><bottom/><diagonal/></border>"
            + "  <border>"
            + "    <left style=\"thin\"><color rgb=\"FFCBD5E1\"/></left>"
            + "    <right style=\"thin\"><color rgb=\"FFCBD5E1\"/></right>"
            + "    <top style=\"thin\"><color rgb=\"FFCBD5E1\"/></top>"
            + "    <bottom style=\"thin\"><color rgb=\"FFCBD5E1\"/></bottom>"
            + "  </border>"
            + "</borders>"
            + "<cellStyleXfs count=\"1\"><xf numFmtId=\"0\" fontId=\"0\" fillId=\"0\" borderId=\"0\"/></cellStyleXfs>"
            + "<cellXfs count=\"6\">"
            + "  <xf numFmtId=\"0\" fontId=\"0\" fillId=\"0\" borderId=\"0\" xfId=\"0\" applyAlignment=\"1\"><alignment vertical=\"center\"/></xf>"
            + "  <xf numFmtId=\"0\" fontId=\"1\" fillId=\"2\" borderId=\"0\" xfId=\"0\" applyFont=\"1\" applyFill=\"1\" applyAlignment=\"1\"><alignment horizontal=\"left\" vertical=\"center\"/></xf>"
            + "  <xf numFmtId=\"0\" fontId=\"2\" fillId=\"2\" borderId=\"1\" xfId=\"0\" applyFont=\"1\" applyFill=\"1\" applyBorder=\"1\" applyAlignment=\"1\"><alignment horizontal=\"left\" vertical=\"center\" wrapText=\"1\"/></xf>"
            + "  <xf numFmtId=\"0\" fontId=\"0\" fillId=\"0\" borderId=\"1\" xfId=\"0\" applyFont=\"1\" applyBorder=\"1\" applyAlignment=\"1\"><alignment vertical=\"center\" wrapText=\"1\"/></xf>"
            + "  <xf numFmtId=\"0\" fontId=\"0\" fillId=\"3\" borderId=\"1\" xfId=\"0\" applyFont=\"1\" applyFill=\"1\" applyBorder=\"1\" applyAlignment=\"1\"><alignment vertical=\"center\" wrapText=\"1\"/></xf>"
            + "  <xf numFmtId=\"0\" fontId=\"3\" fillId=\"0\" borderId=\"0\" xfId=\"0\" applyFont=\"1\" applyAlignment=\"1\"><alignment vertical=\"center\"/></xf>"
            + "</cellXfs>"
            + "</styleSheet>";
}
