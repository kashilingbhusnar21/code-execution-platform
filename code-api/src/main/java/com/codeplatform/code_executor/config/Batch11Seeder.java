package com.codeplatform.code_executor.config;

import com.codeplatform.code_executor.dto.ProblemCreateRequest;
import com.codeplatform.code_executor.dto.TestCaseCreateRequest;
import com.codeplatform.code_executor.entity.Problem;
import com.codeplatform.code_executor.entity.Problem.Difficulty;
import com.codeplatform.code_executor.entity.TestCase;
import com.codeplatform.code_executor.repository.ProblemRepository;
import com.codeplatform.code_executor.repository.TestCaseRepository;
import com.codeplatform.code_executor.service.ProblemService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.util.*;

@Component
public class Batch11Seeder {

    private static final Logger logger = LoggerFactory.getLogger(Batch11Seeder.class);

    public void seedAll(ProblemService problemService, ProblemRepository problemRepository, TestCaseRepository testCaseRepository) {
        seedBatch11(problemService, problemRepository, testCaseRepository);
    }

    // =========================================================================
    // BATCH 11: Tier 1 High-Frequency Interview Classics (Problems 101 - 110)
    // =========================================================================
    private void seedBatch11(ProblemService problemService, ProblemRepository problemRepository, TestCaseRepository testCaseRepository) {
        // Problem 101: Merge Intervals — Medium
        seed(problemService, problemRepository, testCaseRepository, "Merge Intervals", () -> {
            ProblemCreateRequest p = new ProblemCreateRequest();
            p.setTitle("Merge Intervals");
            p.setDescription("Given an array of intervals where each interval is represented as [start, end], merge all overlapping intervals and return an array of the non-overlapping intervals that cover all the intervals in the input.");
            p.setDifficulty(Difficulty.MEDIUM);
            p.setTimeLimit(1000);
            p.setMemoryLimit(256);
            p.setConstraints("- 1 <= intervals.length <= 10^4\n- intervals[i].length == 2\n- 0 <= start <= end <= 10^4");
            p.setStarterCode("{\"java\": \"class Solution {\\n    public int[][] merge(int[][] intervals) {\\n        // Your code here\\n    }\\n}\", \"python\": \"class Solution:\\n    def merge(self, intervals: List[List[int]]) -> List[List[int]]:\\n        # Your code here\\n        pass\", \"cpp\": \"class Solution {\\npublic:\\n    vector<vector<int>> merge(vector<vector<int>>& intervals) {\\n        // Your code here\\n    }\\n};\"}");
            p.setTopics(new HashSet<>(Arrays.asList("Arrays", "Sorting", "Intervals")));
            p.setTestCases(Arrays.asList(
                new TestCaseCreateRequest("intervals = [[1,3],[2,6],[8,10],[15,18]]", "[[1,6],[8,10],[15,18]]", true, false, "Intervals [1,3] and [2,6] overlap, so merge them into [1,6]."),
                new TestCaseCreateRequest("intervals = [[1,4],[4,5]]", "[[1,5]]", true, false, "Intervals touching at endpoint 4 are considered overlapping."),
                new TestCaseCreateRequest("intervals = [[1,4],[2,3]]", "[[1,4]]", false, true, "One interval is completely contained inside the other."),
                new TestCaseCreateRequest("intervals = [[4,7],[1,4]]", "[[1,7]]", false, true, "Input intervals may be unsorted."),
                new TestCaseCreateRequest("intervals = [[5,5]]", "[[5,5]]", false, true, null)
            ));
            return p;
        });

        // Problem 102: 3Sum — Medium
        seed(problemService, problemRepository, testCaseRepository, "3Sum", () -> {
            ProblemCreateRequest p = new ProblemCreateRequest();
            p.setTitle("3Sum");
            p.setDescription("Given an integer array nums, return all unique triplets [nums[i], nums[j], nums[k]] such that i != j, i != k, j != k, and nums[i] + nums[j] + nums[k] == 0.\n\nThe solution set must not contain duplicate triplets.");
            p.setDifficulty(Difficulty.MEDIUM);
            p.setTimeLimit(2000);
            p.setMemoryLimit(256);
            p.setConstraints("- 3 <= nums.length <= 3000\n- -10^5 <= nums[i] <= 10^5");
            p.setStarterCode("{\"java\": \"class Solution {\\n    public List<List<Integer>> threeSum(int[] nums) {\\n        // Your code here\\n    }\\n}\", \"python\": \"class Solution:\\n    def threeSum(self, nums: List[int]) -> List[List[int]]:\\n        # Your code here\\n        pass\", \"cpp\": \"class Solution {\\npublic:\\n    vector<vector<int>> threeSum(vector<int>& nums) {\\n        // Your code here\\n    }\\n};\"}");
            p.setTopics(new HashSet<>(Arrays.asList("Arrays", "Two Pointers", "Sorting")));
            p.setTestCases(Arrays.asList(
                new TestCaseCreateRequest("nums = [-1,0,1,2,-1,-4]", "[[-1,-1,2],[-1,0,1]]", true, false, "The distinct triplets summing to 0 are [-1,-1,2] and [-1,0,1]."),
                new TestCaseCreateRequest("nums = [0,1,1]", "[]", true, false, "No triplet sums to 0."),
                new TestCaseCreateRequest("nums = [0,0,0]", "[[0,0,0]]", true, false, null),
                new TestCaseCreateRequest("nums = [-2,0,1,1,2]", "[[-2,0,2],[-2,1,1]]", false, true, null),
                new TestCaseCreateRequest("nums = [-4,-2,-2,-2,0,1,2,2,2,3,3,4,4,6,6]", "[[-4,-2,6],[-4,0,4],[-4,1,3],[-4,2,2],[-2,-2,4],[-2,0,2]]", false, true, null)
            ));
            return p;
        });

        // Problem 103: Longest Palindromic Substring — Medium
        seed(problemService, problemRepository, testCaseRepository, "Longest Palindromic Substring", () -> {
            ProblemCreateRequest p = new ProblemCreateRequest();
            p.setTitle("Longest Palindromic Substring");
            p.setDescription("Given a string s, return the longest substring of s that reads the same forward and backward.\n\nIf multiple longest palindromic substrings exist, return any one of them.");
            p.setDifficulty(Difficulty.MEDIUM);
            p.setTimeLimit(1000);
            p.setMemoryLimit(256);
            p.setConstraints("- 1 <= s.length <= 1000\n- s consists only of digits and English letters.");
            p.setStarterCode("{\"java\": \"class Solution {\\n    public String longestPalindrome(String s) {\\n        // Your code here\\n    }\\n}\", \"python\": \"class Solution:\\n    def longestPalindrome(self, s: str) -> str:\\n        # Your code here\\n        pass\", \"cpp\": \"class Solution {\\npublic:\\n    string longestPalindrome(string s) {\\n        // Your code here\\n    }\\n};\"}");
            p.setTopics(new HashSet<>(Arrays.asList("Strings", "Two Pointers", "Dynamic Programming")));
            p.setTestCases(Arrays.asList(
                new TestCaseCreateRequest("s = \"babad\"", "bab|aba", true, false, "Both \"bab\" and \"aba\" are valid longest palindromic substrings."),
                new TestCaseCreateRequest("s = \"cbbd\"", "bb", true, false, null),
                new TestCaseCreateRequest("s = \"a\"", "a", false, true, null),
                new TestCaseCreateRequest("s = \"racecar\"", "racecar", false, true, null),
                new TestCaseCreateRequest("s = \"ac\"", "a|c", false, true, null)
            ));
            return p;
        });

        // Problem 104: Subarray Sum Equals K — Medium
        seed(problemService, problemRepository, testCaseRepository, "Subarray Sum Equals K", () -> {
            ProblemCreateRequest p = new ProblemCreateRequest();
            p.setTitle("Subarray Sum Equals K");
            p.setDescription("Given an integer array nums and an integer k, return the total number of contiguous non-empty subarrays whose elements sum to k.");
            p.setDifficulty(Difficulty.MEDIUM);
            p.setTimeLimit(1000);
            p.setMemoryLimit(256);
            p.setConstraints("- 1 <= nums.length <= 2 * 10^4\n- -1000 <= nums[i] <= 1000\n- -10^7 <= k <= 10^7");
            p.setStarterCode("{\"java\": \"class Solution {\\n    public int subarraySum(int[] nums, int k) {\\n        // Your code here\\n    }\\n}\", \"python\": \"class Solution:\\n    def subarraySum(self, nums: List[int], k: int) -> int:\\n        # Your code here\\n        pass\", \"cpp\": \"class Solution {\\npublic:\\n    int subarraySum(vector<int>& nums, int k) {\\n        // Your code here\\n    }\\n};\"}");
            p.setTopics(new HashSet<>(Arrays.asList("Arrays", "Hash Table", "Prefix Sum")));
            p.setTestCases(Arrays.asList(
                new TestCaseCreateRequest("nums = [1,1,1]\nk = 2", "2", true, false, "Subarrays [1,1] starting at index 0 and index 1 both sum to 2."),
                new TestCaseCreateRequest("nums = [1,2,3]\nk = 3", "2", true, false, "Subarrays [1,2] and [3] both sum to 3."),
                new TestCaseCreateRequest("nums = [1,-1,0]\nk = 0", "3", false, true, "Subarrays [1,-1], [0], and [1,-1,0] sum to 0."),
                new TestCaseCreateRequest("nums = [-1,-1,1]\nk = 0", "1", false, true, null),
                new TestCaseCreateRequest("nums = [3,4,7,2,-3,1,4,2]\nk = 7", "4", false, true, null)
            ));
            return p;
        });

        // Problem 105: Group Anagrams — Medium
        seed(problemService, problemRepository, testCaseRepository, "Group Anagrams", () -> {
            ProblemCreateRequest p = new ProblemCreateRequest();
            p.setTitle("Group Anagrams");
            p.setDescription("Given an array of strings strs, group the anagrams together. You may return the groups and the strings within each group in any order.\n\nTwo strings are anagrams if one can be formed by rearranging the letters of the other using every character exactly once.");
            p.setDifficulty(Difficulty.MEDIUM);
            p.setTimeLimit(1000);
            p.setMemoryLimit(256);
            p.setConstraints("- 1 <= strs.length <= 10^4\n- 0 <= strs[i].length <= 100\n- strs[i] consists of lowercase English letters.");
            p.setStarterCode("{\"java\": \"class Solution {\\n    public List<List<String>> groupAnagrams(String[] strs) {\\n        // Your code here\\n    }\\n}\", \"python\": \"class Solution:\\n    def groupAnagrams(self, strs: List[str]) -> List[List[str]]:\\n        # Your code here\\n        pass\", \"cpp\": \"class Solution {\\npublic:\\n    vector<vector<string>> groupAnagrams(vector<string>& strs) {\\n        // Your code here\\n    }\\n};\"}");
            p.setTopics(new HashSet<>(Arrays.asList("Arrays", "Hash Table", "Strings", "Sorting")));
            p.setTestCases(Arrays.asList(
                new TestCaseCreateRequest("strs = [\"eat\",\"tea\",\"tan\",\"ate\",\"nat\",\"bat\"]", "[[\"ate\",\"eat\",\"tea\"],[\"bat\"],[\"nat\",\"tan\"]]", true, false, "Strings with the same sorted characters belong to the same group."),
                new TestCaseCreateRequest("strs = [\"\"]", "[[\"\"]]", true, false, null),
                new TestCaseCreateRequest("strs = [\"a\"]", "[[\"a\"]]", true, false, null),
                new TestCaseCreateRequest("strs = [\"abc\",\"bca\",\"cab\",\"xyz\",\"zyx\",\"foo\"]", "[[\"abc\",\"bca\",\"cab\"],[\"foo\"],[\"xyz\",\"zyx\"]]", false, true, null)
            ));
            return p;
        });

        // Problem 106: Rotate Image — Medium
        seed(problemService, problemRepository, testCaseRepository, "Rotate Image", () -> {
            ProblemCreateRequest p = new ProblemCreateRequest();
            p.setTitle("Rotate Image");
            p.setDescription("You are given an n x n 2D integer matrix representing an image. Rotate the matrix by 90 degrees clockwise in-place, without allocating another 2D matrix.");
            p.setDifficulty(Difficulty.MEDIUM);
            p.setTimeLimit(1000);
            p.setMemoryLimit(256);
            p.setConstraints("- n == matrix.length == matrix[i].length\n- 1 <= n <= 20\n- -1000 <= matrix[i][j] <= 1000");
            p.setStarterCode("{\"java\": \"class Solution {\\n    public void rotate(int[][] matrix) {\\n        // Your code here\\n    }\\n}\", \"python\": \"class Solution:\\n    def rotate(self, matrix: List[List[int]]) -> None:\\n        # Your code here\\n        pass\", \"cpp\": \"class Solution {\\npublic:\\n    void rotate(vector<vector<int>>& matrix) {\\n        // Your code here\\n    }\\n};\"}");
            p.setTopics(new HashSet<>(Arrays.asList("Arrays", "Matrix", "Math")));
            p.setTestCases(Arrays.asList(
                new TestCaseCreateRequest("matrix = [[1,2,3],[4,5,6],[7,8,9]]", "[[7,4,1],[8,5,2],[9,6,3]]", true, false, "Each row becomes a column from right to left."),
                new TestCaseCreateRequest("matrix = [[5,1,9,11],[2,4,8,10],[13,3,6,7],[15,14,12,16]]", "[[15,13,2,5],[14,3,4,1],[12,6,8,9],[16,7,10,11]]", true, false, null),
                new TestCaseCreateRequest("matrix = [[1]]", "[[1]]", false, true, null),
                new TestCaseCreateRequest("matrix = [[1,2],[3,4]]", "[[3,1],[4,2]]", false, true, null)
            ));
            return p;
        });

        // Problem 107: Spiral Matrix — Medium
        seed(problemService, problemRepository, testCaseRepository, "Spiral Matrix", () -> {
            ProblemCreateRequest p = new ProblemCreateRequest();
            p.setTitle("Spiral Matrix");
            p.setDescription("Given an m x n integer matrix, return all elements of the matrix in clockwise spiral order starting from the top-left corner.");
            p.setDifficulty(Difficulty.MEDIUM);
            p.setTimeLimit(1000);
            p.setMemoryLimit(256);
            p.setConstraints("- m == matrix.length\n- n == matrix[i].length\n- 1 <= m, n <= 10\n- -100 <= matrix[i][j] <= 100");
            p.setStarterCode("{\"java\": \"class Solution {\\n    public List<Integer> spiralOrder(int[][] matrix) {\\n        // Your code here\\n    }\\n}\", \"python\": \"class Solution:\\n    def spiralOrder(self, matrix: List[List[int]]) -> List[int]:\\n        # Your code here\\n        pass\", \"cpp\": \"class Solution {\\npublic:\\n    vector<int> spiralOrder(vector<vector<int>>& matrix) {\\n        // Your code here\\n    }\\n};\"}");
            p.setTopics(new HashSet<>(Arrays.asList("Arrays", "Matrix", "Simulation")));
            p.setTestCases(Arrays.asList(
                new TestCaseCreateRequest("matrix = [[1,2,3],[4,5,6],[7,8,9]]", "[1,2,3,6,9,8,7,4,5]", true, false, "Traverse top row, right column, bottom row, left column, then inner cell."),
                new TestCaseCreateRequest("matrix = [[1,2,3,4],[5,6,7,8],[9,10,11,12]]", "[1,2,3,4,8,12,11,10,9,5,6,7]", true, false, null),
                new TestCaseCreateRequest("matrix = [[1,2,3,4]]", "[1,2,3,4]", false, true, "Single row matrix."),
                new TestCaseCreateRequest("matrix = [[1],[2],[3]]", "[1,2,3]", false, true, "Single column matrix."),
                new TestCaseCreateRequest("matrix = [[7]]", "[7]", false, true, null)
            ));
            return p;
        });

        // Problem 108: Add Two Numbers — Medium
        seed(problemService, problemRepository, testCaseRepository, "Add Two Numbers", () -> {
            ProblemCreateRequest p = new ProblemCreateRequest();
            p.setTitle("Add Two Numbers");
            p.setDescription("You are given two non-empty linked lists representing two non-negative integers. The digits are stored in reverse order, and each node holds a single digit.\n\nAdd the two numbers and return the sum as a linked list in the same reverse order.");
            p.setDifficulty(Difficulty.MEDIUM);
            p.setTimeLimit(1000);
            p.setMemoryLimit(256);
            p.setConstraints("- The number of nodes in each linked list is in the range [1, 100].\n- 0 <= Node.val <= 9\n- Neither number has leading zeros except the number 0 itself.");
            p.setStarterCode("{\"java\": \"class Solution {\\n    public ListNode addTwoNumbers(ListNode l1, ListNode l2) {\\n        // Your code here\\n    }\\n}\", \"python\": \"class Solution:\\n    def addTwoNumbers(self, l1: Optional[ListNode], l2: Optional[ListNode]) -> Optional[ListNode]:\\n        # Your code here\\n        pass\", \"cpp\": \"class Solution {\\npublic:\\n    ListNode* addTwoNumbers(ListNode* l1, ListNode* l2) {\\n        // Your code here\\n    }\\n};\"}");
            p.setTopics(new HashSet<>(Arrays.asList("Linked List", "Math", "Recursion")));
            p.setTestCases(Arrays.asList(
                new TestCaseCreateRequest("l1 = [2,4,3]\nl2 = [5,6,4]", "[7,0,8]", true, false, "342 + 465 = 807."),
                new TestCaseCreateRequest("l1 = [0]\nl2 = [0]", "[0]", true, false, null),
                new TestCaseCreateRequest("l1 = [9,9,9,9,9,9,9]\nl2 = [9,9,9,9]", "[8,9,9,9,0,0,0,1]", true, false, "Handles carry propagation past the longer list."),
                new TestCaseCreateRequest("l1 = [9,9]\nl2 = [1]", "[0,0,1]", false, true, null)
            ));
            return p;
        });

        // Problem 109: Next Permutation — Medium
        seed(problemService, problemRepository, testCaseRepository, "Next Permutation", () -> {
            ProblemCreateRequest p = new ProblemCreateRequest();
            p.setTitle("Next Permutation");
            p.setDescription("Implement a function that rearranges an integer array nums in-place into its next lexicographically greater permutation.\n\nIf no greater permutation exists (the array is sorted in descending order), rearrange it into the lowest possible order (sorted in ascending order). Use only O(1) extra space.");
            p.setDifficulty(Difficulty.MEDIUM);
            p.setTimeLimit(1000);
            p.setMemoryLimit(256);
            p.setConstraints("- 1 <= nums.length <= 100\n- 0 <= nums[i] <= 100");
            p.setStarterCode("{\"java\": \"class Solution {\\n    public void nextPermutation(int[] nums) {\\n        // Your code here\\n    }\\n}\", \"python\": \"class Solution:\\n    def nextPermutation(self, nums: List[int]) -> None:\\n        # Your code here\\n        pass\", \"cpp\": \"class Solution {\\npublic:\\n    void nextPermutation(vector<int>& nums) {\\n        // Your code here\\n    }\\n};\"}");
            p.setTopics(new HashSet<>(Arrays.asList("Arrays", "Two Pointers")));
            p.setTestCases(Arrays.asList(
                new TestCaseCreateRequest("nums = [1,2,3]", "[1,3,2]", true, false, null),
                new TestCaseCreateRequest("nums = [3,2,1]", "[1,2,3]", true, false, "Wraps around to the smallest ascending permutation."),
                new TestCaseCreateRequest("nums = [1,1,5]", "[1,5,1]", true, false, null),
                new TestCaseCreateRequest("nums = [1,3,2]", "[2,1,3]", false, true, null),
                new TestCaseCreateRequest("nums = [2,3,1,3,3]", "[2,3,3,1,3]", false, true, null)
            ));
            return p;
        });

        // Problem 110: Merge Sorted Array — Easy
        seed(problemService, problemRepository, testCaseRepository, "Merge Sorted Array", () -> {
            ProblemCreateRequest p = new ProblemCreateRequest();
            p.setTitle("Merge Sorted Array");
            p.setDescription("You are given two integer arrays nums1 and nums2 sorted in non-decreasing order, along with integers m and n representing the count of valid elements in nums1 and nums2 respectively.\n\nMerge nums2 into nums1 in-place so that the first m + n elements of nums1 contain all elements in non-decreasing order. nums1 has length m + n, with the last n slots initialized to 0 as placeholders.");
            p.setDifficulty(Difficulty.EASY);
            p.setTimeLimit(1000);
            p.setMemoryLimit(256);
            p.setConstraints("- nums1.length == m + n\n- nums2.length == n\n- 0 <= m, n <= 200\n- 1 <= m + n <= 200\n- -10^9 <= nums1[i], nums2[j] <= 10^9");
            p.setStarterCode("{\"java\": \"class Solution {\\n    public void merge(int[] nums1, int m, int[] nums2, int n) {\\n        // Your code here\\n    }\\n}\", \"python\": \"class Solution:\\n    def merge(self, nums1: List[int], m: int, nums2: List[int], n: int) -> None:\\n        # Your code here\\n        pass\", \"cpp\": \"class Solution {\\npublic:\\n    void merge(vector<int>& nums1, int m, vector<int>& nums2, int n) {\\n        // Your code here\\n    }\\n};\"}");
            p.setTopics(new HashSet<>(Arrays.asList("Arrays", "Two Pointers", "Sorting")));
            p.setTestCases(Arrays.asList(
                new TestCaseCreateRequest("nums1 = [1,2,3,0,0,0]\nm = 3\nnums2 = [2,5,6]\nn = 3", "[1,2,2,3,5,6]", true, false, "Merge [1,2,3] and [2,5,6] into nums1."),
                new TestCaseCreateRequest("nums1 = [1]\nm = 1\nnums2 = []\nn = 0", "[1]", true, false, null),
                new TestCaseCreateRequest("nums1 = [0]\nm = 0\nnums2 = [1]\nn = 1", "[1]", true, false, null),
                new TestCaseCreateRequest("nums1 = [4,5,6,0,0,0]\nm = 3\nnums2 = [1,2,3]\nn = 3", "[1,2,3,4,5,6]", false, true, null),
                new TestCaseCreateRequest("nums1 = [-1,0,0,3,3,3,0,0,0]\nm = 6\nnums2 = [1,2,2]\nn = 3", "[-1,0,0,1,2,2,3,3,3]", false, true, null)
            ));
            return p;
        });
    }

