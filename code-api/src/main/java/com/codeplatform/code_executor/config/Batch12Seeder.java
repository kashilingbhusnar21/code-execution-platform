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
public class Batch12Seeder {

    private static final Logger logger = LoggerFactory.getLogger(Batch12Seeder.class);

    public void seedAll(ProblemService problemService, ProblemRepository problemRepository, TestCaseRepository testCaseRepository) {
        seedBatch12(problemService, problemRepository, testCaseRepository);
    }

    // =========================================================================
    // BATCH 12: Tier 2 & Tier 3 Placement Essentials (13 problems -> 121 total)
    // =========================================================================
    private void seedBatch12(ProblemService problemService, ProblemRepository problemRepository, TestCaseRepository testCaseRepository) {
        // Palindrome Number — Easy
        seed(problemService, problemRepository, testCaseRepository, "Palindrome Number", () -> {
            ProblemCreateRequest p = new ProblemCreateRequest();
            p.setTitle("Palindrome Number");
            p.setDescription("Given an integer x, return true if x reads the same forward and backward as a base-10 integer, and false otherwise.\n\nTry solving it without converting the integer to a string.");
            p.setDifficulty(Difficulty.EASY);
            p.setTimeLimit(1000);
            p.setMemoryLimit(256);
            p.setConstraints("- -2^31 <= x <= 2^31 - 1");
            p.setStarterCode("{\"java\": \"class Solution {\\n    public boolean isPalindrome(int x) {\\n        // Your code here\\n    }\\n}\", \"python\": \"class Solution:\\n    def isPalindrome(self, x: int) -> bool:\\n        # Your code here\\n        pass\", \"cpp\": \"class Solution {\\npublic:\\n    bool isPalindrome(int x) {\\n        // Your code here\\n    }\\n};\"}");
            p.setTopics(new HashSet<>(Arrays.asList("Math")));
            p.setTestCases(Arrays.asList(
                new TestCaseCreateRequest("x = 121", "true", true, false, "121 reads the same from left to right and right to left."),
                new TestCaseCreateRequest("x = -121", "false", true, false, "Negative numbers are not palindromes due to the leading minus sign."),
                new TestCaseCreateRequest("x = 10", "false", true, false, null),
                new TestCaseCreateRequest("x = 0", "true", false, true, null),
                new TestCaseCreateRequest("x = 12321", "true", false, true, null)
            ));
            return p;
        });

        // Remove Duplicates from Sorted Array — Easy
        seed(problemService, problemRepository, testCaseRepository, "Remove Duplicates from Sorted Array", () -> {
            ProblemCreateRequest p = new ProblemCreateRequest();
            p.setTitle("Remove Duplicates from Sorted Array");
            p.setDescription("Given an integer array nums sorted in non-decreasing order, remove duplicate values in-place so each unique element appears only once while preserving relative order.\n\nReturn k, the number of unique elements. The judge checks the first k elements of nums.");
            p.setDifficulty(Difficulty.EASY);
            p.setTimeLimit(1000);
            p.setMemoryLimit(256);
            p.setConstraints("- 1 <= nums.length <= 3 * 10^4\n- -100 <= nums[i] <= 100\n- nums is sorted in non-decreasing order.");
            p.setStarterCode("{\"java\": \"class Solution {\\n    public int removeDuplicates(int[] nums) {\\n        // Your code here\\n    }\\n}\", \"python\": \"class Solution:\\n    def removeDuplicates(self, nums: List[int]) -> int:\\n        # Your code here\\n        pass\", \"cpp\": \"class Solution {\\npublic:\\n    int removeDuplicates(vector<int>& nums) {\\n        // Your code here\\n    }\\n};\"}");
            p.setTopics(new HashSet<>(Arrays.asList("Arrays", "Two Pointers")));
            p.setTestCases(Arrays.asList(
                new TestCaseCreateRequest("nums = [1,1,2]", "[1,2]", true, false, "k = 2, and the first two elements are [1,2]."),
                new TestCaseCreateRequest("nums = [0,0,1,1,1,2,2,3,3,4]", "[0,1,2,3,4]", true, false, null),
                new TestCaseCreateRequest("nums = [1]", "[1]", false, true, null),
                new TestCaseCreateRequest("nums = [-3,-3,-1,0,0,2]", "[-3,-1,0,2]", false, true, null)
            ));
            return p;
        });

        // Majority Element — Easy
        seed(problemService, problemRepository, testCaseRepository, "Majority Element", () -> {
            ProblemCreateRequest p = new ProblemCreateRequest();
            p.setTitle("Majority Element");
            p.setDescription("Given an array nums of size n, return the majority element — the value that appears strictly more than floor(n / 2) times.\n\nYou may assume a majority element always exists. Try solving it in O(n) time and O(1) extra space.");
            p.setDifficulty(Difficulty.EASY);
            p.setTimeLimit(1000);
            p.setMemoryLimit(256);
            p.setConstraints("- 1 <= nums.length <= 5 * 10^4\n- -10^9 <= nums[i] <= 10^9");
            p.setStarterCode("{\"java\": \"class Solution {\\n    public int majorityElement(int[] nums) {\\n        // Your code here\\n    }\\n}\", \"python\": \"class Solution:\\n    def majorityElement(self, nums: List[int]) -> int:\\n        # Your code here\\n        pass\", \"cpp\": \"class Solution {\\npublic:\\n    int majorityElement(vector<int>& nums) {\\n        // Your code here\\n    }\\n};\"}");
            p.setTopics(new HashSet<>(Arrays.asList("Arrays", "Hash Table", "Counting")));
            p.setTestCases(Arrays.asList(
                new TestCaseCreateRequest("nums = [3,2,3]", "3", true, false, null),
                new TestCaseCreateRequest("nums = [2,2,1,1,1,2,2]", "2", true, false, null),
                new TestCaseCreateRequest("nums = [1]", "1", false, true, null),
                new TestCaseCreateRequest("nums = [-1,1,1,1,2,1]", "1", false, true, null)
            ));
            return p;
        });

        // Roman to Integer — Easy
        seed(problemService, problemRepository, testCaseRepository, "Roman to Integer", () -> {
            ProblemCreateRequest p = new ProblemCreateRequest();
            p.setTitle("Roman to Integer");
            p.setDescription("Given a valid Roman numeral string s consisting of symbols I (1), V (5), X (10), L (50), C (100), D (500), and M (1000), convert it to its integer value.\n\nRemember subtractive pairs such as IV (4), IX (9), XL (40), XC (90), CD (400), and CM (900).");
            p.setDifficulty(Difficulty.EASY);
            p.setTimeLimit(1000);
            p.setMemoryLimit(256);
            p.setConstraints("- 1 <= s.length <= 15\n- s is a valid Roman numeral in the range [1, 3999].");
            p.setStarterCode("{\"java\": \"class Solution {\\n    public int romanToInt(String s) {\\n        // Your code here\\n    }\\n}\", \"python\": \"class Solution:\\n    def romanToInt(self, s: str) -> int:\\n        # Your code here\\n        pass\", \"cpp\": \"class Solution {\\npublic:\\n    int romanToInt(string s) {\\n        // Your code here\\n    }\\n};\"}");
            p.setTopics(new HashSet<>(Arrays.asList("Strings", "Hash Table", "Math")));
            p.setTestCases(Arrays.asList(
                new TestCaseCreateRequest("s = \"III\"", "3", true, false, null),
                new TestCaseCreateRequest("s = \"LVIII\"", "58", true, false, "L = 50, V = 5, III = 3."),
                new TestCaseCreateRequest("s = \"MCMXCIV\"", "1994", true, false, "M = 1000, CM = 900, XC = 90, IV = 4."),
                new TestCaseCreateRequest("s = \"IX\"", "9", false, true, null),
                new TestCaseCreateRequest("s = \"XLII\"", "42", false, true, null)
            ));
            return p;
        });

        // Missing Number — Easy
        seed(problemService, problemRepository, testCaseRepository, "Missing Number", () -> {
            ProblemCreateRequest p = new ProblemCreateRequest();
            p.setTitle("Missing Number");
            p.setDescription("Given an array nums containing n distinct integers in the range [0, n], return the single number in that range that is missing from the array.\n\nTry solving it in O(n) time and O(1) extra space.");
            p.setDifficulty(Difficulty.EASY);
            p.setTimeLimit(1000);
            p.setMemoryLimit(256);
            p.setConstraints("- n == nums.length\n- 1 <= n <= 10^4\n- 0 <= nums[i] <= n\n- All numbers in nums are unique.");
            p.setStarterCode("{\"java\": \"class Solution {\\n    public int missingNumber(int[] nums) {\\n        // Your code here\\n    }\\n}\", \"python\": \"class Solution:\\n    def missingNumber(self, nums: List[int]) -> int:\\n        # Your code here\\n        pass\", \"cpp\": \"class Solution {\\npublic:\\n    int missingNumber(vector<int>& nums) {\\n        // Your code here\\n    }\\n};\"}");
            p.setTopics(new HashSet<>(Arrays.asList("Arrays", "Math", "Bit Manipulation")));
            p.setTestCases(Arrays.asList(
                new TestCaseCreateRequest("nums = [3,0,1]", "2", true, false, null),
                new TestCaseCreateRequest("nums = [0,1]", "2", true, false, null),
                new TestCaseCreateRequest("nums = [9,6,4,2,3,5,7,0,1]", "8", true, false, null),
                new TestCaseCreateRequest("nums = [0]", "1", false, true, null),
                new TestCaseCreateRequest("nums = [1]", "0", false, true, null)
            ));
            return p;
        });

        // Rotate Array — Medium
        seed(problemService, problemRepository, testCaseRepository, "Rotate Array", () -> {
            ProblemCreateRequest p = new ProblemCreateRequest();
            p.setTitle("Rotate Array");
            p.setDescription("Given an integer array nums and a non-negative integer k, rotate the array to the right by k steps in-place.\n\nTry doing it with O(1) extra memory.");
            p.setDifficulty(Difficulty.MEDIUM);
            p.setTimeLimit(1000);
            p.setMemoryLimit(256);
            p.setConstraints("- 1 <= nums.length <= 10^5\n- -2^31 <= nums[i] <= 2^31 - 1\n- 0 <= k <= 10^5");
            p.setStarterCode("{\"java\": \"class Solution {\\n    public void rotate(int[] nums, int k) {\\n        // Your code here\\n    }\\n}\", \"python\": \"class Solution:\\n    def rotate(self, nums: List[int], k: int) -> None:\\n        # Your code here\\n        pass\", \"cpp\": \"class Solution {\\npublic:\\n    void rotate(vector<int>& nums, int k) {\\n        // Your code here\\n    }\\n};\"}");
            p.setTopics(new HashSet<>(Arrays.asList("Arrays", "Two Pointers", "Math")));
            p.setTestCases(Arrays.asList(
                new TestCaseCreateRequest("nums = [1,2,3,4,5,6,7]\nk = 3", "[5,6,7,1,2,3,4]", true, false, "Rotating right by 3 moves the last 3 elements to the front."),
                new TestCaseCreateRequest("nums = [-1,-100,3,99]\nk = 2", "[3,99,-1,-100]", true, false, null),
                new TestCaseCreateRequest("nums = [1,2]\nk = 5", "[2,1]", false, true, "Handle k larger than nums.length using k % n."),
                new TestCaseCreateRequest("nums = [1,2,3]\nk = 0", "[1,2,3]", false, true, null)
            ));
            return p;
        });

        // Reverse Words in a String — Medium
        seed(problemService, problemRepository, testCaseRepository, "Reverse Words in a String", () -> {
            ProblemCreateRequest p = new ProblemCreateRequest();
            p.setTitle("Reverse Words in a String");
            p.setDescription("Given an input string s, reverse the order of its words.\n\nA word is defined as a sequence of non-space characters. Return a string of the words in reverse order separated by a single space, with no leading or trailing spaces.");
            p.setDifficulty(Difficulty.MEDIUM);
            p.setTimeLimit(1000);
            p.setMemoryLimit(256);
            p.setConstraints("- 1 <= s.length <= 10^4\n- s contains English letters, digits, and spaces.\n- There is at least one word in s.");
            p.setStarterCode("{\"java\": \"class Solution {\\n    public String reverseWords(String s) {\\n        // Your code here\\n    }\\n}\", \"python\": \"class Solution:\\n    def reverseWords(self, s: str) -> str:\\n        # Your code here\\n        pass\", \"cpp\": \"class Solution {\\npublic:\\n    string reverseWords(string s) {\\n        // Your code here\\n    }\\n};\"}");
            p.setTopics(new HashSet<>(Arrays.asList("Strings", "Two Pointers")));
            p.setTestCases(Arrays.asList(
                new TestCaseCreateRequest("s = \"the sky is blue\"", "blue is sky the", true, false, null),
                new TestCaseCreateRequest("s = \"  hello world  \"", "world hello", true, false, "Trim leading and trailing spaces."),
                new TestCaseCreateRequest("s = \"a good   example\"", "example good a", true, false, "Collapse multiple spaces between words into one."),
                new TestCaseCreateRequest("s = \"single\"", "single", false, true, null)
            ));
            return p;
        });

        // Koko Eating Bananas — Medium
        seed(problemService, problemRepository, testCaseRepository, "Koko Eating Bananas", () -> {
            ProblemCreateRequest p = new ProblemCreateRequest();
            p.setTitle("Koko Eating Bananas");
            p.setDescription("There are n piles of bananas where piles[i] is the number of bananas in the i-th pile, and you have h hours to finish them all.\n\nEach hour, choose one pile and eat up to k bananas from it (if the pile has fewer than k, eat all of it and stop for that hour). Return the minimum integer eating speed k needed to finish every pile within h hours.");
            p.setDifficulty(Difficulty.MEDIUM);
            p.setTimeLimit(1000);
            p.setMemoryLimit(256);
            p.setConstraints("- 1 <= piles.length <= 10^4\n- piles.length <= h <= 10^9\n- 1 <= piles[i] <= 10^9");
            p.setStarterCode("{\"java\": \"class Solution {\\n    public int minEatingSpeed(int[] piles, int h) {\\n        // Your code here\\n    }\\n}\", \"python\": \"class Solution:\\n    def minEatingSpeed(self, piles: List[int], h: int) -> int:\\n        # Your code here\\n        pass\", \"cpp\": \"class Solution {\\npublic:\\n    int minEatingSpeed(vector<int>& piles, int h) {\\n        // Your code here\\n    }\\n};\"}");
            p.setTopics(new HashSet<>(Arrays.asList("Arrays", "Binary Search")));
            p.setTestCases(Arrays.asList(
                new TestCaseCreateRequest("piles = [3,6,7,11]\nh = 8", "4", true, false, "At speed 4: ceil(3/4)+ceil(6/4)+ceil(7/4)+ceil(11/4) = 1+2+2+3 = 8."),
                new TestCaseCreateRequest("piles = [30,11,23,4,20]\nh = 5", "30", true, false, null),
                new TestCaseCreateRequest("piles = [30,11,23,4,20]\nh = 6", "23", true, false, null),
                new TestCaseCreateRequest("piles = [1000000000]\nh = 2", "500000000", false, true, null)
            ));
            return p;
        });

        // Find First and Last Position of Element in Sorted Array — Medium
        seed(problemService, problemRepository, testCaseRepository, "Find First and Last Position of Element in Sorted Array", () -> {
            ProblemCreateRequest p = new ProblemCreateRequest();
            p.setTitle("Find First and Last Position of Element in Sorted Array");
            p.setDescription("Given an integer array nums sorted in non-decreasing order and a target integer, find the starting and ending index of target.\n\nIf target is not present in nums, return [-1, -1]. Your solution must run in O(log n) time.");
            p.setDifficulty(Difficulty.MEDIUM);
            p.setTimeLimit(1000);
            p.setMemoryLimit(256);
            p.setConstraints("- 0 <= nums.length <= 10^5\n- -10^9 <= nums[i], target <= 10^9\n- nums is sorted in non-decreasing order.");
            p.setStarterCode("{\"java\": \"class Solution {\\n    public int[] searchRange(int[] nums, int target) {\\n        // Your code here\\n    }\\n}\", \"python\": \"class Solution:\\n    def searchRange(self, nums: List[int], target: int) -> List[int]:\\n        # Your code here\\n        pass\", \"cpp\": \"class Solution {\\npublic:\\n    vector<int> searchRange(vector<int>& nums, int target) {\\n        // Your code here\\n    }\\n};\"}");
            p.setTopics(new HashSet<>(Arrays.asList("Arrays", "Binary Search")));
            p.setTestCases(Arrays.asList(
                new TestCaseCreateRequest("nums = [5,7,7,8,8,10]\ntarget = 8", "[3,4]", true, false, null),
                new TestCaseCreateRequest("nums = [5,7,7,8,8,10]\ntarget = 6", "[-1,-1]", true, false, null),
                new TestCaseCreateRequest("nums = []\ntarget = 0", "[-1,-1]", true, false, null),
                new TestCaseCreateRequest("nums = [2,2,2,2]\ntarget = 2", "[0,3]", false, true, null),
                new TestCaseCreateRequest("nums = [1]\ntarget = 1", "[0,0]", false, true, null)
            ));
            return p;
        });

        // Jump Game — Medium
        seed(problemService, problemRepository, testCaseRepository, "Jump Game", () -> {
            ProblemCreateRequest p = new ProblemCreateRequest();
            p.setTitle("Jump Game");
            p.setDescription("You are given an integer array nums where nums[i] represents the maximum jump length from index i.\n\nStarting at index 0, return true if you can reach the last index, or false otherwise.");
            p.setDifficulty(Difficulty.MEDIUM);
            p.setTimeLimit(1000);
            p.setMemoryLimit(256);
            p.setConstraints("- 1 <= nums.length <= 10^4\n- 0 <= nums[i] <= 10^5");
            p.setStarterCode("{\"java\": \"class Solution {\\n    public boolean canJump(int[] nums) {\\n        // Your code here\\n    }\\n}\", \"python\": \"class Solution:\\n    def canJump(self, nums: List[int]) -> bool:\\n        # Your code here\\n        pass\", \"cpp\": \"class Solution {\\npublic:\\n    bool canJump(vector<int>& nums) {\\n        // Your code here\\n    }\\n};\"}");
            p.setTopics(new HashSet<>(Arrays.asList("Arrays", "Greedy", "Dynamic Programming")));
            p.setTestCases(Arrays.asList(
                new TestCaseCreateRequest("nums = [2,3,1,1,4]", "true", true, false, "Jump 1 step from 0 to 1, then 3 steps to the last index."),
                new TestCaseCreateRequest("nums = [3,2,1,0,4]", "false", true, false, "Every path gets stuck at index 3."),
                new TestCaseCreateRequest("nums = [0]", "true", false, true, "Already at the last index."),
                new TestCaseCreateRequest("nums = [2,0,0]", "true", false, true, null)
            ));
            return p;
        });

        // Longest Consecutive Sequence — Medium
        seed(problemService, problemRepository, testCaseRepository, "Longest Consecutive Sequence", () -> {
            ProblemCreateRequest p = new ProblemCreateRequest();
            p.setTitle("Longest Consecutive Sequence");
            p.setDescription("Given an unsorted integer array nums, return the length of the longest sequence of consecutive integer values (elements do not need to be contiguous in the array).\n\nYour algorithm should run in O(n) average time.");
            p.setDifficulty(Difficulty.MEDIUM);
            p.setTimeLimit(1000);
            p.setMemoryLimit(256);
            p.setConstraints("- 0 <= nums.length <= 10^5\n- -10^9 <= nums[i] <= 10^9");
            p.setStarterCode("{\"java\": \"class Solution {\\n    public int longestConsecutive(int[] nums) {\\n        // Your code here\\n    }\\n}\", \"python\": \"class Solution:\\n    def longestConsecutive(self, nums: List[int]) -> int:\\n        # Your code here\\n        pass\", \"cpp\": \"class Solution {\\npublic:\\n    int longestConsecutive(vector<int>& nums) {\\n        // Your code here\\n    }\\n};\"}");
            p.setTopics(new HashSet<>(Arrays.asList("Arrays", "Hash Table")));
            p.setTestCases(Arrays.asList(
                new TestCaseCreateRequest("nums = [100,4,200,1,3,2]", "4", true, false, "The longest consecutive sequence is [1,2,3,4]."),
                new TestCaseCreateRequest("nums = [0,3,7,2,5,8,4,6,0,1]", "9", true, false, null),
                new TestCaseCreateRequest("nums = []", "0", false, true, null),
                new TestCaseCreateRequest("nums = [1,2,0,1]", "3", false, true, "Duplicates do not extend the sequence.")
            ));
            return p;
        });

        // Sort Colors — Medium
        seed(problemService, problemRepository, testCaseRepository, "Sort Colors", () -> {
            ProblemCreateRequest p = new ProblemCreateRequest();
            p.setTitle("Sort Colors");
            p.setDescription("Given an array nums containing only 0, 1, and 2 (representing red, white, and blue), sort them in-place so identical values are grouped in the order 0, 1, 2.\n\nDo not use your language's built-in sort function. Aim for a single-pass O(n) time, O(1) space algorithm (Dutch National Flag).");
            p.setDifficulty(Difficulty.MEDIUM);
            p.setTimeLimit(1000);
            p.setMemoryLimit(256);
            p.setConstraints("- 1 <= nums.length <= 300\n- nums[i] is 0, 1, or 2.");
            p.setStarterCode("{\"java\": \"class Solution {\\n    public void sortColors(int[] nums) {\\n        // Your code here\\n    }\\n}\", \"python\": \"class Solution:\\n    def sortColors(self, nums: List[int]) -> None:\\n        # Your code here\\n        pass\", \"cpp\": \"class Solution {\\npublic:\\n    void sortColors(vector<int>& nums) {\\n        // Your code here\\n    }\\n};\"}");
            p.setTopics(new HashSet<>(Arrays.asList("Arrays", "Two Pointers", "Sorting")));
            p.setTestCases(Arrays.asList(
                new TestCaseCreateRequest("nums = [2,0,2,1,1,0]", "[0,0,1,1,2,2]", true, false, null),
                new TestCaseCreateRequest("nums = [2,0,1]", "[0,1,2]", true, false, null),
                new TestCaseCreateRequest("nums = [0]", "[0]", false, true, null),
                new TestCaseCreateRequest("nums = [1,2,0,0,2,1,1,0]", "[0,0,0,1,1,1,2,2]", false, true, null)
            ));
            return p;
        });

        // Largest Rectangle in Histogram — Hard
        seed(problemService, problemRepository, testCaseRepository, "Largest Rectangle in Histogram", () -> {
            ProblemCreateRequest p = new ProblemCreateRequest();
            p.setTitle("Largest Rectangle in Histogram");
            p.setDescription("Given an array of non-negative integers heights representing bar heights in a histogram where each bar has width 1, return the area of the largest axis-aligned rectangle contained within the histogram.");
            p.setDifficulty(Difficulty.HARD);
            p.setTimeLimit(2000);
            p.setMemoryLimit(256);
            p.setConstraints("- 1 <= heights.length <= 10^5\n- 0 <= heights[i] <= 10^4");
            p.setStarterCode("{\"java\": \"class Solution {\\n    public int largestRectangleArea(int[] heights) {\\n        // Your code here\\n    }\\n}\", \"python\": \"class Solution:\\n    def largestRectangleArea(self, heights: List[int]) -> int:\\n        # Your code here\\n        pass\", \"cpp\": \"class Solution {\\npublic:\\n    int largestRectangleArea(vector<int>& heights) {\\n        // Your code here\\n    }\\n};\"}");
            p.setTopics(new HashSet<>(Arrays.asList("Arrays", "Stack", "Monotonic Stack")));
            p.setTestCases(Arrays.asList(
                new TestCaseCreateRequest("heights = [2,1,5,6,2,3]", "10", true, false, "Bars of height 5 and 6 form a rectangle of area 5 * 2 = 10."),
                new TestCaseCreateRequest("heights = [2,4]", "4", true, false, null),
                new TestCaseCreateRequest("heights = [0,0,0]", "0", false, true, null),
                new TestCaseCreateRequest("heights = [6,2,5,4,5,1,6]", "12", false, true, "Bars [5,4,5] form a rectangle of height 4 and width 3 = 12."),
                new TestCaseCreateRequest("heights = [1]", "1", false, true, null)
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
