package com.alumniconnect.repository;

import com.alumniconnect.model.PostAttachment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface PostAttachmentRepository extends JpaRepository<PostAttachment, Long> {
    void deleteByPostId(Long postId);
}
