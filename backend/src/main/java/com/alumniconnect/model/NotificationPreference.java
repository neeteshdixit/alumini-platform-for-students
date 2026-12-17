package com.alumniconnect.model;

import jakarta.persistence.*;

@Entity
@Table(name = "notification_preferences")
public class NotificationPreference {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    @Column(name = "email_connection_request", nullable = false)
    private Boolean emailConnectionRequest = true;

    @Column(name = "email_connection_accepted", nullable = false)
    private Boolean emailConnectionAccepted = true;

    @Column(name = "email_new_follower", nullable = false)
    private Boolean emailNewFollower = true;

    @Column(name = "email_post_like", nullable = false)
    private Boolean emailPostLike = true;

    @Column(name = "email_post_comment", nullable = false)
    private Boolean emailPostComment = true;

    @Column(name = "email_post_share", nullable = false)
    private Boolean emailPostShare = true;

    @Column(name = "email_new_post", nullable = false)
    private Boolean emailNewPost = true;

    public NotificationPreference() {}

    public NotificationPreference(User user) {
        this.user = user;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }

    public Boolean getEmailConnectionRequest() { return emailConnectionRequest; }
    public void setEmailConnectionRequest(Boolean emailConnectionRequest) { this.emailConnectionRequest = emailConnectionRequest; }

    public Boolean getEmailConnectionAccepted() { return emailConnectionAccepted; }
    public void setEmailConnectionAccepted(Boolean emailConnectionAccepted) { this.emailConnectionAccepted = emailConnectionAccepted; }

    public Boolean getEmailNewFollower() { return emailNewFollower; }
    public void setEmailNewFollower(Boolean emailNewFollower) { this.emailNewFollower = emailNewFollower; }

    public Boolean getEmailPostLike() { return emailPostLike; }
    public void setEmailPostLike(Boolean emailPostLike) { this.emailPostLike = emailPostLike; }

    public Boolean getEmailPostComment() { return emailPostComment; }
    public void setEmailPostComment(Boolean emailPostComment) { this.emailPostComment = emailPostComment; }

    public Boolean getEmailPostShare() { return emailPostShare; }
    public void setEmailPostShare(Boolean emailPostShare) { this.emailPostShare = emailPostShare; }

    public Boolean getEmailNewPost() { return emailNewPost; }
    public void setEmailNewPost(Boolean emailNewPost) { this.emailNewPost = emailNewPost; }
}
