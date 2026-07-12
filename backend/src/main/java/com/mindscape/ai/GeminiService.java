package com.mindscape.ai;

import com.google.gson.Gson;
import com.mindscape.Config;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.util.*;

public final class GeminiService {
    private static final HttpClient CLIENT = HttpClient.newHttpClient();
    private static final Gson GSON = new Gson();
    private static String cachedModelName = null;

    private static String getApiKey() {
        return Config.env("GEMINI_API_KEY", "");
    }

    public static void resetCachedModel() {
        cachedModelName = null;
    }

    private static class ModelsListResponse {
        public List<ModelInfo> models;
    }

    private static class ModelInfo {
        public String name;
    }

    private static String getSelectedModel() {
        if (cachedModelName != null) {
            return cachedModelName;
        }
        String apiKey = getApiKey();
        if (apiKey.isBlank()) {
            return "gemini-3.5-flash"; // fallback if key is not configured yet
        }

        try {
            HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create("https://generativelanguage.googleapis.com/v1beta/models?key=" + apiKey))
                .header("Accept", "application/json")
                .GET()
                .build();

            HttpResponse<String> response = CLIENT.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() == 200) {
                ModelsListResponse resp = GSON.fromJson(response.body(), ModelsListResponse.class);
                if (resp != null && resp.models != null) {
                    Set<String> available = new HashSet<>();
                    for (ModelInfo m : resp.models) {
                        available.add(m.name);
                    }

                    // Preference order for Flash models
                    String[] preferences = {
                        "models/gemini-3.5-flash",
                        "models/gemini-flash-latest",
                        "models/gemini-2.5-flash",
                        "models/gemini-2.0-flash",
                        "models/gemini-1.5-flash"
                    };

                    for (String pref : preferences) {
                        if (available.contains(pref)) {
                            cachedModelName = pref.substring(7); // strip "models/"
                            System.out.println("[GeminiService] Detected and selected model: " + cachedModelName);
                            return cachedModelName;
                        }
                    }
                }
            }
        } catch (Exception e) {
            System.err.println("[GeminiService] Failed to dynamically list models: " + e.getMessage());
        }

        // Default fallback if query fails or none of our preferences are matched
        cachedModelName = "gemini-3.5-flash"; 
        return cachedModelName;
    }

    private static String getGeminiUrl() {
        return "https://generativelanguage.googleapis.com/v1beta/models/" + getSelectedModel() + ":generateContent?key=" + getApiKey();
    }

    private GeminiService() {}

    // Data structures for Gson mapping
    public static class Concept {
        public String title;
        public String definition;
        public double importance; // 0.0 - 1.0
    }

    public static class Relationship {
        public String sourceTitle;
        public String targetTitle;
        public String type; // e.g. "relates", "explains", "prerequisite"
        public double strength; // 0.0 - 1.0
    }

    public static class TimelineEvent {
        public String title;
        public String description;
        public String timeStamp; // e.g. "Phase 1", "2026-07-12" or general text
        public double confidence;
    }

    public static class Flashcard {
        public String front;
        public String back;
        public String difficulty; // "easy", "medium", "hard"
    }

    public static class QuizQuestion {
        public String question;
        public String type; // "mcq", "true_false", "fill_blank", "code"
        public List<String> options; // null or empty for fill_blank/code
        public String answer; // correct option text or expected word
    }

    public static class AnalysisResult {
        public String summary;
        public double difficulty_score; // 1.0 to 10.0
        public int estimated_reading_time; // minutes
        public List<String> important_topics;
        public String revision_notes;
        public List<String> interview_questions;
        public List<Concept> concepts;
        public List<Relationship> relationships;
        public List<TimelineEvent> timeline_events;
        public List<Flashcard> flashcards;
        public List<QuizQuestion> quiz_questions;
    }

    public static class ChatResponse {
        public String answer;
        public List<Map<String, String>> citations; // keys: sourceName, passage
    }

    private static String executePost(String payload) throws Exception {
        String apiKey = getApiKey();
        if (apiKey.isBlank()) {
            throw new IllegalStateException("GEMINI_API_KEY is not set in environment or .env file. Please configure it in Settings.");
        }

        int maxRetries = 4;
        int backoffMs = 2000;
        HttpResponse<String> response = null;
        Exception lastException = null;

        for (int i = 0; i < maxRetries; i++) {
            try {
                HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(getGeminiUrl()))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(payload, StandardCharsets.UTF_8))
                    .build();

                response = CLIENT.send(request, HttpResponse.BodyHandlers.ofString());
                if (response.statusCode() == 200) {
                    return response.body();
                }

                // If status code is 503 (Unavailable) or 429 (Rate limit)
                if (response.statusCode() == 503 || response.statusCode() == 429) {
                    System.out.println("[GeminiService] Received status " + response.statusCode() + ", retrying in " + backoffMs + "ms... (Attempt " + (i + 1) + "/" + maxRetries + ")");
                    Thread.sleep(backoffMs);
                    backoffMs *= 2; // exponential backoff
                    continue;
                }

                // For other errors (like 404), throw immediately to avoid wasting time
                if (response.statusCode() == 404) {
                    throw new RuntimeException("Gemini API model path returned 404. Details: " + response.body());
                }
                throw new RuntimeException("Gemini API call failed with status: " + response.statusCode() + ". Details: " + response.body());

            } catch (Exception e) {
                lastException = e;
                if (i < maxRetries - 1) {
                    System.out.println("[GeminiService] Exception during API call, retrying: " + e.getMessage());
                    Thread.sleep(backoffMs);
                    backoffMs *= 2;
                }
            }
        }

        if (response != null) {
            throw new RuntimeException("Gemini API call failed after " + maxRetries + " retries with status: " + response.statusCode() + ". Details: " + response.body());
        }
        throw new RuntimeException("Gemini API call failed after " + maxRetries + " retries due to: " + lastException.getMessage(), lastException);
    }

    public static AnalysisResult analyzeText(String textContent, String fileName) throws Exception {
        String prompt = "You are an advanced AI Knowledge Analyzer. Please analyze the uploaded document content '" + fileName + "' and extract structured insights.\n" +
            "Document content:\n" + textContent + "\n\n" +
            "Generate your output as a single JSON object strictly matching the following schema. Make sure everything represents real details extracted from the document. Do not hallucinate or use placeholder text.\n" +
            "JSON Format details:\n" +
            "{\n" +
            "  \"summary\": \"A short 2-3 sentence overview of the content\",\n" +
            "  \"difficulty_score\": 5.5, \n" +
            "  \"estimated_reading_time\": 4,\n" +
            "  \"important_topics\": [\"topic1\", \"topic2\"],\n" +
            "  \"revision_notes\": \"Detailed bullet-point revision markdown summary\",\n" +
            "  \"interview_questions\": [\"Question 1?\", \"Question 2?\"],\n" +
            "  \"concepts\": [ {\"title\": \"Concept Name\", \"definition\": \"Clear definition\", \"importance\": 0.9} ],\n" +
            "  \"relationships\": [ {\"sourceTitle\": \"Concept Name A\", \"targetTitle\": \"Concept Name B\", \"type\": \"relationship description\", \"strength\": 0.85} ],\n" +
            "  \"timeline_events\": [ {\"title\": \"Event or Milestone Title\", \"description\": \"Event details\", \"timeStamp\": \"Date, phase, or time details\", \"confidence\": 0.9} ],\n" +
            "  \"flashcards\": [ {\"front\": \"Question or prompt\", \"back\": \"Answer\", \"difficulty\": \"medium\"} ],\n" +
            "  \"quiz_questions\": [ {\"question\": \"Question text?\", \"type\": \"mcq\", \"options\": [\"Option A\", \"Option B\", \"Option C\", \"Option D\"], \"answer\": \"Option A\"} ]\n" +
            "}";

        Map<String, Object> body = Map.of(
            "contents", List.of(Map.of("parts", List.of(Map.of("text", prompt)))),
            "generationConfig", Map.of("responseMimeType", "application/json")
        );

        String jsonResponse = executePost(GSON.toJson(body));
        return extractResultFromJson(jsonResponse);
    }

    public static AnalysisResult analyzeImage(byte[] imageBytes, String mimeType, String fileName) throws Exception {
        String base64Image = Base64.getEncoder().encodeToString(imageBytes);
        String prompt = "You are an advanced AI Knowledge Analyzer. Study the attached image file '" + fileName + "' and extract structured insights.\n" +
            "Extract all text, concepts, timelines, and relationships depicted in this image and format your output as a single JSON object strictly matching this schema:\n" +
            "{\n" +
            "  \"summary\": \"A short 2-3 sentence overview of the image contents\",\n" +
            "  \"difficulty_score\": 5.5, \n" +
            "  \"estimated_reading_time\": 4,\n" +
            "  \"important_topics\": [\"topic1\", \"topic2\"],\n" +
            "  \"revision_notes\": \"Detailed bullet-point revision markdown summary of the image text and contents\",\n" +
            "  \"interview_questions\": [\"Question 1?\", \"Question 2?\"],\n" +
            "  \"concepts\": [ {\"title\": \"Concept Name\", \"definition\": \"Clear definition\", \"importance\": 0.9} ],\n" +
            "  \"relationships\": [ {\"sourceTitle\": \"Concept Name A\", \"targetTitle\": \"Concept Name B\", \"type\": \"relationship description\", \"strength\": 0.85} ],\n" +
            "  \"timeline_events\": [ {\"title\": \"Event or Milestone Title\", \"description\": \"Event details\", \"timeStamp\": \"Date, phase, or time details\", \"confidence\": 0.9} ],\n" +
            "  \"flashcards\": [ {\"front\": \"Question or prompt\", \"back\": \"Answer\", \"difficulty\": \"medium\"} ],\n" +
            "  \"quiz_questions\": [ {\"question\": \"Question text?\", \"type\": \"mcq\", \"options\": [\"Option A\", \"Option B\", \"Option C\", \"Option D\"], \"answer\": \"Option A\"} ]\n" +
            "}";

        Map<String, Object> body = Map.of(
            "contents", List.of(Map.of(
                "parts", List.of(
                    Map.of("text", prompt),
                    Map.of("inlineData", Map.of("mimeType", mimeType, "data", base64Image))
                )
            )),
            "generationConfig", Map.of("responseMimeType", "application/json")
        );

        String jsonResponse = executePost(GSON.toJson(body));
        return extractResultFromJson(jsonResponse);
    }

    public static ChatResponse chat(String systemContext, List<Map<String, String>> chatHistory, String newMessage) throws Exception {
        String prompt = "You are MindScape AI, a helpful knowledge exploring assistant.\n" +
            "You have access to the following project documents context:\n" +
            "===\n" + systemContext + "\n===\n\n" +
            "Answer the user's question accurately using ONLY the information provided in the context above. Keep answers detailed but concise, and provide list of source citations in the response JSON. If the context does not contain the answer, explain that you don't have that information. Do not hallucinate.\n\n" +
            "The output MUST be a JSON object with this format:\n" +
            "{\n" +
            "  \"answer\": \"Your detailed answer formatted in Markdown style\",\n" +
            "  \"citations\": [ {\"sourceName\": \"Name of the source document/file\", \"passage\": \"The actual short quote or snippet used for citation reference\"} ]\n" +
            "}";

        List<Map<String, Object>> contents = new ArrayList<>();
        // Append context first
        contents.add(Map.of("role", "user", "parts", List.of(Map.of("text", prompt))));
        
        // Append actual conversation history
        for (Map<String, String> msg : chatHistory) {
            String role = msg.get("role").equals("user") ? "user" : "model";
            contents.add(Map.of("role", role, "parts", List.of(Map.of("text", msg.get("content")))));
        }

        // Append the new query
        contents.add(Map.of("role", "user", "parts", List.of(Map.of("text", newMessage))));

        Map<String, Object> body = Map.of(
            "contents", contents,
            "generationConfig", Map.of("responseMimeType", "application/json")
        );

        String response = executePost(GSON.toJson(body));
        String text = parseTextFromGeminiResponse(response);
        return GSON.fromJson(cleanJsonText(text), ChatResponse.class);
    }

    private static String cleanJsonText(String text) {
        if (text == null) {
            return "";
        }
        text = text.trim();
        if (text.startsWith("```")) {
            int firstNewline = text.indexOf('\n');
            if (firstNewline != -1) {
                text = text.substring(firstNewline + 1);
            }
            if (text.endsWith("```")) {
                text = text.substring(0, text.length() - 3);
            }
            text = text.trim();
        }
        return text;
    }

    private static AnalysisResult extractResultFromJson(String geminiResponse) {
        String text = parseTextFromGeminiResponse(geminiResponse);
        String cleaned = cleanJsonText(text);
        try {
            return GSON.fromJson(cleaned, AnalysisResult.class);
        } catch (Exception e) {
            System.err.println("=== ERROR PARSING GEMINI JSON ===");
            System.err.println(cleaned);
            System.err.println("=================================");
            throw e;
        }
    }

    @SuppressWarnings("unchecked")
    private static String parseTextFromGeminiResponse(String responseJson) {
        Map<String, Object> map = GSON.fromJson(responseJson, HashMap.class);
        List<Object> candidates = (List<Object>) map.get("candidates");
        if (candidates == null || candidates.isEmpty()) {
            throw new RuntimeException("No response candidate returned by Gemini API");
        }
        Map<String, Object> candidate = (Map<String, Object>) candidates.getFirst();
        Map<String, Object> content = (Map<String, Object>) candidate.get("content");
        List<Object> parts = (List<Object>) content.get("parts");
        if (parts == null || parts.isEmpty()) {
            throw new RuntimeException("No response parts returned by Gemini API");
        }
        Map<String, Object> part = (Map<String, Object>) parts.getFirst();
        return (String) part.get("text");
    }
}
