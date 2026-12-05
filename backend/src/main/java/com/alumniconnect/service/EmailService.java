package com.alumniconnect.service;

import com.alumniconnect.model.Post;
import com.alumniconnect.model.User;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class EmailService {

    private final JavaMailSender mailSender;

    @Value("${spring.mail.username:dixitneetesh857@gmail.com}")
    private String fromEmail;

    @Value("${spring.mail.password:}")
    private String mailPassword;

    public EmailService(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    private boolean isMailConfigured() {
        return mailPassword != null
                && !mailPassword.isBlank()
                && !mailPassword.contains("PASTE_YOUR");
    }

    /**
     * Signup / Login OTP email sender.
     * Returns true if sent over SMTP, false if App Password is not yet configured (falls back to console log).
     */
    public boolean sendVerificationOtpEmail(String toEmail, String fullName, String otp, String purpose) {
        String name = (fullName != null && !fullName.isBlank()) ? fullName : "Member";
        String subject;
        String body;

        if ("SIGNUP".equalsIgnoreCase(purpose)) {
            subject = "AlumniConnect — Verify Your Email Address (OTP)";
            body = "Welcome to AlumniConnect, " + name + "!\n\n"
                    + "Please verify your email address to activate your account.\n"
                    + "Your 6-digit verification OTP is: " + otp + "\n\n"
                    + "This code is valid for 10 minutes.\n\n"
                    + "Regards,\nAlumniConnect Team";
        } else {
            subject = "AlumniConnect — Login Verification OTP (2FA)";
            body = "Hello " + name + ",\n\n"
                    + "Your password was verified. Enter the 6-digit OTP below to complete your sign in:\n"
                    + "Login OTP Code: " + otp + "\n\n"
                    + "This code expires in 10 minutes. Once verified, your session stays active for 2 hours.\n\n"
                    + "Regards,\nAlumniConnect Team";
        }

        if (!isMailConfigured()) {
            System.out.println("==========================================================");
            System.out.println("⚠️ [SMTP NOT CONFIGURED] Configure Gmail App Password in application.properties.");
            System.out.println("📧 Simulated " + purpose + " OTP Email From: " + fromEmail + " -> To: " + toEmail);
            System.out.println("🔑 OTP CODE: " + otp);
            System.out.println("==========================================================");
            return false;
        }

        try {
            SimpleMailMessage msg = new SimpleMailMessage();
            msg.setFrom(fromEmail);
            msg.setTo(toEmail);
            msg.setSubject(subject);
            msg.setText(body);
            mailSender.send(msg);
            System.out.println("✅ " + purpose + " OTP Email sent from " + fromEmail + " to " + toEmail);
            return true;
        } catch (Exception e) {
            System.err.println("❌ Failed to send " + purpose + " OTP email to " + toEmail + ": " + e.getMessage());
            System.out.println("🔑 Fallback Console " + purpose + " OTP for " + toEmail + ": " + otp);
            return false;
        }
    }

    /**
     * Forgot Password OTP email sender.
     * Returns true if sent over SMTP, false if App Password is not yet configured (falls back to console log).
     */
    public boolean sendOtpEmail(String toEmail, String fullName, String otp) {
        String subject = "AlumniConnect — Password Reset Verification Code";
        String body = "Hello " + (fullName != null && !fullName.isBlank() ? fullName : "Member") + ",\n\n"
                + "We received a request to reset your AlumniConnect password.\n"
                + "Your 6-digit verification code (OTP) is: " + otp + "\n\n"
                + "This code expires in 10 minutes. If you did not request this, please ignore this email.\n\n"
                + "Regards,\nAlumniConnect Team";

        if (!isMailConfigured()) {
            System.out.println("==========================================================");
            System.out.println("⚠️ [SMTP NOT CONFIGURED] Configure Gmail App Password in application.properties.");
            System.out.println("📧 Simulated OTP Email From: " + fromEmail + " -> To: " + toEmail);
            System.out.println("🔑 OTP CODE: " + otp);
            System.out.println("==========================================================");
            return false;
        }

        try {
            SimpleMailMessage msg = new SimpleMailMessage();
            msg.setFrom(fromEmail);
            msg.setTo(toEmail);
            msg.setSubject(subject);
            msg.setText(body);
            mailSender.send(msg);
            System.out.println("✅ OTP Email sent from " + fromEmail + " to " + toEmail);
            return true;
        } catch (Exception e) {
            System.err.println("❌ Failed to send OTP email to " + toEmail + ": " + e.getMessage());
            System.out.println("🔑 Fallback Console OTP for " + toEmail + ": " + otp);
            return false;
        }
    }

    /**
     * Notifies every follower asynchronously whenever an author publishes a new post.
     */
    @Async
    public void notifyFollowersAboutNewPost(User author, Post post, List<User> followers) {
        if (followers == null || followers.isEmpty()) {
            return;
        }

        String preview = post.getContent();
        if (preview.length() > 180) {
            preview = preview.substring(0, 180) + "...";
        }

        String subject = "📢 " + author.getFullName() + " posted a new update on AlumniConnect!";
        String roleInfo = "ALUMNI".equalsIgnoreCase(author.getRole())
                ? (author.getDesignation() != null ? author.getDesignation() + " at " + author.getCompany() : "Alumnus")
                : (author.getBranch() != null ? author.getBranch() + " Student" : "Student");

        String bodyTemplate = "Hi %s,\n\n"
                + author.getFullName() + " (" + roleInfo + " • " + author.getCollege() + ") whom you follow just shared a new post:\n\n"
                + "\"" + preview + "\"\n\n"
                + "Log in to view, like, comment, or repost:\n"
                + "http://localhost:5173/feed\n\n"
                + "— AlumniConnect Notifications";

        for (User follower : followers) {
            if (follower.getEmail() == null || follower.getEmail().isBlank()) continue;

            if (!isMailConfigured()) {
                System.out.println("📧 [SIMULATED FOLLOWER EMAIL] From: " + fromEmail
                        + " | To: " + follower.getEmail()
                        + " | Subject: " + subject);
                continue;
            }

            try {
                SimpleMailMessage msg = new SimpleMailMessage();
                msg.setFrom(fromEmail);
                msg.setTo(follower.getEmail());
                msg.setSubject(subject);
                msg.setText(String.format(bodyTemplate, follower.getFullName()));
                mailSender.send(msg);
                System.out.println("✅ Post notification email sent from " + fromEmail + " to follower: " + follower.getEmail());
            } catch (Exception e) {
                System.err.println("❌ Failed to notify follower " + follower.getEmail() + ": " + e.getMessage());
            }
        }
    }
}
