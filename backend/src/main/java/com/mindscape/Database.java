package com.mindscape;

import com.google.gson.Gson;
import com.google.gson.reflect.TypeToken;
import org.mindrot.jbcrypt.BCrypt;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.*;
import java.time.Instant;
import java.util.*;

public final class Database {
    public static final Gson GSON = new Gson();
    private static final String DB_URL = "jdbc:sqlite:" + Config.env("DB_PATH", "data/mindscape.db");

    private Database() {
    }

    public static Connection connect() throws SQLException {
        return DriverManager.getConnection(DB_URL);
    }

    public static void init() throws SQLException, IOException {
        Files.createDirectories(Path.of("data"));
        Files.createDirectories(Path.of("storage/uploads"));
        try (Connection conn = connect(); Statement stmt = conn.createStatement()) {
            stmt.execute("""
                CREATE TABLE IF NOT EXISTS users (
                    id TEXT PRIMARY KEY,
                    email TEXT UNIQUE NOT NULL,
                    name TEXT NOT NULL,
                    password_hash TEXT NOT NULL,
                    created_at TEXT NOT NULL
                );
            """);
            stmt.execute("""
                CREATE TABLE IF NOT EXISTS projects (
                    id TEXT PRIMARY KEY,
                    user_id TEXT NOT NULL,
                    name TEXT NOT NULL,
                    description TEXT NOT NULL,
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL
                );
            """);
            stmt.execute("""
                CREATE TABLE IF NOT EXISTS documents (
                    id TEXT PRIMARY KEY,
                    project_id TEXT NOT NULL,
                    name TEXT NOT NULL,
                    content_type TEXT NOT NULL,
                    source_type TEXT NOT NULL,
                    source_ref TEXT NOT NULL,
                    raw_text TEXT NOT NULL,
                    created_at TEXT NOT NULL
                );
            """);
            stmt.execute("""
                CREATE TABLE IF NOT EXISTS concepts (
                    id TEXT PRIMARY KEY,
                    project_id TEXT NOT NULL,
                    title TEXT NOT NULL,
                    definition TEXT NOT NULL,
                    importance REAL NOT NULL
                );
            """);
            stmt.execute("""
                CREATE TABLE IF NOT EXISTS relationships (
                    id TEXT PRIMARY KEY,
                    project_id TEXT NOT NULL,
                    source_concept_id TEXT NOT NULL,
                    target_concept_id TEXT NOT NULL,
                    relationship_type TEXT NOT NULL,
                    strength REAL NOT NULL
                );
            """);
            stmt.execute("""
                CREATE TABLE IF NOT EXISTS timeline_events (
                    id TEXT PRIMARY KEY,
                    project_id TEXT NOT NULL,
                    title TEXT NOT NULL,
                    description TEXT NOT NULL,
                    event_time TEXT NOT NULL,
                    confidence REAL NOT NULL
                );
            """);
            stmt.execute("""
                CREATE TABLE IF NOT EXISTS flashcards (
                    id TEXT PRIMARY KEY,
                    project_id TEXT NOT NULL,
                    front_text TEXT NOT NULL,
                    back_text TEXT NOT NULL,
                    difficulty TEXT NOT NULL,
                    bookmarked INTEGER NOT NULL DEFAULT 0
                );
            """);
            stmt.execute("""
                CREATE TABLE IF NOT EXISTS quizzes (
                    id TEXT PRIMARY KEY,
                    project_id TEXT NOT NULL,
                    title TEXT NOT NULL,
                    created_at TEXT NOT NULL
                );
            """);
            stmt.execute("""
                CREATE TABLE IF NOT EXISTS quiz_questions (
                    id TEXT PRIMARY KEY,
                    quiz_id TEXT NOT NULL,
                    question TEXT NOT NULL,
                    type TEXT NOT NULL,
                    options_json TEXT NOT NULL,
                    answer TEXT NOT NULL
                );
            """);
            stmt.execute("""
                CREATE TABLE IF NOT EXISTS chat_threads (
                    id TEXT PRIMARY KEY,
                    project_id TEXT NOT NULL,
                    title TEXT NOT NULL,
                    created_at TEXT NOT NULL
                );
            """);
            stmt.execute("""
                CREATE TABLE IF NOT EXISTS chat_messages (
                    id TEXT PRIMARY KEY,
                    thread_id TEXT NOT NULL,
                    role TEXT NOT NULL,
                    content TEXT NOT NULL,
                    citations_json TEXT NOT NULL,
                    created_at TEXT NOT NULL
                );
            """);
            stmt.execute("""
                CREATE TABLE IF NOT EXISTS bookmarks (
                    id TEXT PRIMARY KEY,
                    user_id TEXT NOT NULL,
                    project_id TEXT NOT NULL,
                    item_type TEXT NOT NULL,
                    item_ref TEXT NOT NULL,
                    created_at TEXT NOT NULL
                );
            """);
            stmt.execute("""
                CREATE TABLE IF NOT EXISTS document_insights (
                    document_id TEXT PRIMARY KEY,
                    summary TEXT,
                    revision_notes TEXT,
                    interview_questions TEXT,
                    important_topics TEXT,
                    difficulty_score REAL,
                    estimated_reading_time INTEGER
                );
            """);
            stmt.execute("""
                CREATE TABLE IF NOT EXISTS notifications (
                    id TEXT PRIMARY KEY,
                    user_id TEXT NOT NULL,
                    title TEXT NOT NULL,
                    message TEXT NOT NULL,
                    read INTEGER NOT NULL DEFAULT 0,
                    created_at TEXT NOT NULL
                );
            """);
            stmt.execute("""
                CREATE TABLE IF NOT EXISTS quiz_submissions (
                    id TEXT PRIMARY KEY,
                    project_id TEXT NOT NULL,
                    quiz_id TEXT NOT NULL,
                    score REAL NOT NULL,
                    total REAL NOT NULL,
                    strong_topic TEXT,
                    weak_topic TEXT,
                    created_at TEXT NOT NULL
                );
            """);
            stmt.execute("""
                CREATE TABLE IF NOT EXISTS study_activities (
                    id TEXT PRIMARY KEY,
                    project_id TEXT NOT NULL,
                    activity_type TEXT NOT NULL,
                    duration_hours REAL NOT NULL,
                    created_at TEXT NOT NULL
                );
            """);
        }
        seedDemoData();
    }

