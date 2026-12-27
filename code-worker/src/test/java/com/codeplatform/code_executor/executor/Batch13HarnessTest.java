package com.codeplatform.code_executor.executor;

import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class Batch13HarnessTest {

    private static final List<Map.Entry<String, DsaArchetype>> EXPECTED = List.of(
            Map.entry("Number of Provinces", DsaArchetype.INT_MATRIX_TO_INT),
            Map.entry("Redundant Connection", DsaArchetype.INT_MATRIX_TO_INT_ARRAY_ONLY),
            Map.entry("Satisfiability of Equality Equations", DsaArchetype.STRING_ARRAY_TO_BOOL),
            Map.entry("Find Pivot Index", DsaArchetype.INT_ARRAY_TO_INT),
            Map.entry("Contiguous Array", DsaArchetype.INT_ARRAY_TO_INT),
            Map.entry("Capacity To Ship Packages Within D Days", DsaArchetype.INT_ARRAY_INT_TO_INT),
            Map.entry("Find the Smallest Divisor Given a Threshold", DsaArchetype.INT_ARRAY_INT_TO_INT),
            Map.entry("Evaluate Reverse Polish Notation", DsaArchetype.STRING_ARRAY_TO_INT),
            Map.entry("Decode String", DsaArchetype.STRING_TO_STRING),
            Map.entry("Next Greater Element I", DsaArchetype.TWO_INT_ARRAYS_TO_INT_ARRAY),
            Map.entry("Daily Temperatures", DsaArchetype.INT_ARRAY_TO_INT_ARRAY),
            Map.entry("Insert Interval", DsaArchetype.MATRIX_INT_ARRAY_TO_MATRIX),
            Map.entry("Non-overlapping Intervals", DsaArchetype.INT_MATRIX_TO_INT),
            Map.entry("Binary Tree Right Side View", DsaArchetype.TREE_TO_INT_ARRAY),
            Map.entry("Minimum Depth of Binary Tree", DsaArchetype.TREE_TO_INT),
            Map.entry("Jump Game II", DsaArchetype.INT_ARRAY_TO_INT),
            Map.entry("Gas Station", DsaArchetype.TWO_INT_ARRAYS_TO_INT),
            Map.entry("Find the Duplicate Number", DsaArchetype.INT_ARRAY_TO_INT),
            Map.entry("Palindrome Linked List", DsaArchetype.LINKED_LIST_TO_BOOL),
            Map.entry("Partition Equal Subset Sum", DsaArchetype.INT_ARRAY_TO_BOOL)
    );

    @Test
    void allBatch13ProblemsResolveAndGenerateHarnessesForAllLanguages() {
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
    void insertIntervalSplitsBeforeNewIntervalForEmptyInputSafety() {
        DsaProblemDef def = DsaProblemRegistry.find("Insert Interval", null);
        assertNotNull(def);
        assertTrue(DsaHarnessGenerator.getJavaHarness(def).contains("input.indexOf(\"newInterval\")"));
        assertTrue(DsaHarnessGenerator.getPythonHarness(def).contains("raw_input.find('newInterval')"));
        assertTrue(DsaHarnessGenerator.getCppHarness(def).contains("input.find(\"newInterval\")"));
    }

    @Test
    void palindromeLinkedListDoesNotCollideWithValidPalindromeOrNumber() {
        assertEquals(DsaArchetype.LINKED_LIST_TO_BOOL, DsaProblemRegistry.find("Palindrome Linked List", null).getArchetype());
        assertEquals(DsaArchetype.STRING_TO_BOOL, DsaProblemRegistry.find("Valid Palindrome", null).getArchetype());
        assertEquals(DsaArchetype.INT_TO_BOOL, DsaProblemRegistry.find("Palindrome Number", null).getArchetype());
    }
}
