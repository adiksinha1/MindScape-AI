package com.mindscape.galaxy;

import com.mindscape.Database;
import io.javalin.http.Context;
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

public final class GalaxyController {

    private GalaxyController() {}

    public static void getGraph(Context ctx) throws Exception {
        String projectId = ctx.pathParam("id");
        String userId = ctx.attribute("userId");

        try (Connection conn = Database.connect()) {
            verifyOwnership(conn, projectId, userId);

            // Fetch Concepts
            List<Map<String, Object>> nodes = new ArrayList<>();
            try (PreparedStatement ps = conn.prepareStatement("SELECT id, title, definition, importance FROM concepts WHERE project_id=?")) {
                ps.setString(1, projectId);
                try (ResultSet rs = ps.executeQuery()) {
                    while (rs.next()) {
                        nodes.add(Database.toMap(rs));
                    }
                }
            }

            // Fetch Relationships
            List<Map<String, Object>> edges = new ArrayList<>();
            try (PreparedStatement ps = conn.prepareStatement("SELECT id, source_concept_id, target_concept_id, relationship_type, strength FROM relationships WHERE project_id=?")) {
                ps.setString(1, projectId);
                try (ResultSet rs = ps.executeQuery()) {
                    while (rs.next()) {
                        edges.add(Database.toMap(rs));
                    }
                }
            }

            ctx.json(Map.of("nodes", nodes, "edges", edges));
        }
    }

    public static void getTimeline(Context ctx) throws Exception {
        String projectId = ctx.pathParam("id");
        String userId = ctx.attribute("userId");

        try (Connection conn = Database.connect()) {
            verifyOwnership(conn, projectId, userId);

            try (PreparedStatement ps = conn.prepareStatement("SELECT * FROM timeline_events WHERE project_id=? ORDER BY event_time ASC")) {
                ps.setString(1, projectId);
                try (ResultSet rs = ps.executeQuery()) {
                    List<Map<String, Object>> events = new ArrayList<>();
                    while (rs.next()) {
                        events.add(Database.toMap(rs));
                    }
                    ctx.json(events);
                }
            }
        }
    }

