package com.alumniconnect.service;

import com.alumniconnect.model.User;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

@Service
public class JwtService {

    private static final Base64.Encoder B64_ENC = Base64.getUrlEncoder().withoutPadding();
    private static final Base64.Decoder B64_DEC = Base64.getUrlDecoder();
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Value("${auth.jwt.secret}")
    private String jwtSecret;

    @Value("${auth.jwt.access-expiration-seconds:900}")
    private long accessExpirationSeconds;

    public long getAccessExpirationSeconds() {
        return accessExpirationSeconds;
    }

    public String generateAccessToken(User user, String deviceIdHash) {
        try {
            long nowSec = Instant.now().getEpochSecond();
            long expSec = nowSec + accessExpirationSeconds;

            Map<String, Object> header = Map.of("alg", "HS256", "typ", "JWT");
            Map<String, Object> payload = new LinkedHashMap<>();
            payload.put("sub", String.valueOf(user.getId()));
            payload.put("email", user.getEmail());
            payload.put("role", user.getRole());
            payload.put("did", deviceIdHash != null ? deviceIdHash : "");
            payload.put("iat", nowSec);
            payload.put("exp", expSec);
            payload.put("jti", UUID.randomUUID().toString());

            String encodedHeader = B64_ENC.encodeToString(objectMapper.writeValueAsBytes(header));
            String encodedPayload = B64_ENC.encodeToString(objectMapper.writeValueAsBytes(payload));
            String signingInput = encodedHeader + "." + encodedPayload;
            String signature = sign(signingInput);
            return signingInput + "." + signature;
        } catch (Exception e) {
            throw new IllegalStateException("Failed to generate JWT access token", e);
        }
    }

    @SuppressWarnings("unchecked")
    public Map<String, Object> parseAndValidate(String token) {
        if (token == null || token.isBlank()) return null;
        try {
            String[] parts = token.split("\\.");
            if (parts.length != 3) return null;

            String signingInput = parts[0] + "." + parts[1];
            String expectedSig = sign(signingInput);
            if (!MessageDigest.isEqual(
                    expectedSig.getBytes(StandardCharsets.UTF_8),
                    parts[2].getBytes(StandardCharsets.UTF_8))) {
                return null;
            }

            byte[] payloadBytes = B64_DEC.decode(parts[1]);
            Map<String, Object> claims = objectMapper.readValue(payloadBytes, Map.class);
            Object expObj = claims.get("exp");
            if (expObj == null) return null;
            long exp = Long.parseLong(String.valueOf(expObj));
            if (Instant.now().getEpochSecond() >= exp) {
                return null;
            }
            return claims;
        } catch (Exception e) {
            return null;
        }
    }

    private String sign(String input) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(jwtSecret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        byte[] sigBytes = mac.doFinal(input.getBytes(StandardCharsets.UTF_8));
        return B64_ENC.encodeToString(sigBytes);
    }
}
