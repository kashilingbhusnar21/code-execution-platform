package com.codeplatform.code_executor.executor;

import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class Batch11HarnessTest {

    private static final List<Map.Entry<String, DsaArchetype>> EXPECTED_PROBLEMS = List.of(
            Map.entry("Merge Intervals", DsaArchetype.INT_MATRIX_TO_INT_MATRIX),
            Map.entry("3Sum", DsaArchetype.INT_ARRAY_TO_SORTED_LIST_LIST),
            Map.entry("Longest Palindromic Substring", DsaArchetype.STRING_TO_STRING),
            Map.entry("Subarray Sum Equals K", DsaArchetype.INT_ARRAY_INT_TO_INT),
            Map.entry("Group Anagrams", DsaArchetype.STRING_ARRAY_TO_LIST_LIST_STRING),
            Map.entry("Rotate Image", DsaArchetype.IN_PLACE_INT_MATRIX),
            Map.entry("Spiral Matrix", DsaArchetype.INT_MATRIX_TO_INT_LIST),
            Map.entry("Add Two Numbers", DsaArchetype.TWO_LINKED_LISTS_TO_LINKED_LIST),
            Map.entry("Next Permutation", DsaArchetype.IN_PLACE_INT_ARRAY),
            Map.entry("Merge Sorted Array", DsaArchetype.TWO_INT_ARRAYS_TWO_INTS_IN_PLACE)
    );

    @Test
    void allBatch11ProblemsResolveAndGenerateHarnessesForAllLanguages() {
        for (Map.Entry<String, DsaArchetype> entry : EXPECTED_PROBLEMS) {
            String title = entry.getKey();
            DsaProblemDef def = DsaProblemRegistry.find(title, null);
            assertNotNull(def, "Missing registry entry for: " + title);
            assertEquals(entry.getValue(), def.getArchetype(), "Wrong archetype for: " + title);

            String javaHarness = DsaHarnessGenerator.getJavaHarness(def);
            String pythonHarness = DsaHarnessGenerator.getPythonHarness(def);
            String cppHarness = DsaHarnessGenerator.getCppHarness(def);

            assertTrue(javaHarness.contains("sol." + def.getMethodName() + "("), "Java harness missing call for " + title);
            assertTrue(pythonHarness.contains("sol." + def.getMethodName() + "("), "Python harness missing call for " + title);
            assertTrue(cppHarness.contains("sol." + def.getMethodName() + "("), "C++ harness missing call for " + title);
        }
    }

    @Test
    void groupAnagramsHarnessUsesQuotedCanonicalFormatting() {
        DsaProblemDef def = DsaProblemRegistry.find("Group Anagrams", null);
        assertNotNull(def);
        assertTrue(DsaHarnessGenerator.getJavaHarness(def).contains("formatSortedQuotedStringMatrix(res)"));
        assertTrue(DsaHarnessGenerator.getCppHarness(def).contains("formatQuotedStringMatrix(res)"));
        assertTrue(DsaHarnessGenerator.getPythonHarness(def).contains("sorted([sorted(r) for r in res])"));
    }

    @Test
    void mergeIntervalsAndMergeSortedArrayDoNotCollideByTitle() {
        DsaProblemDef intervals = DsaProblemRegistry.find("Merge Intervals", null);
        DsaProblemDef sortedArray = DsaProblemRegistry.find("Merge Sorted Array", null);
        assertNotNull(intervals);
        assertNotNull(sortedArray);
        assertEquals(DsaArchetype.INT_MATRIX_TO_INT_MATRIX, intervals.getArchetype());
        assertEquals(DsaArchetype.TWO_INT_ARRAYS_TWO_INTS_IN_PLACE, sortedArray.getArchetype());
    }

    @Test
    void outputNormalizerMatchesBatch11Outputs() {
        assertTrue(OutputNormalizer.matches("bab", "bab|aba"));
        assertTrue(OutputNormalizer.matches("aba", "bab|aba"));
        assertTrue(OutputNormalizer.matches("[[1, 6], [8, 10], [15, 18]]", "[[1,6],[8,10],[15,18]]"));
        assertTrue(OutputNormalizer.matches("[[\"ate\", \"eat\", \"tea\"], [\"bat\"], [\"nat\", \"tan\"]]", "[[\"ate\",\"eat\",\"tea\"],[\"bat\"],[\"nat\",\"tan\"]]"));
        assertTrue(OutputNormalizer.matches("[[-1, -1, 2], [-1, 0, 1]]", "[[-1,-1,2],[-1,0,1]]"));
        assertTrue(OutputNormalizer.matches("[1, 2, 2, 3, 5, 6]", "[1,2,2,3,5,6]"));
    }
}
