package com.mindscape.ingestion;

import com.google.gson.Gson;
import com.mindscape.Database;
import com.mindscape.ai.GeminiService;
import io.javalin.http.Context;
import io.javalin.http.BadRequestResponse;
import io.javalin.http.NotFoundResponse;
import io.javalin.http.UploadedFile;

import org.apache.pdfbox.Loader;
import org.apache.pdfbox.text.PDFTextStripper;
import org.apache.poi.xwpf.usermodel.XWPFDocument;
import org.apache.poi.xwpf.extractor.XWPFWordExtractor;

import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.time.Instant;
import java.util.*;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

public final class IngestionController {
    private static final Gson GSON = new Gson();
    private static final HttpClient HTTP_CLIENT = HttpClient.newBuilder()
        .followRedirects(HttpClient.Redirect.ALWAYS)
        .build();

    private IngestionController() {}

    public static void listDocuments(Context ctx) throws Exception {
        String projectId = ctx.pathParam("id");
        String userId = ctx.attribute("userId");

        try (Connection conn = Database.connect()) {
            // Verify ownership
            try (PreparedStatement ps = conn.prepareStatement("SELECT 1 FROM projects WHERE id=? AND user_id=? LIMIT 1")) {
                ps.setString(1, projectId);
                ps.setString(2, userId);
                try (ResultSet rs = ps.executeQuery()) {
                    if (!rs.next()) {
                        throw new NotFoundResponse("Project not found");
                    }
                }
            }

            try (PreparedStatement ps = conn.prepareStatement(
                "SELECT d.id, d.name, d.content_type, d.source_type, d.created_at, " +
                "di.summary, di.difficulty_score, di.estimated_reading_time, di.important_topics, di.revision_notes, di.interview_questions " +
                "FROM documents d " +
                "LEFT JOIN document_insights di ON d.id = di.document_id " +
                "WHERE d.project_id = ? " +
                "ORDER BY d.created_at DESC"
            )) {
                ps.setString(1, projectId);
                try (ResultSet rs = ps.executeQuery()) {
                    List<Map<String, Object>> docs = new ArrayList<>();
                    while (rs.next()) {
                        Map<String, Object> map = new LinkedHashMap<>();
                        map.put("id", rs.getString("id"));
                        map.put("name", rs.getString("name"));
                        map.put("content_type", rs.getString("content_type"));
                        map.put("source_type", rs.getString("source_type"));
                        map.put("created_at", rs.getString("created_at"));
                        map.put("summary", rs.getString("summary"));
                        map.put("difficulty_score", rs.getDouble("difficulty_score"));
                        map.put("estimated_reading_time", rs.getInt("estimated_reading_time"));
                        map.put("important_topics", Database.parseStringList(rs.getString("important_topics")));
                        map.put("revision_notes", rs.getString("revision_notes"));
                        map.put("interview_questions", Database.parseStringList(rs.getString("interview_questions")));
                        docs.add(map);
                    }
                    ctx.json(docs);
                }
            }
        }
    }

