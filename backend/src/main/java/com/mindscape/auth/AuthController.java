package com.mindscape.auth;

import com.mindscape.Database;
import com.mindscape.JwtService;
import io.javalin.http.Context;
import io.javalin.http.BadRequestResponse;
import io.javalin.http.UnauthorizedResponse;
import org.mindrot.jbcrypt.BCrypt;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

public final class AuthController {

    private AuthController() {}

    public static void signup(Context ctx) throws Exception {
        Map<String, String> body = ctx.bodyAsClass(HashMap.class);
        String email = body.get("email");
        String name = body.get("name");
        String password = body.get("password");

        if (email == null || email.isBlank() || name == null || name.isBlank() || password == null || password.isBlank()) {
            throw new BadRequestResponse("Email, Name, and Password are required");
        }

        try (Connection conn = Database.connect()) {
            // Check duplicate
            try (PreparedStatement ps = conn.prepareStatement("SELECT 1 FROM users WHERE email = ? LIMIT 1")) {
                ps.setString(1, email);
                try (ResultSet rs = ps.executeQuery()) {
                    if (rs.next()) {
                        throw new BadRequestResponse("Email is already registered");
                    }
                }
            }

            String userId = UUID.randomUUID().toString();
            String passwordHash = BCrypt.hashpw(password, BCrypt.gensalt());
            String now = Instant.now().toString();

            try (PreparedStatement ps = conn.prepareStatement(
                "INSERT INTO users (id, email, name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)"
            )) {
                ps.setString(1, userId);
                ps.setString(2, email);
                ps.setString(3, name);
                ps.setString(4, passwordHash);
                ps.setString(5, now);
                ps.executeUpdate();
            }

            String token = JwtService.createToken(userId, email);
            ctx.status(201).json(Map.of(
                "token", token,
                "user", Map.of("id", userId, "email", email, "name", name)
            ));
        }
    }

    public static void login(Context ctx) throws Exception {
        Map<String, String> body = ctx.bodyAsClass(HashMap.class);
        String email = body.get("email");
        String password = body.get("password");

        if (email == null || email.isBlank() || password == null || password.isBlank()) {
            throw new BadRequestResponse("Email and Password are required");
        }

        try (Connection conn = Database.connect()) {
            try (PreparedStatement ps = conn.prepareStatement("SELECT * FROM users WHERE email = ? LIMIT 1")) {
                ps.setString(1, email);
                try (ResultSet rs = ps.executeQuery()) {
                    if (!rs.next()) {
                        throw new UnauthorizedResponse("Invalid email or password");
                    }

                    String userId = rs.getString("id");
                    String name = rs.getString("name");
                    String hash = rs.getString("password_hash");

                    if (!BCrypt.checkpw(password, hash)) {
                        throw new UnauthorizedResponse("Invalid email or password");
                    }

                    String token = JwtService.createToken(userId, email);
                    ctx.json(Map.of(
                        "token", token,
                        "user", Map.of("id", userId, "email", email, "name", name)
                    ));
                }
            }
        }
    }

    public static void me(Context ctx) throws Exception {
        // App.requireAuth runs before this and populates context attributes
        String userId = ctx.attribute("userId");
        if (userId == null) {
            throw new UnauthorizedResponse("Unauthorized");
        }

        try (Connection conn = Database.connect()) {
            try (PreparedStatement ps = conn.prepareStatement("SELECT id, email, name FROM users WHERE id = ? LIMIT 1")) {
                ps.setString(1, userId);
                try (ResultSet rs = ps.executeQuery()) {
                    if (!rs.next()) {
                        throw new UnauthorizedResponse("User not found");
                    }
                    ctx.json(Map.of(
                        "id", rs.getString("id"),
                        "email", rs.getString("email"),
                        "name", rs.getString("name")
                    ));
                }
            }
        }
    }

