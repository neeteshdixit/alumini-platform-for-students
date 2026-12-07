package com.alumniconnect.controller;

import com.alumniconnect.dto.ApiResponse;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@RestController
@RequestMapping("/api/upload")
public class UploadController {

    private static final long MAX_FILE_SIZE_BYTES = 15L * 1024L * 1024L; // 15 MB
    private static final Set<String> IMAGE_EXTS = Set.of("jpg", "jpeg", "png", "gif", "webp");
    private static final Set<String> PDF_EXTS = Set.of("pdf");
    private static final Set<String> DOC_EXTS = Set.of("doc", "docx", "txt", "ppt", "pptx", "xls", "xlsx", "rtf");

    private final Path uploadLocation = Paths.get("uploads");

    public UploadController() {
        try {
            if (!Files.exists(uploadLocation)) {
                Files.createDirectories(uploadLocation);
            }
        } catch (IOException e) {
            e.printStackTrace();
        }
    }

    @PostMapping
    public ResponseEntity<ApiResponse<Map<String, Object>>> uploadFile(@RequestParam("file") MultipartFile file) {
        if (file == null || file.isEmpty()) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Please select a valid non-empty file to upload."));
        }
        if (file.getSize() > MAX_FILE_SIZE_BYTES) {
            return ResponseEntity.badRequest().body(ApiResponse.error("File size exceeds the 15 MB limit. Please choose a smaller file."));
        }

        String originalName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "file";
        String ext = "";
        int dotIdx = originalName.lastIndexOf('.');
        if (dotIdx >= 0 && dotIdx < originalName.length() - 1) {
            ext = originalName.substring(dotIdx + 1).toLowerCase();
        }

        String category;
        if (IMAGE_EXTS.contains(ext)) {
            category = "IMAGE";
        } else if (PDF_EXTS.contains(ext)) {
            category = "PDF";
        } else if (DOC_EXTS.contains(ext)) {
            category = "DOCUMENT";
        } else {
            return ResponseEntity.badRequest().body(ApiResponse.error(
                    "Unsupported file type (." + (ext.isEmpty() ? "unknown" : ext) + "). Allowed: JPG, PNG, GIF, WEBP, PDF, DOC, DOCX, TXT, PPT, PPTX, XLS, XLSX."));
        }

        try {
            if (!Files.exists(uploadLocation)) {
                Files.createDirectories(uploadLocation);
            }
            String cleanName = originalName.replaceAll("[^a-zA-Z0-9._-]", "_");
            String storedFileName = UUID.randomUUID().toString().substring(0, 8) + "_" + cleanName;

            Path target = this.uploadLocation.resolve(storedFileName);
            Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);

            String fileUrl = "http://localhost:8080/uploads/" + storedFileName;
            String contentType = file.getContentType() != null ? file.getContentType() : "application/octet-stream";

            Map<String, Object> result = new LinkedHashMap<>();
            result.put("url", fileUrl);
            result.put("fileName", originalName);
            result.put("fileType", contentType);
            result.put("category", category);
            result.put("fileSize", file.getSize());

            return ResponseEntity.ok(ApiResponse.success("File uploaded successfully!", result));
        } catch (IOException e) {
            return ResponseEntity.internalServerError().body(ApiResponse.error("Failed to upload file: " + e.getMessage()));
        }
    }
}
