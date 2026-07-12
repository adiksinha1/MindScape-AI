package com.mindscape;

import io.github.cdimascio.dotenv.Dotenv;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

public final class Config {
    private static Dotenv dotenv = Dotenv.configure().ignoreIfMissing().load();
    private static String runtimeApiKeyOverride = "";

    private Config() {}

    private static String cleanKey(String val) {
        if (val == null) return "";
        // Strip outer quotes and spaces commonly introduced by copy-paste
        String cleaned = val.trim();
        if (cleaned.startsWith("\"") && cleaned.endsWith("\"") && cleaned.length() > 1) {
            cleaned = cleaned.substring(1, cleaned.length() - 1).trim();
        }
        if (cleaned.startsWith("'") && cleaned.endsWith("'") && cleaned.length() > 1) {
            cleaned = cleaned.substring(1, cleaned.length() - 1).trim();
        }
        return cleaned;
    }

    public static String env(String key, String defaultValue) {
        if ("GEMINI_API_KEY".equals(key) && runtimeApiKeyOverride != null && !runtimeApiKeyOverride.isBlank()) {
            return cleanKey(runtimeApiKeyOverride);
        }
        String value = dotenv.get(key);
        if (value == null || value.isBlank()) {
            value = System.getenv(key);
        }
        return (value == null || value.isBlank()) ? defaultValue : cleanKey(value);
    }

    public static void setRuntimeApiKey(String key) {
        runtimeApiKeyOverride = cleanKey(key);
        try {
            Path envPath = Path.of(".env");
            String content = "PORT=7000\n" +
                             "DB_PATH=data/mindscape.db\n" +
                             "JWT_SECRET=neuroverse-secret-key-123\n" +
                             "GEMINI_API_KEY=" + runtimeApiKeyOverride + "\n";
            Files.writeString(envPath, content);
            dotenv = Dotenv.configure().ignoreIfMissing().load();
        } catch (IOException e) {
            System.err.println("[Config] Failed to save .env file: " + e.getMessage());
        }
    }
}
