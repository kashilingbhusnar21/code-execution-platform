package com.codeplatform.code_executor.executor;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class ExecutorRegistryTest {

    private final ExecutorRegistry registry = new ExecutorRegistry(List.of(
            stubExecutor("java"),
            stubExecutor("python"),
            stubExecutor("cpp")
    ));

    @Test
    void find_routesSupportedLanguagesIgnoringCaseAndWhitespace() {
        assertEquals("java", registry.find("JAVA").orElseThrow().getLanguage());
        assertEquals("python", registry.find("  Python ").orElseThrow().getLanguage());
        assertEquals("cpp", registry.find("Cpp").orElseThrow().getLanguage());
    }

    @Test
    void find_returnsEmptyForUnsupportedOrBlankLanguage() {
        assertTrue(registry.find("ruby").isEmpty());
        assertTrue(registry.find("   ").isEmpty());
        assertTrue(registry.find(null).isEmpty());
    }

    @Test
    void getRequired_throwsForUnsupportedLanguage() {
        IllegalArgumentException ex = assertThrows(
                IllegalArgumentException.class,
                () -> registry.getRequired("rust")
        );
        assertTrue(ex.getMessage().contains("rust"));
    }

    private static CodeExecutor stubExecutor(String language) {
        CodeExecutor executor = mock(CodeExecutor.class);
        when(executor.getLanguage()).thenReturn(language);
        return executor;
    }
}
