package com.mindscape.study;

import com.google.gson.Gson;
import com.mindscape.Database;
import io.javalin.http.Context;
import io.javalin.http.NotFoundResponse;
import io.javalin.http.BadRequestResponse;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public final class StudyController {
    private static final Gson GSON = new Gson();

    private StudyController() {}

    public static void listFlashcards(Context ctx) throws Exception {
        String projectId = ctx.pathParam("id");
        String userId = ctx.attribute("userId");

        try (Connection conn = Database.connect()) {
            verifyOwnership(conn, projectId, userId);

            try (PreparedStatement ps = conn.prepareStatement("SELECT * FROM flashcards WHERE project_id=?")) {
                ps.setString(1, projectId);
                try (ResultSet rs = ps.executeQuery()) {
                    List<Map<String, Object>> cards = new ArrayList<>();
                    while (rs.next()) {
                        Map<String, Object> map = new LinkedHashMap<>();
                        map.put("id", rs.getString("id"));
                        map.put("project_id", rs.getString("project_id"));
                        map.put("front_text", rs.getString("front_text"));
                        map.put("back_text", rs.getString("back_text"));
                        map.put("difficulty", rs.getString("difficulty"));
                        map.put("bookmarked", rs.getInt("bookmarked") == 1);
                        cards.add(map);
                    }
                    ctx.json(cards);
                }
            }
        }
    }

    public static void bookmarkFlashcard(Context ctx) throws Exception {
        String projectId = ctx.pathParam("id");
        String userId = ctx.attribute("userId");
        String flashcardId = ctx.pathParam("fcId");

        try (Connection conn = Database.connect()) {
            verifyOwnership(conn, projectId, userId);

            // Fetch current state
            int currentVal = 0;
            try (PreparedStatement ps = conn.prepareStatement("SELECT bookmarked FROM flashcards WHERE id=? AND project_id=? LIMIT 1")) {
                ps.setString(1, flashcardId);
                ps.setString(2, projectId);
                try (ResultSet rs = ps.executeQuery()) {
                    if (!rs.next()) {
                        throw new NotFoundResponse("Flashcard not found");
                    }
                    currentVal = rs.getInt("bookmarked");
                }
            }

            int newVal = (currentVal == 1) ? 0 : 1;
            try (PreparedStatement ps = conn.prepareStatement("UPDATE flashcards SET bookmarked=? WHERE id=? AND project_id=?")) {
                ps.setInt(1, newVal);
                ps.setString(2, flashcardId);
                ps.setString(3, projectId);
                ps.executeUpdate();
            }

            ctx.json(Map.of("id", flashcardId, "bookmarked", newVal == 1));
        }
    }

    public static void listQuizzes(Context ctx) throws Exception {
        String projectId = ctx.pathParam("id");
        String userId = ctx.attribute("userId");

        try (Connection conn = Database.connect()) {
            verifyOwnership(conn, projectId, userId);

            try (PreparedStatement ps = conn.prepareStatement("SELECT * FROM quizzes WHERE project_id=? ORDER BY created_at DESC")) {
                ps.setString(1, projectId);
                try (ResultSet rs = ps.executeQuery()) {
                    List<Map<String, Object>> quizzes = new ArrayList<>();
                    while (rs.next()) {
                        quizzes.add(Database.toMap(rs));
                    }
                    ctx.json(quizzes);
                }
            }
        }
    }

    public static void getQuiz(Context ctx) throws Exception {
        String projectId = ctx.pathParam("id");
        String userId = ctx.attribute("userId");
        String quizId = ctx.pathParam("quizId");

        try (Connection conn = Database.connect()) {
            verifyOwnership(conn, projectId, userId);

            Map<String, Object> quizInfo = null;
            try (PreparedStatement ps = conn.prepareStatement("SELECT * FROM quizzes WHERE id=? AND project_id=? LIMIT 1")) {
                ps.setString(1, quizId);
                ps.setString(2, projectId);
                try (ResultSet rs = ps.executeQuery()) {
                    if (!rs.next()) {
                        throw new NotFoundResponse("Quiz not found");
                    }
                    quizInfo = Database.toMap(rs);
                }
            }

            List<Map<String, Object>> questions = new ArrayList<>();
            try (PreparedStatement ps = conn.prepareStatement("SELECT id, question, type, options_json, answer FROM quiz_questions WHERE quiz_id=?")) {
                ps.setString(1, quizId);
                try (ResultSet rs = ps.executeQuery()) {
                    while (rs.next()) {
                        Map<String, Object> q = new LinkedHashMap<>();
                        q.put("id", rs.getString("id"));
                        q.put("question", rs.getString("question"));
                        q.put("type", rs.getString("type"));
                        q.put("options", GSON.fromJson(rs.getString("options_json"), List.class));
                        q.put("answer", rs.getString("answer")); // Return answer so client can compare or review
                        questions.add(q);
                    }
                }
            }

            Map<String, Object> response = new HashMap<>(quizInfo);
            response.put("questions", questions);
            ctx.json(response);
        }
    }

    public static void submitQuiz(Context ctx) throws Exception {
        String projectId = ctx.pathParam("id");
        String userId = ctx.attribute("userId");
        String quizId = ctx.pathParam("quizId");

        Map<String, String> submissions = ctx.bodyAsClass(HashMap.class); // Map of {questionId: submittedAnswer}

        try (Connection conn = Database.connect()) {
            verifyOwnership(conn, projectId, userId);

            // Fetch actual answers
            List<Map<String, Object>> questions = new ArrayList<>();
            try (PreparedStatement ps = conn.prepareStatement("SELECT id, question, answer FROM quiz_questions WHERE quiz_id=?")) {
                ps.setString(1, quizId);
                try (ResultSet rs = ps.executeQuery()) {
                    while (rs.next()) {
                        Map<String, Object> map = new HashMap<>();
                        map.put("id", rs.getString("id"));
                        map.put("question", rs.getString("question"));
                        map.put("correctAnswer", rs.getString("answer"));
                        questions.add(map);
                    }
                }
            }

            if (questions.isEmpty()) {
                throw new NotFoundResponse("Quiz questions not found");
            }

            int score = 0;
            List<Map<String, Object>> review = new ArrayList<>();
            for (Map<String, Object> q : questions) {
                String qId = (String) q.get("id");
                String correct = (String) q.get("correctAnswer");
                String submitted = submissions.get(qId);

                boolean isCorrect = submitted != null && submitted.trim().equalsIgnoreCase(correct.trim());
                if (isCorrect) {
                    score++;
                }

                Map<String, Object> rItem = new HashMap<>(q);
                rItem.put("submittedAnswer", submitted);
                rItem.put("isCorrect", isCorrect);
                review.add(rItem);
            }

            double percent = (double) score / questions.size() * 100;
            int finalScorePercent = (int) Math.round(percent);

            // Retrieve concept titles in project to dynamically evaluate strong and weak topics
            List<String> conceptTitles = new ArrayList<>();
            try (PreparedStatement ps = conn.prepareStatement("SELECT title FROM concepts WHERE project_id=?")) {
                ps.setString(1, projectId);
                try (ResultSet rs = ps.executeQuery()) {
                    while (rs.next()) {
                        conceptTitles.add(rs.getString("title"));
                    }
                }
            }

            String strongTopic = null;
            String weakTopic = null;

            for (Map<String, Object> rItem : review) {
                String questionText = (String) rItem.get("question");
                boolean isCorrect = (boolean) rItem.get("isCorrect");
                
                String matchedConcept = null;
                for (String title : conceptTitles) {
                    if (questionText.toLowerCase().contains(title.toLowerCase())) {
                        matchedConcept = title;
                        break;
                    }
                }
                
                if (matchedConcept == null) {
                    matchedConcept = "General concepts";
                }
                
                if (isCorrect && strongTopic == null) {
                    strongTopic = matchedConcept;
                } else if (!isCorrect && weakTopic == null) {
                    weakTopic = matchedConcept;
                }
            }

            if (strongTopic == null) strongTopic = "Ingested concepts";
            if (weakTopic == null) weakTopic = "Review list";

            // Save submission to database
            try (PreparedStatement ps = conn.prepareStatement(
                "INSERT INTO quiz_submissions(id, project_id, quiz_id, score, total, strong_topic, weak_topic, created_at) VALUES(?,?,?,?,?,?,?,?)"
            )) {
                ps.setString(1, java.util.UUID.randomUUID().toString());
                ps.setString(2, projectId);
                ps.setString(3, quizId);
                ps.setDouble(4, score);
                ps.setDouble(5, questions.size());
                ps.setString(6, strongTopic);
                ps.setString(7, weakTopic);
                ps.setString(8, java.time.Instant.now().toString());
                ps.executeUpdate();
            }

            // Log quiz study activity
            com.mindscape.Database.logActivity(conn, projectId, "quiz", 0.3);

            ctx.json(Map.of(
                "quizId", quizId,
                "score", score,
                "total", questions.size(),
                "percentage", finalScorePercent,
                "review", review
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
