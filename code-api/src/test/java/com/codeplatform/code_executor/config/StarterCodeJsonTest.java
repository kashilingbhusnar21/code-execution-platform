package com.codeplatform.code_executor.config;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.junit.jupiter.api.Assertions.*;

class StarterCodeJsonTest {

    @Test
    void everySeededStarterCodeIsValidJsonWithThreeLanguages() throws Exception {
        ObjectMapper mapper = new ObjectMapper();
        Path configDir = Paths.get("src/main/java/com/codeplatform/code_executor/config");
        Pattern pattern = Pattern.compile("\\.setStarterCode\\(\"(.*)\"\\);");
        int checked = 0;

        try (var stream = Files.list(configDir)) {
            for (Path file : stream.toList()) {
                if (!file.toString().endsWith(".java")) continue;
                int lineNo = 0;
                for (String line : Files.readAllLines(file)) {
                    lineNo++;
                    Matcher m = pattern.matcher(line);
                    if (!m.find()) continue;
                    String unescaped = unescapeJavaString(m.group(1));
                    JsonNode node = mapper.readTree(unescaped);
                    assertTrue(node.has("java") && node.has("python") && node.has("cpp"),
                            file.getFileName() + ":" + lineNo + " missing java/python/cpp starter code");
                    checked++;
                }
            }
        }
        assertTrue(checked >= 140, "Expected at least 140 starterCode entries, found " + checked);
    }

    private String unescapeJavaString(String raw) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < raw.length(); i++) {
            char c = raw.charAt(i);
            if (c == '\\' && i + 1 < raw.length()) {
                char next = raw.charAt(++i);
                switch (next) {
                    case '\\' -> sb.append('\\');
                    case '"' -> sb.append('"');
                    case 'n' -> sb.append('\n');
                    case 'r' -> sb.append('\r');
                    case 't' -> sb.append('\t');
                    default -> sb.append('\\').append(next);
                }
            } else {
                sb.append(c);
            }
        }
        return sb.toString();
    }
}
