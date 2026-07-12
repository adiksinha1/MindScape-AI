package com.mindscape.chat;

import com.google.gson.Gson;
import com.mindscape.Database;
import com.mindscape.ai.GeminiService;
import io.javalin.http.Context;
import io.javalin.http.NotFoundResponse;
import io.javalin.http.BadRequestResponse;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.time.Instant;
import java.util.*;

public final class ChatController {
    private static final Gson GSON = new Gson();

    private ChatController() {}

    public static void listThreads(Context ctx) throws Exception {
        String projectId = ctx.pathParam("id");
        String userId = ctx.attribute("userId");

        try (Connection conn = Database.connect()) {
            verifyOwnership(conn, projectId, userId);

            try (PreparedStatement ps = conn.prepareStatement("SELECT * FROM chat_threads WHERE project_id=? ORDER BY created_at DESC")) {
                ps.setString(1, projectId);
                try (ResultSet rs = ps.executeQuery()) {
                    List<Map<String, Object>> threads = new ArrayList<>();
                    while (rs.next()) {
                        threads.add(Database.toMap(rs));
                    }
                    ctx.json(threads);
                }
            }
        }
    }

    public static void createThread(Context ctx) throws Exception {
        String projectId = ctx.pathParam("id");
        String userId = ctx.attribute("userId");
        Map<String, String> body = ctx.bodyAsClass(HashMap.class);
        String title = body.get("title");

        if (title == null || title.isBlank()) {
            title = "New Conversation";
        }

        try (Connection conn = Database.connect()) {
            verifyOwnership(conn, projectId, userId);

            String threadId = UUID.randomUUID().toString();
            String now = Instant.now().toString();

            try (PreparedStatement ps = conn.prepareStatement(
                "INSERT INTO chat_threads (id, project_id, title, created_at) VALUES (?, ?, ?, ?)"
            )) {
                ps.setString(1, threadId);
                ps.setString(2, projectId);
                ps.setString(3, title);
                ps.setString(4, now);
                ps.executeUpdate();
            }

            ctx.status(201).json(Map.of("id", threadId, "title", title, "created_at", now));
        }
    }

    public static void listMessages(Context ctx) throws Exception {
        String projectId = ctx.pathParam("id");
        String userId = ctx.attribute("userId");
        String threadId = ctx.pathParam("threadId");

        try (Connection conn = Database.connect()) {
            verifyOwnership(conn, projectId, userId);

            // Verify thread exists
            try (PreparedStatement ps = conn.prepareStatement("SELECT 1 FROM chat_threads WHERE id=? AND project_id=? LIMIT 1")) {
                ps.setString(1, threadId);
                ps.setString(2, projectId);
                try (ResultSet rs = ps.executeQuery()) {
                    if (!rs.next()) {
                        throw new NotFoundResponse("Thread not found");
                    }
                }
            }

            try (PreparedStatement ps = conn.prepareStatement("SELECT * FROM chat_messages WHERE thread_id=? ORDER BY created_at ASC")) {
                ps.setString(1, threadId);
                try (ResultSet rs = ps.executeQuery()) {
                    List<Map<String, Object>> msgs = new ArrayList<>();
                    while (rs.next()) {
                        Map<String, Object> map = new LinkedHashMap<>();
                        map.put("id", rs.getString("id"));
                        map.put("thread_id", rs.getString("thread_id"));
                        map.put("role", rs.getString("role"));
                        map.put("content", rs.getString("content"));
                        map.put("citations", GSON.fromJson(rs.getString("citations_json"), List.class));
                        map.put("created_at", rs.getString("created_at"));
                        msgs.add(map);
                    }
                    ctx.json(msgs);
                }
            }
        }
    }

