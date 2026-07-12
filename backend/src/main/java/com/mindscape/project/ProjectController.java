package com.mindscape.project;

import com.mindscape.Database;
import io.javalin.http.Context;
import io.javalin.http.BadRequestResponse;
import io.javalin.http.NotFoundResponse;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public final class ProjectController {

    private ProjectController() {}

    public static void listProjects(Context ctx) throws Exception {
        String userId = ctx.attribute("userId");

        try (Connection conn = Database.connect();
             PreparedStatement ps = conn.prepareStatement("SELECT * FROM projects WHERE user_id = ? ORDER BY created_at DESC")) {
            ps.setString(1, userId);
            try (ResultSet rs = ps.executeQuery()) {
                List<Map<String, Object>> projects = new ArrayList<>();
                while (rs.next()) {
                    projects.add(Database.toMap(rs));
                }
                ctx.json(projects);
            }
        }
    }

    public static void createProject(Context ctx) throws Exception {
        String userId = ctx.attribute("userId");
        Map<String, String> body = ctx.bodyAsClass(HashMap.class);
        String name = body.get("name");
        String description = body.get("description");

        if (name == null || name.isBlank()) {
            throw new BadRequestResponse("Project name is required");
        }

        String projectId = UUID.randomUUID().toString();
        String now = Instant.now().toString();

        try (Connection conn = Database.connect();
             PreparedStatement ps = conn.prepareStatement(
                 "INSERT INTO projects (id, user_id, name, description, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)"
             )) {
            ps.setString(1, projectId);
            ps.setString(2, userId);
            ps.setString(3, name);
            ps.setString(4, description != null ? description : "");
            ps.setString(5, now);
            ps.setString(6, now);
            ps.executeUpdate();

            ctx.status(201).json(Map.of(
                "id", projectId,
                "name", name,
                "description", description != null ? description : "",
                "created_at", now
            ));
        }
    }

    public static void getProject(Context ctx) throws Exception {
        String userId = ctx.attribute("userId");
        String projectId = ctx.pathParam("id");

        try (Connection conn = Database.connect();
             PreparedStatement ps = conn.prepareStatement("SELECT * FROM projects WHERE id = ? AND user_id = ? LIMIT 1")) {
            ps.setString(1, projectId);
            ps.setString(2, userId);
            try (ResultSet rs = ps.executeQuery()) {
                if (!rs.next()) {
                    throw new NotFoundResponse("Project not found");
                }
                ctx.json(Database.toMap(rs));
            }
        }
    }

    public static void deleteProject(Context ctx) throws Exception {
        String userId = ctx.attribute("userId");
        String projectId = ctx.pathParam("id");

        try (Connection conn = Database.connect()) {
            // Verify ownership
            try (PreparedStatement ps = conn.prepareStatement("SELECT 1 FROM projects WHERE id = ? AND user_id = ? LIMIT 1")) {
                ps.setString(1, projectId);
                ps.setString(2, userId);
                try (ResultSet rs = ps.executeQuery()) {
                    if (!rs.next()) {
                        throw new NotFoundResponse("Project not found");
                    }
                }
            }

            conn.setAutoCommit(false);
            try {
                // Delete cascading dependencies manually as SQLite foreign keys might be disabled
                String[] tables = {
                    "documents", "concepts", "relationships", "timeline_events", 
                    "flashcards", "quizzes", "chat_threads", "bookmarks"
                };
                for (String table : tables) {
                    try (PreparedStatement ps = conn.prepareStatement("DELETE FROM " + table + " WHERE project_id = ?")) {
                        ps.setString(1, projectId);
                        ps.executeUpdate();
                    }
                }

                // Delete the project itself
                try (PreparedStatement ps = conn.prepareStatement("DELETE FROM projects WHERE id = ?")) {
                    ps.setString(1, projectId);
                    ps.executeUpdate();
                }

                conn.commit();
                ctx.status(204);
            } catch (Exception e) {
                conn.rollback();
                throw e;
            } finally {
                conn.setAutoCommit(true);
            }
        }
    }
}
