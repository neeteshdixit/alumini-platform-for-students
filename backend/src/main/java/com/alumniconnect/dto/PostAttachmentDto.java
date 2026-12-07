package com.alumniconnect.dto;

import com.alumniconnect.model.PostAttachment;

public class PostAttachmentDto {
    private Long id;
    private String fileUrl;
    private String fileName;
    private String fileType;
    private String category;
    private Long fileSize;

    public PostAttachmentDto() {}

    public static PostAttachmentDto fromEntity(PostAttachment att) {
        PostAttachmentDto dto = new PostAttachmentDto();
        dto.setId(att.getId());
        dto.setFileUrl(att.getFileUrl());
        dto.setFileName(att.getFileName());
        dto.setFileType(att.getFileType());
        dto.setCategory(att.getCategory());
        dto.setFileSize(att.getFileSize());
        return dto;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getFileUrl() { return fileUrl; }
    public void setFileUrl(String fileUrl) { this.fileUrl = fileUrl; }

    public String getFileName() { return fileName; }
    public void setFileName(String fileName) { this.fileName = fileName; }

    public String getFileType() { return fileType; }
    public void setFileType(String fileType) { this.fileType = fileType; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public Long getFileSize() { return fileSize; }
    public void setFileSize(Long fileSize) { this.fileSize = fileSize; }
}
