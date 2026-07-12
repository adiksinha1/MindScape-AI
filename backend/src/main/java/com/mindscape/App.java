package com.mindscape;

import io.javalin.Javalin;
import io.javalin.http.Context;
import io.javalin.http.UnauthorizedResponse;

import com.mindscape.auth.AuthController;
import com.mindscape.project.ProjectController;
import com.mindscape.ingestion.IngestionController;
import com.mindscape.galaxy.GalaxyController;
import com.mindscape.chat.ChatController;
import com.mindscape.study.StudyController;

public class App {
    public static void main(String[] args) {
        try {
            // Initialize Database and Seed data
            Database.init();
            System.out.println("[Database] SQLite database initialized successfully.");

            // Create Javalin application
            Javalin app = Javalin.create(config -> {
                config.router.apiBuilder(() -> {
                    // API Info
                    io.javalin.apibuilder.ApiBuilder.get("/api/health", ctx -> ctx.json(java.util.Map.of("status", "healthy", "service", "MindScape AI")));
                });
            });

            // Manual CORS headers injection
            app.before(ctx -> {
                ctx.header("Access-Control-Allow-Origin", "*");
                ctx.header("Access-Control-Allow-Headers", "Authorization, Content-Type, Accept, Origin");
                ctx.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
                ctx.header("Access-Control-Max-Age", "3600");
            });

            app.after(ctx -> {
                ctx.header("Access-Control-Allow-Origin", "*");
                ctx.header("Access-Control-Allow-Headers", "Authorization, Content-Type, Accept, Origin");
                ctx.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
                ctx.header("Access-Control-Max-Age", "3600");
            });

            // Handle preflight OPTIONS requests globally
            app.options("/*", ctx -> {
                ctx.header("Access-Control-Allow-Origin", "*");
                ctx.header("Access-Control-Allow-Headers", "Authorization, Content-Type, Accept, Origin");
                ctx.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
                ctx.header("Access-Control-Max-Age", "3600");
                ctx.status(200).result("OK");
            });

            // Specific exception handler for HTTP Response exceptions (401, 400, etc.)
            app.exception(io.javalin.http.UnauthorizedResponse.class, (e, ctx) -> {
                ctx.header("Access-Control-Allow-Origin", "*");
                ctx.header("Access-Control-Allow-Headers", "Authorization, Content-Type, Accept, Origin");
                ctx.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
                ctx.header("Access-Control-Max-Age", "3600");
                ctx.status(e.getStatus()).result(e.getMessage());
            });

            app.exception(io.javalin.http.BadRequestResponse.class, (e, ctx) -> {
                ctx.header("Access-Control-Allow-Origin", "*");
                ctx.header("Access-Control-Allow-Headers", "Authorization, Content-Type, Accept, Origin");
                ctx.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
                ctx.header("Access-Control-Max-Age", "3600");
                ctx.status(e.getStatus()).result(e.getMessage());
            });

            app.exception(io.javalin.http.NotFoundResponse.class, (e, ctx) -> {
                ctx.header("Access-Control-Allow-Origin", "*");
                ctx.header("Access-Control-Allow-Headers", "Authorization, Content-Type, Accept, Origin");
                ctx.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
                ctx.header("Access-Control-Max-Age", "3600");
                ctx.status(e.getStatus()).result(e.getMessage());
            });

            app.exception(io.javalin.http.HttpResponseException.class, (e, ctx) -> {
                ctx.header("Access-Control-Allow-Origin", "*");
                ctx.header("Access-Control-Allow-Headers", "Authorization, Content-Type, Accept, Origin");
                ctx.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
                ctx.header("Access-Control-Max-Age", "3600");
                ctx.status(e.getStatus()).result(e.getMessage());
            });

            // Unhandled exception handler
            app.exception(Exception.class, (e, ctx) -> {
                System.err.println("[Error] Unhandled exception occurred: " + e.getMessage());
                e.printStackTrace();
                ctx.header("Access-Control-Allow-Origin", "*");
                ctx.header("Access-Control-Allow-Headers", "Authorization, Content-Type, Accept, Origin");
                ctx.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
                ctx.header("Access-Control-Max-Age", "3600");
                ctx.status(500).json(java.util.Map.of(
                    "error", "Internal Server Error",
                    "message", e.getMessage() != null ? e.getMessage() : "An unexpected error occurred"
                ));
            });

            // Route filter for JWT auth
            app.before("/api/v1/projects*", App::requireAuth);
            app.before("/api/v1/notifications*", App::requireAuth);
            app.before("/api/v1/auth/update-profile", App::requireAuth);
            app.before("/api/v1/settings*", App::requireAuth);

            // Auth Routes
            app.post("/api/v1/auth/signup", AuthController::signup);
            app.post("/api/v1/auth/login", AuthController::login);
            app.get("/api/v1/auth/me", AuthController::me);
            app.post("/api/v1/auth/forgot-password", AuthController::forgotPassword);
            app.post("/api/v1/auth/reset-password", AuthController::resetPassword);
            app.post("/api/v1/auth/update-profile", AuthController::updateProfile);

            // Project Routes
            app.get("/api/v1/projects", ProjectController::listProjects);
            app.post("/api/v1/projects", ProjectController::createProject);
            app.get("/api/v1/projects/{id}", ProjectController::getProject);
            app.delete("/api/v1/projects/{id}", ProjectController::deleteProject);

            // Ingestion Routes
            app.post("/api/v1/projects/{id}/upload", IngestionController::uploadFile);
            app.post("/api/v1/projects/{id}/github-analyze", IngestionController::analyzeGithub);
            app.get("/api/v1/projects/{id}/documents", IngestionController::listDocuments);

            // Galaxy (Graph, Timeline, Analytics, Bookmarks) Routes
            app.get("/api/v1/projects/{id}/graph", GalaxyController::getGraph);
            app.get("/api/v1/projects/{id}/timeline", GalaxyController::getTimeline);
            app.get("/api/v1/projects/{id}/analytics", GalaxyController::getAnalytics);
            app.get("/api/v1/notifications", GalaxyController::listNotifications);
            app.post("/api/v1/notifications/{id}/read", GalaxyController::markNotificationRead);
            app.post("/api/v1/projects/{id}/bookmarks", GalaxyController::addBookmark);
            app.get("/api/v1/projects/{id}/bookmarks", GalaxyController::listBookmarks);

            // Chat Routes
            app.get("/api/v1/projects/{id}/chat/threads", ChatController::listThreads);
            app.post("/api/v1/projects/{id}/chat/threads", ChatController::createThread);
            app.get("/api/v1/projects/{id}/chat/threads/{threadId}/messages", ChatController::listMessages);
            app.post("/api/v1/projects/{id}/chat/threads/{threadId}/messages", ChatController::sendMessage);

            // Study (Quiz, Flashcard) Routes
            app.get("/api/v1/projects/{id}/flashcards", StudyController::listFlashcards);
            app.post("/api/v1/projects/{id}/flashcards/{fcId}/bookmark", StudyController::bookmarkFlashcard);
            app.get("/api/v1/projects/{id}/quizzes", StudyController::listQuizzes);
            app.get("/api/v1/projects/{id}/quizzes/{quizId}", StudyController::getQuiz);
            app.post("/api/v1/projects/{id}/quizzes/{quizId}/submit", StudyController::submitQuiz);

            // System Settings Routes
            app.post("/api/v1/settings/api-key", ctx -> {
                String userId = ctx.attribute("userId");
                if (userId == null) {
                    throw new io.javalin.http.UnauthorizedResponse("Unauthorized");
                }
                java.util.Map<String, String> body = ctx.bodyAsClass(java.util.HashMap.class);
                String geminiApiKey = body.get("geminiApiKey");
                if (geminiApiKey == null || geminiApiKey.isBlank()) {
                    throw new io.javalin.http.BadRequestResponse("API Key is required");
                }
                Config.setRuntimeApiKey(geminiApiKey);
                com.mindscape.ai.GeminiService.resetCachedModel();
                ctx.json(java.util.Map.of("message", "Gemini API Key saved and activated successfully."));
            });

            // Start Server
            int port = Integer.parseInt(Config.env("PORT", "7000"));
            app.start(port);
            System.out.println("[App] MindScape AI Backend started on port " + port);

        } catch (Exception e) {
            System.err.println("[App] Startup failed!");
            e.printStackTrace();
            System.exit(1);
        }
    }

    private static void requireAuth(Context ctx) {
        // Bypass preflight OPTIONS requests
        if ("OPTIONS".equalsIgnoreCase(ctx.req().getMethod())) {
            return;
        }
        String authHeader = ctx.header("Authorization");
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            throw new UnauthorizedResponse("Missing or invalid authorization header");
        }
        String token = authHeader.substring(7);
        var decoded = JwtService.verify(token);
        if (decoded == null) {
            throw new UnauthorizedResponse("Unauthorized: Invalid session");
        }
        String userId = decoded.getSubject();
        // Verify user actually exists in the database to prevent stale local-storage token sessions
        try (java.sql.Connection conn = Database.connect();
             java.sql.PreparedStatement ps = conn.prepareStatement("SELECT 1 FROM users WHERE id=? LIMIT 1")) {
            ps.setString(1, userId);
            try (java.sql.ResultSet rs = ps.executeQuery()) {
                if (!rs.next()) {
                    throw new UnauthorizedResponse("Unauthorized: User not found");
                }
            }
        } catch (Exception e) {
            throw new UnauthorizedResponse("Unauthorized: Session validation failed");
        }
        ctx.attribute("userId", userId);
        ctx.attribute("userEmail", decoded.getClaim("email").asString());
    }
}