    public static void forgotPassword(Context ctx) throws Exception {
        Map<String, String> body = ctx.bodyAsClass(HashMap.class);
        String email = body.get("email");

        if (email == null || email.isBlank()) {
            throw new BadRequestResponse("Email is required");
        }

        try (Connection conn = Database.connect()) {
            try (PreparedStatement ps = conn.prepareStatement("SELECT 1 FROM users WHERE email = ? LIMIT 1")) {
                ps.setString(1, email);
                try (ResultSet rs = ps.executeQuery()) {
                    if (!rs.next()) {
                        throw new BadRequestResponse("Email address not registered");
                    }
                }
            }
        }

        ctx.json(Map.of(
            "message", "Reset code sent successfully.",
            "resetCode", "neuroverse123"
        ));
    }

    public static void resetPassword(Context ctx) throws Exception {
        Map<String, String> body = ctx.bodyAsClass(HashMap.class);
        String email = body.get("email");
        String resetCode = body.get("resetCode");
        String newPassword = body.get("newPassword");

        if (email == null || email.isBlank() || resetCode == null || resetCode.isBlank() || newPassword == null || newPassword.isBlank()) {
            throw new BadRequestResponse("Email, Reset Code, and New Password are required");
        }

        if (!"neuroverse123".equals(resetCode)) {
            throw new BadRequestResponse("Invalid reset code");
        }

        try (Connection conn = Database.connect()) {
            String newHash = BCrypt.hashpw(newPassword, BCrypt.gensalt());
            try (PreparedStatement ps = conn.prepareStatement("UPDATE users SET password_hash = ? WHERE email = ?")) {
                ps.setString(1, newHash);
                ps.setString(2, email);
                int updated = ps.executeUpdate();
                if (updated == 0) {
                    throw new BadRequestResponse("User not found");
                }
            }
        }

        ctx.json(Map.of("message", "Password has been reset successfully."));
    }

    public static void updateProfile(Context ctx) throws Exception {
        String userId = ctx.attribute("userId");
        if (userId == null) {
            throw new UnauthorizedResponse("Unauthorized");
        }

        Map<String, String> body = ctx.bodyAsClass(HashMap.class);
        String name = body.get("name");
        String currentPassword = body.get("currentPassword");
        String newPassword = body.get("newPassword");

        if (name == null || name.isBlank()) {
            throw new BadRequestResponse("Name is required");
        }

        try (Connection conn = Database.connect()) {
            conn.setAutoCommit(false);
            try {
                // Update Name
                try (PreparedStatement ps = conn.prepareStatement("UPDATE users SET name = ? WHERE id = ?")) {
                    ps.setString(1, name);
                    ps.setString(2, userId);
                    ps.executeUpdate();
                }

                // If password change requested
                if (currentPassword != null && !currentPassword.isBlank() && newPassword != null && !newPassword.isBlank()) {
                    String existingHash = "";
                    try (PreparedStatement ps = conn.prepareStatement("SELECT password_hash FROM users WHERE id = ? LIMIT 1")) {
                        ps.setString(1, userId);
                        try (ResultSet rs = ps.executeQuery()) {
                            if (rs.next()) {
                                existingHash = rs.getString("password_hash");
                            }
                        }
                    }

                    if (existingHash.isEmpty() || !BCrypt.checkpw(currentPassword, existingHash)) {
                        throw new BadRequestResponse("Incorrect current password");
                    }

                    String newHash = BCrypt.hashpw(newPassword, BCrypt.gensalt());
                    try (PreparedStatement ps = conn.prepareStatement("UPDATE users SET password_hash = ? WHERE id = ?")) {
                        ps.setString(1, newHash);
                        ps.setString(2, userId);
                        ps.executeUpdate();
                    }
                }

                conn.commit();
            } catch (Exception e) {
                conn.rollback();
                throw e;
            } finally {
                conn.setAutoCommit(true);
            }
        }

        ctx.json(Map.of("message", "Profile updated successfully.", "name", name));
    }
}