    public static void sendMessage(Context ctx) throws Exception {
        String projectId = ctx.pathParam("id");
        String userId = ctx.attribute("userId");
        String threadId = ctx.pathParam("threadId");

        Map<String, String> body = ctx.bodyAsClass(HashMap.class);
        String userContent = body.get("content");

        if (userContent == null || userContent.isBlank()) {
            throw new BadRequestResponse("Message content cannot be empty");
        }

        try (Connection conn = Database.connect()) {
            verifyOwnership(conn, projectId, userId);

            // Verify thread exists
            try (PreparedStatement ps = conn.prepareStatement("SELECT 1 FROM chat_threads WHERE id=? AND project_id=? LIMIT 1")) {
                ps.setString(1, threadId);
                ps.setString(2, projectId);
                try (ResultSet rs = ps.executeQuery()) {
                    if (!rs.next()) {
                        throw new NotFoundResponse("Thread not found");
                    }
                }
            }

            String now = Instant.now().toString();
            String userMsgId = UUID.randomUUID().toString();

            // 1. Save user message to database
            try (PreparedStatement ps = conn.prepareStatement(
                "INSERT INTO chat_messages (id, thread_id, role, content, citations_json, created_at) VALUES (?, ?, 'user', ?, '[]', ?)"
            )) {
                ps.setString(1, userMsgId);
                ps.setString(2, threadId);
                ps.setString(3, userContent);
                ps.setString(4, now);
                ps.executeUpdate();
            }

            // 2. Fetch all document texts inside this project for context
            StringBuilder contextBuilder = new StringBuilder();
            try (PreparedStatement ps = conn.prepareStatement("SELECT name, raw_text FROM documents WHERE project_id=?")) {
                ps.setString(1, projectId);
                try (ResultSet rs = ps.executeQuery()) {
                    while (rs.next()) {
                        contextBuilder.append("Source Document Name: ").append(rs.getString("name")).append("\n");
                        contextBuilder.append("Content:\n").append(rs.getString("raw_text")).append("\n\n");
                    }
                }
            }

            String documentContext = contextBuilder.toString();
            if (documentContext.isBlank()) {
                documentContext = "No documents have been uploaded to this project yet.";
            }

            // 3. Fetch chat history (limit to last 10 messages)
            List<Map<String, String>> history = new ArrayList<>();
            try (PreparedStatement ps = conn.prepareStatement(
                "SELECT role, content FROM chat_messages WHERE thread_id=? AND id != ? ORDER BY created_at ASC LIMIT 10"
            )) {
                ps.setString(1, threadId);
                ps.setString(2, userMsgId);
                try (ResultSet rs = ps.executeQuery()) {
                    while (rs.next()) {
                        history.add(Map.of(
                            "role", rs.getString("role"),
                            "content", rs.getString("content")
                        ));
                    }
                }
            }

            // 4. Invoke Gemini API Chat
            GeminiService.ChatResponse chatResponse;
            try {
                chatResponse = GeminiService.chat(documentContext, history, userContent);
            } catch (Exception e) {
                // If Gemini fails, save error message
                chatResponse = new GeminiService.ChatResponse();
                chatResponse.answer = "I'm sorry, I encountered an issue interacting with the AI engine. Error details: " + e.getMessage();
                chatResponse.citations = List.of();
            }

            String aiMsgId = UUID.randomUUID().toString();
            String aiNow = Instant.now().toString();

            // 5. Save AI message to database
            try (PreparedStatement ps = conn.prepareStatement(
                "INSERT INTO chat_messages (id, thread_id, role, content, citations_json, created_at) VALUES (?, ?, 'model', ?, ?, ?)"
            )) {
                ps.setString(1, aiMsgId);
                ps.setString(2, threadId);
                ps.setString(3, chatResponse.answer);
                ps.setString(4, GSON.toJson(chatResponse.citations));
                ps.setString(5, aiNow);
                ps.executeUpdate();
            }

            // Log chat study activity
            com.mindscape.Database.logActivity(conn, projectId, "chat", 0.1);

            // Return response
            ctx.status(201).json(Map.of(
                "id", aiMsgId,
                "role", "model",
                "content", chatResponse.answer,
                "citations", chatResponse.citations,
                "created_at", aiNow
            ));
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
}