    private static void seedDemoData() throws SQLException {
        try (Connection conn = connect()) {
            if (exists(conn, "SELECT 1 FROM users LIMIT 1")) {
                if (!exists(conn, "SELECT 1 FROM study_activities LIMIT 1")) {
                    String existingProjId = null;
                    try (PreparedStatement ps = conn.prepareStatement("SELECT id FROM projects LIMIT 1")) {
                        try (ResultSet rs = ps.executeQuery()) {
                            if (rs.next()) {
                                existingProjId = rs.getString(1);
                            }
                        }
                    }
                    if (existingProjId != null) {
                        String now = Instant.now().toString();
                        seedActivityAndSubmissions(conn, existingProjId, now);
                    }
                }
                return;
            }
            String userId = UUID.randomUUID().toString();
            String projectId = UUID.randomUUID().toString();
            String now = Instant.now().toString();
            try (PreparedStatement user = conn.prepareStatement(
                "INSERT INTO users(id,email,name,password_hash,created_at) VALUES(?,?,?,?,?)"
            )) {
                user.setString(1, userId);
                user.setString(2, "demo@mindscape.ai");
                user.setString(3, "Demo User");
                user.setString(4, BCrypt.hashpw("mindscape123", BCrypt.gensalt()));
                user.setString(5, now);
                user.executeUpdate();
            }
            try (PreparedStatement project = conn.prepareStatement(
                "INSERT INTO projects(id,user_id,name,description,created_at,updated_at) VALUES(?,?,?,?,?,?)"
            )) {
                project.setString(1, projectId);
                project.setString(2, userId);
                project.setString(3, "Distributed Systems Galaxy");
                project.setString(4, "A sample universe generated from architecture and code notes.");
                project.setString(5, now);
                project.setString(6, now);
                project.executeUpdate();
            }
            insertConcept(conn, projectId, "Consistency", "Tradeoff between strict correctness and availability.", 0.91);
            insertConcept(conn, projectId, "CAP Theorem", "A distributed system can only guarantee two of consistency, availability, partition tolerance.", 0.95);
            insertConcept(conn, projectId, "Eventual Consistency", "Writes propagate asynchronously and converge over time.", 0.87);
            insertRelationship(conn, projectId, "CAP Theorem", "Consistency", "constrains", 0.93);
            insertRelationship(conn, projectId, "Consistency", "Eventual Consistency", "specializes", 0.82);
            insertTimeline(conn, projectId, "Base Principles Learned", "Core distributed system principles extracted from notes.", now, 0.9);
            insertFlashcard(conn, projectId, "What does CAP theorem state?", "Only two of C, A, and P can be fully guaranteed during partitions.", "medium");
            insertQuiz(conn, projectId);

            // Seed initial study activities and quiz submissions for the new project
            seedActivityAndSubmissions(conn, projectId, now);
        }
    }

