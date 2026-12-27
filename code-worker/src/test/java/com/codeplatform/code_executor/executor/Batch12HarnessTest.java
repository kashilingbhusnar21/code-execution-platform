package com.codeplatform.code_executor.executor;

import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class Batch12HarnessTest {

    private static final List<Map.Entry<String, DsaArchetype>> EXPECTED = List.of(
            Map.entry("Palindrome Number", DsaArchetype.INT_TO_BOOL),
            Map.entry("Remove Duplicates from Sorted Array", DsaArchetype.IN_PLACE_INT_ARRAY),
            Map.entry("Majority Element", DsaArchetype.INT_ARRAY_TO_INT),
            Map.entry("Roman to Integer", DsaArchetype.STRING_TO_INT),
            Map.entry("Missing Number", DsaArchetype.INT_ARRAY_TO_INT),
            Map.entry("Rotate Array", DsaArchetype.IN_PLACE_INT_ARRAY_INT),
            Map.entry("Reverse Words in a String", DsaArchetype.STRING_TO_STRING),
            Map.entry("Koko Eating Bananas", DsaArchetype.INT_ARRAY_INT_TO_INT),
            Map.entry("Find First and Last Position of Element in Sorted Array", DsaArchetype.INT_ARRAY_TARGET_TO_INT_ARRAY),
            Map.entry("Jump Game", DsaArchetype.INT_ARRAY_TO_BOOL),
            Map.entry("Longest Consecutive Sequence", DsaArchetype.INT_ARRAY_TO_INT),
            Map.entry("Sort Colors", DsaArchetype.IN_PLACE_INT_ARRAY),
            Map.entry("Largest Rectangle in Histogram", DsaArchetype.INT_ARRAY_TO_INT)
    );

    @Test
    void allBatch12ProblemsResolveAndGenerateHarnessesForAllLanguages() {
        for (Map.Entry<String, DsaArchetype> entry : EXPECTED) {
            String title = entry.getKey();
            DsaProblemDef def = DsaProblemRegistry.find(title, null);
            assertNotNull(def, "Missing registry entry for: " + title);
            assertEquals(entry.getValue(), def.getArchetype(), "Wrong archetype for: " + title);

            assertTrue(DsaHarnessGenerator.getJavaHarness(def).contains("sol." + def.getMethodName() + "("));
            assertTrue(DsaHarnessGenerator.getPythonHarness(def).contains("sol." + def.getMethodName() + "("));
            assertTrue(DsaHarnessGenerator.getCppHarness(def).contains("sol." + def.getMethodName() + "("));
        }
    }

    @Test
    void removeDuplicatesUsesReturnsLengthSlicing() {
        DsaProblemDef def = DsaProblemRegistry.find("Remove Duplicates from Sorted Array", null);
        assertNotNull(def);
        assertTrue(def.isReturnsLength());
        assertTrue(DsaHarnessGenerator.getJavaHarness(def).contains("Arrays.copyOf(nums, Math.max(0, k))"));
        assertTrue(DsaHarnessGenerator.getPythonHarness(def).contains("nums[:k]"));
        assertTrue(DsaHarnessGenerator.getCppHarness(def).contains("nums.resize(k)"));
    }

    @Test
    void rotateArrayAndRotateImageDoNotCollideByTitle() {
        DsaProblemDef rotateArray = DsaProblemRegistry.find("Rotate Array", null);
        DsaProblemDef rotateImage = DsaProblemRegistry.find("Rotate Image", null);
        assertNotNull(rotateArray);
        assertNotNull(rotateImage);
        assertEquals(DsaArchetype.IN_PLACE_INT_ARRAY_INT, rotateArray.getArchetype());
        assertEquals(DsaArchetype.IN_PLACE_INT_MATRIX, rotateImage.getArchetype());
    }
}
