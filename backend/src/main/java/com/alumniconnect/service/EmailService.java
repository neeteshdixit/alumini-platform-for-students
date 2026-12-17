package com.alumniconnect.service;

import com.alumniconnect.model.NotificationPreference;
import com.alumniconnect.model.Post;
import com.alumniconnect.model.User;
import com.alumniconnect.repository.NotificationPreferenceRepository;
import jakarta.mail.internet.MimeMessage;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Service
public class EmailService {

    private static final String FRONTEND_BASE_URL = "http://localhost:5173";
    private static final DateTimeFormatter TS_FMT = DateTimeFormatter.ofPattern("MMM dd, yyyy • hh:mm a");

    private final JavaMailSender mailSender;
    private final NotificationPreferenceRepository preferenceRepository;

    @Value("${spring.mail.username:vyasriya872@gmail.com}")
    private String fromEmail;

    @Value("${spring.mail.password:}")
    private String mailPassword;

    public EmailService(JavaMailSender mailSender, NotificationPreferenceRepository preferenceRepository) {
        this.mailSender = mailSender;
        this.preferenceRepository = preferenceRepository;
    }

    private boolean isMailConfigured() {
        return mailPassword != null
                && !mailPassword.isBlank()
                && !mailPassword.contains("PASTE_YOUR");
    }

    /**
     * Signup / Login OTP email sender.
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
            System.err.println("⚠️ [SMTP NOT CONFIGURED] Configure Gmail App Password in application.properties.");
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
            return false;
        }
    }

    /**
     * Forgot Password OTP email sender.
     */
    public boolean sendOtpEmail(String toEmail, String fullName, String otp) {
        String subject = "AlumniConnect — Password Reset Verification Code";
        String body = "Hello " + (fullName != null && !fullName.isBlank() ? fullName : "Member") + ",\n\n"
                + "We received a request to reset your AlumniConnect password.\n"
                + "Your 6-digit verification code (OTP) is: " + otp + "\n\n"
                + "This code expires in 10 minutes. If you did not request this, please ignore this email.\n\n"
                + "Regards,\nAlumniConnect Team";

        if (!isMailConfigured()) {
            System.err.println("⚠️ [SMTP NOT CONFIGURED] Configure Gmail App Password in application.properties.");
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
            return false;
        }
    }