    private static void seedActivityAndSubmissions(Connection conn, String projectId, String now) throws SQLException {
        // Seed initial study activities for the demo project to make analytics dashboard pop!
        try (PreparedStatement activity = conn.prepareStatement(
            "INSERT INTO study_activities(id,project_id,activity_type,duration_hours,created_at) VALUES(?,?,?,?,?)"
        )) {
            String[] days = {"2026-07-06T12:00:00Z", "2026-07-07T12:00:00Z", "2026-07-08T12:00:00Z", "2026-07-09T12:00:00Z", "2026-07-10T12:00:00Z", "2026-07-11T12:00:00Z", "2026-07-12T12:00:00Z"};
            double[] hours = {1.2, 1.8, 1.5, 2.1, 2.5, 3.0, 2.2};
            String[] types = {"upload", "chat", "flashcard", "quiz", "chat", "flashcard", "quiz"};
            for (int i = 0; i < days.length; i++) {
                activity.setString(1, UUID.randomUUID().toString());
                activity.setString(2, projectId);
                activity.setString(3, types[i]);
                activity.setDouble(4, hours[i]);
                activity.setString(5, days[i]);
                activity.executeUpdate();
            }
        }

        // Seed initial quiz submission
        try (PreparedStatement subm = conn.prepareStatement(
            "INSERT INTO quiz_submissions(id,project_id,quiz_id,score,total,strong_topic,weak_topic,created_at) VALUES(?,?,?,?,?,?,?,?)"
        )) {
            subm.setString(1, UUID.randomUUID().toString());
            subm.setString(2, projectId);
            subm.setString(3, "seeded-quiz-id");
            subm.setDouble(4, 4.0);
            subm.setDouble(5, 5.0);
            subm.setString(6, "Architecture Definitions");
            subm.setString(7, "Tradeoff Principles");
            subm.setString(8, now);
            subm.executeUpdate();
        }
    }

    private static boolean exists(Connection conn, String query) throws SQLException {
        try (Statement st = conn.createStatement(); ResultSet rs = st.executeQuery(query)) {
            return rs.next();
        }
    }

    private static void insertConcept(Connection conn, String projectId, String title, String definition, double importance) throws SQLException {
        try (PreparedStatement ps = conn.prepareStatement(
            "INSERT INTO concepts(id,project_id,title,definition,importance) VALUES(?,?,?,?,?)"
        )) {
            ps.setString(1, UUID.randomUUID().toString());
            ps.setString(2, projectId);
            ps.setString(3, title);
            ps.setString(4, definition);
            ps.setDouble(5, importance);
            ps.executeUpdate();
        }
    }

    private static void insertRelationship(Connection conn, String projectId, String sourceTitle, String targetTitle, String type, double strength) throws SQLException {
        String sourceId = conceptIdByTitle(conn, projectId, sourceTitle);
        String targetId = conceptIdByTitle(conn, projectId, targetTitle);
        if (sourceId == null || targetId == null) {
            return;
        }
        try (PreparedStatement ps = conn.prepareStatement(
            "INSERT INTO relationships(id,project_id,source_concept_id,target_concept_id,relationship_type,strength) VALUES(?,?,?,?,?,?)"
        )) {
            ps.setString(1, UUID.randomUUID().toString());
            ps.setString(2, projectId);
            ps.setString(3, sourceId);
            ps.setString(4, targetId);
            ps.setString(5, type);
            ps.setDouble(6, strength);
            ps.executeUpdate();
        }
    }