    public static void uploadFile(Context ctx) throws Exception {
        String projectId = ctx.pathParam("id");
        String userId = ctx.attribute("userId");

        UploadedFile file = ctx.uploadedFile("file");
        if (file == null) {
            throw new BadRequestResponse("No file uploaded");
        }

        // Verify project ownership
        try (Connection conn = Database.connect()) {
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

        byte[] bytes = file.content().readAllBytes();
        String name = file.filename();
        String contentType = file.contentType();
        String extension = name.contains(".") ? name.substring(name.lastIndexOf(".")).toLowerCase() : "";

        String textContent = "";
        GeminiService.AnalysisResult result = null;

        System.out.println("[Ingestion] Parsing file: " + name + " (" + contentType + ")");

        if (contentType.startsWith("image/") || extension.equals(".png") || extension.equals(".jpg") || extension.equals(".jpeg") || extension.equals(".webp")) {
            // Process Image directly with Gemini multimodal API
            result = GeminiService.analyzeImage(bytes, contentType, name);
            textContent = "[Image Ingested: " + name + "]";
        } else {
            // Parse text contents
            if (extension.equals(".txt") || extension.equals(".md")) {
                textContent = new String(bytes, java.nio.charset.StandardCharsets.UTF_8);
            } else if (extension.equals(".pdf")) {
                textContent = parsePdf(bytes);
            } else if (extension.equals(".docx")) {
                textContent = parseDocx(bytes);
            } else if (extension.equals(".zip")) {
                textContent = parseZip(bytes);
            } else {
                // Fallback to text reading
                textContent = new String(bytes, java.nio.charset.StandardCharsets.UTF_8);
            }

            if (textContent.isBlank()) {
                throw new BadRequestResponse("Extracted text is empty or file format is unsupported");
            }

            result = GeminiService.analyzeText(textContent, name);
        }

        // Insert into Database
        saveIngestedData(projectId, name, contentType, "file", name, textContent, result);

        // Add progress notification
        addNotification(userId, "Document Ingested", "Successfully processed '" + name + "' and updated Knowledge Galaxy.");

        ctx.status(201).json(Map.of("status", "success", "documentName", name));
    }

    public static void analyzeGithub(Context ctx) throws Exception {
        String projectId = ctx.pathParam("id");
        String userId = ctx.attribute("userId");

        Map<String, String> body = ctx.bodyAsClass(HashMap.class);
        String githubUrl = body.get("githubUrl");

        if (githubUrl == null || githubUrl.isBlank()) {
            throw new BadRequestResponse("GitHub URL is required");
        }

        // Parse owner and repository
        String cleanedUrl = githubUrl.replace("https://github.com/", "").replace(".git", "");
        String[] parts = cleanedUrl.split("/");
        if (parts.length < 2) {
            throw new BadRequestResponse("Invalid GitHub URL format. Use https://github.com/owner/repo");
        }
        String owner = parts[0];
        String repo = parts[1];

        // Verify project ownership
        try (Connection conn = Database.connect()) {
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

        // Fetch zipball from Github
        String zipUrl = "https://api.github.com/repos/" + owner + "/" + repo + "/zipball";
        System.out.println("[GitHub Ingestion] Downloading from " + zipUrl);

        HttpRequest request = HttpRequest.newBuilder()
            .uri(URI.create(zipUrl))
            .header("User-Agent", "MindScapeAI")
            .GET()
            .build();

        HttpResponse<byte[]> response = HTTP_CLIENT.send(request, HttpResponse.BodyHandlers.ofByteArray());
        if (response.statusCode() != 200) {
            throw new BadRequestResponse("Failed to fetch repository from GitHub. Ensure repository is public. Status: " + response.statusCode());
        }

        byte[] zipBytes = response.body();
        String textContent = parseZip(zipBytes);

        if (textContent.isBlank()) {
            throw new BadRequestResponse("GitHub repository is empty or contains no supported code files");
        }

        System.out.println("[GitHub Ingestion] Analyzing structure and contents of repo: " + owner + "/" + repo);
        GeminiService.AnalysisResult result = GeminiService.analyzeText(textContent, repo);

        saveIngestedData(projectId, repo, "application/github-repo", "github", githubUrl, textContent, result);

        addNotification(userId, "Repository Ingested", "Processed GitHub repository '" + owner + "/" + repo + "'. Added structural layout and concepts.");

        ctx.status(201).json(Map.of("status", "success", "repository", owner + "/" + repo));
    }

    private static String parsePdf(byte[] bytes) throws Exception {
        try (var doc = Loader.loadPDF(bytes)) {
            var stripper = new PDFTextStripper();
            return stripper.getText(doc);
        }
    }

    private static String parseDocx(byte[] bytes) throws Exception {
        try (var doc = new XWPFDocument(new ByteArrayInputStream(bytes))) {
            var extractor = new XWPFWordExtractor(doc);
            return extractor.getText();
        }
    }

    private static String parseZip(byte[] bytes) throws Exception {
        StringBuilder sb = new StringBuilder();
        Set<String> textExtensions = Set.of(
            ".java", ".py", ".js", ".jsx", ".ts", ".tsx", ".c", ".cpp", ".h", ".cs", ".go", ".rs", ".kt", 
            ".txt", ".md", ".json", ".yml", ".yaml", ".xml", ".html", ".css", ".sql"
        );
        Set<String> ignoredDirs = Set.of(
            "/node_modules/", "/.git/", "/target/", "/build/", "/dist/", "/bin/", "/obj/", "/.gradle/", "/.idea/", "/.vscode/"
        );
        Set<String> ignoredFiles = Set.of(
            "package-lock.json", "yarn.lock", "pnpm-lock.yaml", "composer.lock", "cargo.lock", "package.json.lock"
        );

        try (ZipInputStream zis = new ZipInputStream(new ByteArrayInputStream(bytes))) {
            ZipEntry entry;
            int totalLength = 0;
            while ((entry = zis.getNextEntry()) != null) {
                if (entry.isDirectory()) {
                    continue;
                }
                String name = entry.getName();
                String lowercaseName = name.toLowerCase();

                // Skip ignored directories
                boolean skipDir = false;
                for (String dir : ignoredDirs) {
                    if (lowercaseName.contains(dir.toLowerCase())) {
                        skipDir = true;
                        break;
                    }
                }
                if (skipDir) continue;

                // Extract filename
                String filename = name.contains("/") ? name.substring(name.lastIndexOf("/") + 1) : name;
                if (ignoredFiles.contains(filename.toLowerCase())) {
                    continue;
                }

                // Skip extremely large files
                long size = entry.getSize();
                if (size > 500000) { // skip files larger than 500KB
                    continue;
                }

                String ext = name.contains(".") ? name.substring(name.lastIndexOf(".")).toLowerCase() : "";
                if (textExtensions.contains(ext)) {
                    sb.append("--- File: ").append(name).append(" ---\n");
                    byte[] fileBytes = zis.readAllBytes();
                    String content = new String(fileBytes, java.nio.charset.StandardCharsets.UTF_8);
                    sb.append(content).append("\n\n");
                    totalLength += content.length();
                    // Limit text content to 60,000 characters to prevent overloading the prompt context
                    if (totalLength > 60000) {
                        sb.append("\n[Truncated due to total repository size limit]\n");
                        break;
                    }
                }
            }
        }
        return sb.toString();
    }

    private static void saveIngestedData(String projectId, String name, String contentType, String sourceType, String sourceRef, String rawText, GeminiService.AnalysisResult result) throws Exception {
        String documentId = UUID.randomUUID().toString();
        String now = Instant.now().toString();

        try (Connection conn = Database.connect()) {
            conn.setAutoCommit(false);
            try {
                // 1. Insert Document
                try (PreparedStatement ps = conn.prepareStatement(
                    "INSERT INTO documents (id, project_id, name, content_type, source_type, source_ref, raw_text, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
                )) {
                    ps.setString(1, documentId);
                    ps.setString(2, projectId);
                    ps.setString(3, name);
                    ps.setString(4, contentType);
                    ps.setString(5, sourceType);
                    ps.setString(6, sourceRef);
                    ps.setString(7, rawText);
                    ps.setString(8, now);
                    ps.executeUpdate();
                }

                // 2. Insert Insights
                try (PreparedStatement ps = conn.prepareStatement(
                    "INSERT INTO document_insights (document_id, summary, revision_notes, interview_questions, important_topics, difficulty_score, estimated_reading_time) VALUES (?, ?, ?, ?, ?, ?, ?)"
                )) {
                    ps.setString(1, documentId);
                    ps.setString(2, result.summary);
                    ps.setString(3, result.revision_notes);
                    ps.setString(4, GSON.toJson(result.interview_questions));
                    ps.setString(5, GSON.toJson(result.important_topics));
                    ps.setDouble(6, result.difficulty_score);
                    ps.setInt(7, result.estimated_reading_time);
                    ps.executeUpdate();
                }

                // 3. Insert Concepts
                if (result.concepts != null) {
                    for (GeminiService.Concept concept : result.concepts) {
                        // Check if concept already exists in project to avoid duplicates
                        String conceptId;
                        try (PreparedStatement check = conn.prepareStatement("SELECT id FROM concepts WHERE project_id=? AND title=? LIMIT 1")) {
                            check.setString(1, projectId);
                            check.setString(2, concept.title);
                            try (ResultSet rs = check.executeQuery()) {
                                if (rs.next()) {
                                    conceptId = rs.getString("id");
                                } else {
                                    conceptId = UUID.randomUUID().toString();
                                    try (PreparedStatement ins = conn.prepareStatement("INSERT INTO concepts (id, project_id, title, definition, importance) VALUES (?, ?, ?, ?, ?)")) {
                                        ins.setString(1, conceptId);
                                        ins.setString(2, projectId);
                                        ins.setString(3, concept.title);
                                        ins.setString(4, concept.definition);
                                        ins.setDouble(5, concept.importance);
                                        ins.executeUpdate();
                                    }
                                }
                            }
                        }
                    }
                }

                // 4. Insert Relationships
                if (result.relationships != null) {
                    for (GeminiService.Relationship rel : result.relationships) {
                        String sourceId = getConceptId(conn, projectId, rel.sourceTitle);
                        String targetId = getConceptId(conn, projectId, rel.targetTitle);
                        if (sourceId != null && targetId != null) {
                            try (PreparedStatement check = conn.prepareStatement(
                                "SELECT 1 FROM relationships WHERE project_id=? AND source_concept_id=? AND target_concept_id=? LIMIT 1"
                            )) {
                                check.setString(1, projectId);
                                check.setString(2, sourceId);
                                check.setString(3, targetId);
                                try (ResultSet rs = check.executeQuery()) {
                                    if (!rs.next()) {
                                        try (PreparedStatement ins = conn.prepareStatement(
                                            "INSERT INTO relationships (id, project_id, source_concept_id, target_concept_id, relationship_type, strength) VALUES (?, ?, ?, ?, ?, ?)"
                                        )) {
                                            ins.setString(1, UUID.randomUUID().toString());
                                            ins.setString(2, projectId);
                                            ins.setString(3, sourceId);
                                            ins.setString(4, targetId);
                                            ins.setString(5, rel.type);
                                            ins.setDouble(6, rel.strength);
                                            ins.executeUpdate();
                                        }
                                    }
                                }
                            }
                        }
                    }
                }

                // 5. Insert Timeline Events
                if (result.timeline_events != null) {
                    for (GeminiService.TimelineEvent te : result.timeline_events) {
                        try (PreparedStatement ps = conn.prepareStatement(
                            "INSERT INTO timeline_events (id, project_id, title, description, event_time, confidence) VALUES (?, ?, ?, ?, ?, ?)"
                        )) {
                            ps.setString(1, UUID.randomUUID().toString());
                            ps.setString(2, projectId);
                            ps.setString(3, te.title);
                            ps.setString(4, te.description);
                            ps.setString(5, te.timeStamp);
                            ps.setDouble(6, te.confidence);
                            ps.executeUpdate();
                        }
                    }
                }

                // 6. Insert Flashcards
                if (result.flashcards != null) {
                    for (GeminiService.Flashcard fc : result.flashcards) {
                        try (PreparedStatement ps = conn.prepareStatement(
                            "INSERT INTO flashcards (id, project_id, front_text, back_text, difficulty, bookmarked) VALUES (?, ?, ?, ?, ?, 0)"
                        )) {
                            ps.setString(1, UUID.randomUUID().toString());
                            ps.setString(2, projectId);
                            ps.setString(3, fc.front);
                            ps.setString(4, fc.back);
                            ps.setString(5, fc.difficulty);
                            ps.executeUpdate();
                        }
                    }
                }

                // 7. Insert Quiz & Questions
                if (result.quiz_questions != null && !result.quiz_questions.isEmpty()) {
                    String quizId = UUID.randomUUID().toString();
                    try (PreparedStatement ps = conn.prepareStatement(
                        "INSERT INTO quizzes (id, project_id, title, created_at) VALUES (?, ?, ?, ?)"
                    )) {
                        ps.setString(1, quizId);
                        ps.setString(2, projectId);
                        ps.setString(3, "Quiz for " + name);
                        ps.setString(4, now);
                        ps.executeUpdate();
                    }

                    for (GeminiService.QuizQuestion qq : result.quiz_questions) {
                        try (PreparedStatement ps = conn.prepareStatement(
                            "INSERT INTO quiz_questions (id, quiz_id, question, type, options_json, answer) VALUES (?, ?, ?, ?, ?, ?)"
                        )) {
                            ps.setString(1, UUID.randomUUID().toString());
                            ps.setString(2, quizId);
                            ps.setString(3, qq.question);
                            ps.setString(4, qq.type);
                            ps.setString(5, GSON.toJson(qq.options != null ? qq.options : List.of()));
                            ps.setString(6, qq.answer);
                            ps.executeUpdate();
                        }
                    }
                }

                // Log upload study activity
                com.mindscape.Database.logActivity(conn, projectId, "upload", 0.5);

                conn.commit();
            } catch (Exception e) {
                conn.rollback();
                throw e;
            } finally {
                conn.setAutoCommit(true);
            }
        }
    }

    private static String getConceptId(Connection conn, String projectId, String title) throws Exception {
        try (PreparedStatement ps = conn.prepareStatement("SELECT id FROM concepts WHERE project_id=? AND title=? LIMIT 1")) {
            ps.setString(1, projectId);
            ps.setString(2, title);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() ? rs.getString("id") : null;
            }
        }
    }

    private static void addNotification(String userId, String title, String message) throws Exception {
        try (Connection conn = Database.connect();
             PreparedStatement ps = conn.prepareStatement(
                 "INSERT INTO notifications (id, user_id, title, message, read, created_at) VALUES (?, ?, ?, ?, 0, ?)"
             )) {
            ps.setString(1, UUID.randomUUID().toString());
            ps.setString(2, userId);
            ps.setString(3, title);
            ps.setString(4, message);
            ps.setString(5, Instant.now().toString());
            ps.executeUpdate();
        }
    }
}
