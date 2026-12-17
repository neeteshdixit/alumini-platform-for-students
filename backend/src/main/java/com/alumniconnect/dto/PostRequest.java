package com.alumniconnect.dto;

import java.util.ArrayList;
import java.util.List;

public class PostRequest {
    private String content;
    private String mediaUrl;
    private Long originalPostId; // Null if normal post; set if reposting
    private List<PostAttachmentDto> attachments = new ArrayList<>();

    public PostRequest() {}

    public String getContent() { return content; }
    public void setContent(String content) { this.content = content; }

    public String getMediaUrl() { return mediaUrl; }
    public void setMediaUrl(String mediaUrl) { this.mediaUrl = mediaUrl; }

    public Long getOriginalPostId() { return originalPostId; }
    public void setOriginalPostId(Long originalPostId) { this.originalPostId = originalPostId; }

    public List<PostAttachmentDto> getAttachments() { return attachments; }
    public void setAttachments(List<PostAttachmentDto> attachments) { this.attachments = attachments; }
}