    private static String conceptIdByTitle(Connection conn, String projectId, String title) throws SQLException {
        try (PreparedStatement ps = conn.prepareStatement("SELECT id FROM concepts WHERE project_id=? AND title=? LIMIT 1")) {
            ps.setString(1, projectId);
            ps.setString(2, title);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() ? rs.getString("id") : null;
            }
        }
    }

    private static void insertTimeline(Connection conn, String projectId, String title, String description, String eventTime, double confidence) throws SQLException {
        try (PreparedStatement ps = conn.prepareStatement(
            "INSERT INTO timeline_events(id,project_id,title,description,event_time,confidence) VALUES(?,?,?,?,?,?)"
        )) {
            ps.setString(1, UUID.randomUUID().toString());
            ps.setString(2, projectId);
            ps.setString(3, title);
            ps.setString(4, description);
            ps.setString(5, eventTime);
            ps.setDouble(6, confidence);
            ps.executeUpdate();
        }
    }

    private static void insertFlashcard(Connection conn, String projectId, String front, String back, String difficulty) throws SQLException {
        try (PreparedStatement ps = conn.prepareStatement(
            "INSERT INTO flashcards(id,project_id,front_text,back_text,difficulty,bookmarked) VALUES(?,?,?,?,?,0)"
        )) {
            ps.setString(1, UUID.randomUUID().toString());
            ps.setString(2, projectId);
            ps.setString(3, front);
            ps.setString(4, back);
            ps.setString(5, difficulty);
            ps.executeUpdate();
        }
    }

    private static void insertQuiz(Connection conn, String projectId) throws SQLException {
        String quizId = UUID.randomUUID().toString();
        try (PreparedStatement q = conn.prepareStatement(
            "INSERT INTO quizzes(id,project_id,title,created_at) VALUES(?,?,?,?)"
        )) {
            q.setString(1, quizId);
            q.setString(2, projectId);
            q.setString(3, "Distributed Systems Core Quiz");
            q.setString(4, Instant.now().toString());
            q.executeUpdate();
        }
        List<String> options = Arrays.asList("Consistency and Availability", "Latency and Throughput", "Cache and Queue", "Primary and Replica");
        try (PreparedStatement qq = conn.prepareStatement(
            "INSERT INTO quiz_questions(id,quiz_id,question,type,options_json,answer) VALUES(?,?,?,?,?,?)"
        )) {
            qq.setString(1, UUID.randomUUID().toString());
            qq.setString(2, quizId);
            qq.setString(3, "CAP theorem is primarily about which tradeoff?");
            qq.setString(4, "mcq");
            qq.setString(5, GSON.toJson(options));
            qq.setString(6, "Consistency and Availability");
            qq.executeUpdate();
        }
    }

    public static Map<String, Object> toMap(ResultSet rs) throws SQLException {
        ResultSetMetaData md = rs.getMetaData();
        int cols = md.getColumnCount();
        Map<String, Object> map = new LinkedHashMap<>();
        for (int i = 1; i <= cols; i++) {
            map.put(md.getColumnName(i), rs.getObject(i));
        }
        return map;
    }

    public static List<Map<String, Object>> queryRows(Connection conn, PreparedStatement ps) throws SQLException {
        try (ResultSet rs = ps.executeQuery()) {
            List<Map<String, Object>> rows = new ArrayList<>();
            while (rs.next()) {
                rows.add(toMap(rs));
            }
            return rows;
        }
    }

    public static List<String> parseStringList(String json) {
        if (json == null || json.isBlank()) {
            return List.of();
        }
        return GSON.fromJson(json, new TypeToken<List<String>>() {
        }.getType());
    }

    public static void logActivity(Connection conn, String projectId, String type, double hours) throws SQLException {
        try (PreparedStatement ps = conn.prepareStatement(
            "INSERT INTO study_activities(id,project_id,activity_type,duration_hours,created_at) VALUES(?,?,?,?,?)"
        )) {
            ps.setString(1, UUID.randomUUID().toString());
            ps.setString(2, projectId);
            ps.setString(3, type);
            ps.setDouble(4, hours);
            ps.setString(5, Instant.now().toString());
            ps.executeUpdate();
        }
    }
}