    private void seed(ProblemService problemService, ProblemRepository problemRepository, TestCaseRepository testCaseRepository, String title, ProblemSupplier supplier) {
        Problem existingProblem = problemRepository.findByTitle(title);
        if (existingProblem != null) {
            logger.info("Problem '{}' already exists, syncing test cases if needed.", title);
            syncTestCases(testCaseRepository, existingProblem, supplier.get());
            return;
        }

        logger.info("Seeding problem: {}", title);
        try {
            ProblemCreateRequest request = supplier.get();
            problemService.createProblem(request);
            logger.info("Successfully seeded problem: {}", title);
        } catch (Exception e) {
            logger.error("Failed to seed problem '{}': {}", title, e.getMessage(), e);
        }
    }

    private void syncTestCases(TestCaseRepository testCaseRepository, Problem problem, ProblemCreateRequest request) {
        if (request.getTestCases() == null || request.getTestCases().isEmpty()) {
            return;
        }
        List<TestCase> existingTestCases = testCaseRepository.findByProblem(problem);
        if (existingTestCases == null) {
            existingTestCases = Collections.emptyList();
        }

        for (TestCaseCreateRequest desired : request.getTestCases()) {
            if (desired.getInput() == null) continue;
            String desiredInput = desired.getInput().trim();
            TestCase match = existingTestCases.stream()
                    .filter(tc -> tc.getInput() != null && tc.getInput().trim().equals(desiredInput))
                    .findFirst()
                    .orElse(null);

            if (match != null) {
                if (!desired.getExpectedOutput().trim().equals(match.getExpectedOutput().trim())) {
                    logger.info("Updating test case expected output for problem '{}' [id={}]: old='{}' -> new='{}'",
                            problem.getTitle(), match.getId(), match.getExpectedOutput(), desired.getExpectedOutput());
                    match.setExpectedOutput(desired.getExpectedOutput().trim());
                    testCaseRepository.save(match);
                }
            } else {
                TestCase newTc = new TestCase();
                newTc.setProblem(problem);
                newTc.setInput(desired.getInput());
                newTc.setExpectedOutput(desired.getExpectedOutput());
                newTc.setIsSample(desired.getIsSample() != null ? desired.getIsSample() : false);
                newTc.setIsHidden(desired.getIsHidden() != null ? desired.getIsHidden() : false);
                newTc.setExplanation(desired.getExplanation());
                testCaseRepository.save(newTc);
                logger.info("Inserted missing test case for problem '{}': input='{}'", problem.getTitle(), desired.getInput());
            }
        }
    }

    @FunctionalInterface
    private interface ProblemSupplier {
        ProblemCreateRequest get();
    }
}