    /**
     * Sends a professional branded HTML notification email respecting user notification preferences.
     */
    @Async
    public void sendActivityNotificationEmail(User receiver, User sender, String type, String subject,
                                              String headlineMessage, String previewText, String targetPath) {
        if (receiver == null || receiver.getEmail() == null || receiver.getEmail().isBlank()) return;
        if (!isMailConfigured()) return;
        if (!isEmailAllowedForType(receiver.getId(), type)) return;

        try {
            String safePath = (targetPath != null && targetPath.startsWith("/")) ? targetPath : "/feed";
            String ctaUrl = FRONTEND_BASE_URL + safePath;
            String settingsUrl = FRONTEND_BASE_URL + "/notifications/settings";
            String timestamp = LocalDateTime.now().format(TS_FMT);

            String senderName = sender != null && sender.getFullName() != null ? escapeHtml(sender.getFullName()) : "AlumniConnect Member";
            String senderRoleMeta = buildSenderMeta(sender);
            String senderInitial = senderName.isEmpty() ? "A" : String.valueOf(Character.toUpperCase(senderName.charAt(0)));

            String previewHtml = "";
            if (previewText != null && !previewText.isBlank()) {
                previewHtml = "<div style='margin:16px 0;padding:14px 16px;background:#f8fafc;border-left:4px solid #2563eb;border-radius:8px;color:#334155;font-size:14px;line-height:1.5;'>"
                        + escapeHtml(previewText)
                        + "</div>";
            }

            String html = "<!DOCTYPE html><html><body style='margin:0;padding:0;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Arial,sans-serif;'>"
                    + "<div style='max-width:600px;margin:28px auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;box-shadow:0 4px 18px rgba(15,23,42,0.06);'>"
                    + "  <div style='background:linear-gradient(135deg,#1e3a8a,#1d4ed8);padding:22px 28px;color:#ffffff;'>"
                    + "    <div style='font-size:20px;font-weight:800;letter-spacing:-0.3px;'>🎓 AlumniConnect</div>"
                    + "    <div style='font-size:12px;color:#bfdbfe;margin-top:4px;'>Institutional Alumni &amp; Student Network</div>"
                    + "  </div>"
                    + "  <div style='padding:26px 28px;'>"
                    + "    <p style='margin:0 0 14px;font-size:15px;color:#0f172a;'>Hi <strong>" + escapeHtml(receiver.getFullName()) + "</strong>,</p>"
                    + "    <div style='display:flex;align-items:center;padding:12px 14px;background:#eff6ff;border:1px solid #dbeafe;border-radius:12px;margin-bottom:16px;'>"
                    + "      <div style='width:42px;height:42px;border-radius:50%;background:#1d4ed8;color:#ffffff;font-weight:800;font-size:16px;line-height:42px;text-align:center;margin-right:12px;'>" + senderInitial + "</div>"
                    + "      <div>"
                    + "        <div style='font-size:14px;font-weight:700;color:#0f172a;'>" + senderName + "</div>"
                    + "        <div style='font-size:12px;color:#475569;'>" + escapeHtml(senderRoleMeta) + "</div>"
                    + "      </div>"
                    + "    </div>"
                    + "    <p style='margin:0 0 10px;font-size:15px;font-weight:600;color:#1e293b;line-height:1.5;'>" + escapeHtml(headlineMessage) + "</p>"
                    + previewHtml
                    + "    <div style='margin:24px 0 18px;'>"
                    + "      <a href='" + ctaUrl + "' style='display:inline-block;padding:12px 24px;background:#1e3a8a;color:#ffffff;text-decoration:none;font-size:14px;font-weight:700;border-radius:10px;'>View Activity on AlumniConnect →</a>"
                    + "    </div>"
                    + "    <p style='margin:0;font-size:12px;color:#64748b;'>Activity time: " + escapeHtml(timestamp) + "</p>"
                    + "  </div>"
                    + "  <div style='padding:16px 28px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;'>"
                    + "    You received this alert because email notifications are enabled for your account. "
                    + "    <a href='" + settingsUrl + "' style='color:#2563eb;text-decoration:none;font-weight:600;'>Manage Notification Preferences</a>"
                    + "  </div>"
                    + "</div></body></html>";

            MimeMessage mimeMessage = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, true, "UTF-8");
            helper.setFrom(fromEmail);
            helper.setTo(receiver.getEmail());
            helper.setSubject(subject);
            helper.setText(html, true);
            mailSender.send(mimeMessage);
            System.out.println("✅ Notification HTML email [" + type + "] sent to " + receiver.getEmail());
        } catch (Exception e) {
            System.err.println("❌ Failed to send notification email [" + type + "] to " + receiver.getEmail() + ": " + e.getMessage());
        }
    }

    /**
     * Notifies every follower asynchronously whenever an author publishes a new post.
     */
    @Async
    public void notifyFollowersAboutNewPost(User author, Post post, List<User> followers) {
        if (followers == null || followers.isEmpty() || !isMailConfigured()) {
            return;
        }

        String preview = post.getContent();
        if (preview != null && preview.length() > 180) {
            preview = preview.substring(0, 180) + "...";
        }

        String subject = "📢 " + author.getFullName() + " posted a new update on AlumniConnect!";
        String headline = author.getFullName() + " just published a new post on AlumniConnect.";
        String targetPath = "/posts/" + post.getId();

        for (User follower : followers) {
            if (follower.getEmail() == null || follower.getEmail().isBlank()) continue;
            if (follower.getId().equals(author.getId())) continue;
            sendActivityNotificationEmail(follower, author, "NEW_POST", subject, headline, preview, targetPath);
        }
    }

    private boolean isEmailAllowedForType(Long userId, String type) {
        if (userId == null) return true;
        NotificationPreference pref = preferenceRepository.findByUserId(userId).orElse(null);
        if (pref == null) return true;

        return switch (type) {
            case "CONNECTION_REQUEST" -> Boolean.TRUE.equals(pref.getEmailConnectionRequest());
            case "CONNECTION_ACCEPTED" -> Boolean.TRUE.equals(pref.getEmailConnectionAccepted());
            case "NEW_FOLLOW" -> Boolean.TRUE.equals(pref.getEmailNewFollower());
            case "POST_LIKE" -> Boolean.TRUE.equals(pref.getEmailPostLike());
            case "POST_COMMENT" -> Boolean.TRUE.equals(pref.getEmailPostComment());
            case "POST_REPOST", "POST_SHARE" -> Boolean.TRUE.equals(pref.getEmailPostShare());
            case "NEW_POST" -> Boolean.TRUE.equals(pref.getEmailNewPost());
            default -> true;
        };
    }

    private String buildSenderMeta(User sender) {
        if (sender == null) return "AlumniConnect Community";
        if ("ALUMNI".equalsIgnoreCase(sender.getRole())) {
            String role = sender.getDesignation() != null && !sender.getDesignation().isBlank()
                    ? sender.getDesignation()
                    : "Alumnus";
            String company = sender.getCompany() != null && !sender.getCompany().isBlank()
                    ? " at " + sender.getCompany()
                    : "";
            return role + company + " • " + (sender.getCollege() != null ? sender.getCollege() : "");
        }
        if ("ADMIN".equalsIgnoreCase(sender.getRole())) {
            return "Platform Administrator • " + (sender.getCollege() != null ? sender.getCollege() : "");
        }
        String branch = sender.getBranch() != null && !sender.getBranch().isBlank() ? sender.getBranch() + " Student" : "Student";
        return branch + " • " + (sender.getCollege() != null ? sender.getCollege() : "");
    }

    private String escapeHtml(String input) {
        if (input == null) return "";
        return input.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&#39;");
    }
}