    public static void getAnalytics(Context ctx) throws Exception {
        String projectId = ctx.pathParam("id");
        String userId = ctx.attribute("userId");

        try (Connection conn = Database.connect()) {
            verifyOwnership(conn, projectId, userId);

            int docCount = getCount(conn, "SELECT COUNT(*) FROM documents WHERE project_id=?", projectId);
            int conceptCount = getCount(conn, "SELECT COUNT(*) FROM concepts WHERE project_id=?", projectId);
            int fcCount = getCount(conn, "SELECT COUNT(*) FROM flashcards WHERE project_id=?", projectId);
            int quizCount = getCount(conn, "SELECT COUNT(*) FROM quizzes WHERE project_id=?", projectId);

            // Fetch average difficulty score
            double avgDifficulty = 0.0;
            try (PreparedStatement ps = conn.prepareStatement("SELECT AVG(difficulty_score) FROM document_insights WHERE document_id IN (SELECT id FROM documents WHERE project_id=?)")) {
                ps.setString(1, projectId);
                try (ResultSet rs = ps.executeQuery()) {
                    if (rs.next()) {
                        avgDifficulty = rs.getDouble(1);
                    }
                }
            }

            // 1. Calculate real Study Hours from database
            double studyHours = 0.0;
            try (PreparedStatement ps = conn.prepareStatement("SELECT SUM(duration_hours) FROM study_activities WHERE project_id=?")) {
                ps.setString(1, projectId);
                try (ResultSet rs = ps.executeQuery()) {
                    if (rs.next()) {
                        studyHours = rs.getDouble(1);
                    }
                }
            }

            // 2. Calculate real Learning Streak (consecutive days of study activities)
            int streakDays = 0;
            try (PreparedStatement ps = conn.prepareStatement(
                "SELECT DISTINCT substr(created_at, 1, 10) FROM study_activities WHERE project_id=? ORDER BY created_at DESC"
            )) {
                ps.setString(1, projectId);
                try (ResultSet rs = ps.executeQuery()) {
                    java.time.LocalDate today = java.time.LocalDate.now();
                    java.time.LocalDate expected = today;
                    boolean first = true;
                    while (rs.next()) {
                        String dateStr = rs.getString(1);
                        try {
                            java.time.LocalDate activityDate = java.time.LocalDate.parse(dateStr);
                            if (first) {
                                first = false;
                                if (activityDate.equals(today) || activityDate.equals(today.minusDays(1))) {
                                    expected = activityDate;
                                    streakDays++;
                                } else {
                                    break;
                                }
                            } else {
                                if (activityDate.equals(expected.minusDays(1))) {
                                    expected = activityDate;
                                    streakDays++;
                                } else {
                                    break;
                                }
                            }
                        } catch (Exception e) {
                            // ignore malformed date string
                        }
                    }
                }
            }

            // 3. Fetch progressTimeline grouped by day of the week
            List<Map<String, Object>> progressTimeline = new ArrayList<>();
            String[] weekDays = {"Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"};
            double[] dailyHours = new double[7];
            try (PreparedStatement ps = conn.prepareStatement("SELECT created_at, duration_hours FROM study_activities WHERE project_id=?")) {
                ps.setString(1, projectId);
                try (ResultSet rs = ps.executeQuery()) {
                    while (rs.next()) {
                        String createdAt = rs.getString("created_at");
                        double hours = rs.getDouble("duration_hours");
                        try {
                            java.time.Instant instant = java.time.Instant.parse(createdAt);
                            java.time.ZonedDateTime zdt = instant.atZone(java.time.ZoneId.systemDefault());
                            int dayOfWeekVal = zdt.getDayOfWeek().getValue(); // 1 = Monday, 7 = Sunday
                            dailyHours[dayOfWeekVal - 1] += hours;
                        } catch (Exception e) {
                            // Ignore malformed dates
                        }
                    }
                }
            }
            for (int i = 0; i < 7; i++) {
                progressTimeline.add(Map.of(
                    "day", weekDays[i],
                    "hours", Math.round(dailyHours[i] * 10.0) / 10.0
                ));
            }

            // 4. Fetch Strongest Subject Area & Needs Review from quiz_submissions
            String strongestSubject = "Ingested architecture";
            String strongestDesc = "Excellent retrieval performance in quiz sections regarding architectural patterns.";
            String weakSubject = "Tradeoff Principles";
            String weakDesc = "Low quiz score on consistency tradeoffs. Review flashcards to build mastery.";

            try (PreparedStatement ps = conn.prepareStatement(
                "SELECT strong_topic, weak_topic, score, total FROM quiz_submissions WHERE project_id=? ORDER BY created_at DESC LIMIT 1"
            )) {
                ps.setString(1, projectId);
                try (ResultSet rs = ps.executeQuery()) {
                    if (rs.next()) {
                        strongestSubject = rs.getString("strong_topic");
                        weakSubject = rs.getString("weak_topic");
                        double score = rs.getDouble("score");
                        double total = rs.getDouble("total");
                        int percent = (int) Math.round((score / total) * 100);
                        strongestDesc = "Demonstrated strong concept understanding on this topic during your last quiz evaluation (" + percent + "% correct).";
                        weakDesc = "Identified as a challenge area during your last quiz evaluation. Take a quiz or review flashcards to build mastery.";
                    }
                }
            }

            Map<String, Object> response = new HashMap<>();
            response.put("documentCount", docCount);
            response.put("conceptCount", conceptCount);
            response.put("flashcardCount", fcCount);
            response.put("quizCount", quizCount);
            response.put("averageDifficulty", Math.round(avgDifficulty * 10.0) / 10.0);
            response.put("completionPercentage", conceptCount > 0 ? Math.min(100, docCount * 15 + 20) : 0);
            response.put("progressTimeline", progressTimeline);
            response.put("studyHours", Math.round(studyHours * 10.0) / 10.0);
            response.put("streakDays", streakDays);
            response.put("strongestSubject", strongestSubject);
            response.put("strongestDesc", strongestDesc);
            response.put("weakSubject", weakSubject);
            response.put("weakDesc", weakDesc);

            ctx.json(response);
        }
    }

    public static void listNotifications(Context ctx) throws Exception {
        String userId = ctx.attribute("userId");

        try (Connection conn = Database.connect();
             PreparedStatement ps = conn.prepareStatement("SELECT * FROM notifications WHERE user_id=? ORDER BY created_at DESC LIMIT 50")) {
            ps.setString(1, userId);
            try (ResultSet rs = ps.executeQuery()) {
                List<Map<String, Object>> list = new ArrayList<>();
                while (rs.next()) {
                    list.add(Database.toMap(rs));
                }
                ctx.json(list);
            }
        }
    }

    public static void markNotificationRead(Context ctx) throws Exception {
        String userId = ctx.attribute("userId");
        String notificationId = ctx.pathParam("id");

        try (Connection conn = Database.connect();
             PreparedStatement ps = conn.prepareStatement("UPDATE notifications SET read=1 WHERE id=? AND user_id=?")) {
            ps.setString(1, notificationId);
            ps.setString(2, userId);
            ps.executeUpdate();
            ctx.status(204);
        }
    }

    public static void addBookmark(Context ctx) throws Exception {
        String userId = ctx.attribute("userId");
        String projectId = ctx.pathParam("id");
        Map<String, String> body = ctx.bodyAsClass(HashMap.class);
        String itemType = body.get("itemType");
        String itemRef = body.get("itemRef");

        if (itemType == null || itemRef == null) {
            ctx.status(400).result("itemType and itemRef are required");
            return;
        }

        try (Connection conn = Database.connect();
             PreparedStatement ps = conn.prepareStatement(
                 "INSERT INTO bookmarks (id, user_id, project_id, item_type, item_ref, created_at) VALUES (?, ?, ?, ?, ?, ?)"
             )) {
            ps.setString(1, UUID.randomUUID().toString());
            ps.setString(2, userId);
            ps.setString(3, projectId);
            ps.setString(4, itemType);
            ps.setString(5, itemRef);
            ps.setString(6, Instant.now().toString());
            ps.executeUpdate();
            ctx.status(201).json(Map.of("status", "bookmarked"));
        }
    }

    public static void listBookmarks(Context ctx) throws Exception {
        String userId = ctx.attribute("userId");
        String projectId = ctx.pathParam("id");

        try (Connection conn = Database.connect();
             PreparedStatement ps = conn.prepareStatement("SELECT * FROM bookmarks WHERE project_id=? AND user_id=? ORDER BY created_at DESC")) {
            ps.setString(1, projectId);
            ps.setString(2, userId);
            try (ResultSet rs = ps.executeQuery()) {
                List<Map<String, Object>> list = new ArrayList<>();
                while (rs.next()) {
                    list.add(Database.toMap(rs));
                }
                ctx.json(list);
            }
        }
    }

    private static void verifyOwnership(Connection conn, String projectId, String userId) throws Exception {
        try (PreparedStatement ps = conn.prepareStatement("SELECT 1 FROM projects WHERE id=? AND user_id=? LIMIT 1")) {
            ps.setString(1, projectId);
            ps.setString(2, userId);
            try (ResultSet rs = ps.executeQuery()) {
                if (!rs.next()) {
                    throw new NotFoundResponse("Project not found");
                }
            }
        }
    }

    private static int getCount(Connection conn, String sql, String param) throws Exception {
        try (PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, param);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() ? rs.getInt(1) : 0;
            }
        }
    }
}
