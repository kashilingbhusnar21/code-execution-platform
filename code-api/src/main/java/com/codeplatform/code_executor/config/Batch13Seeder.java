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
public class Batch13Seeder {

    private static final Logger logger = LoggerFactory.getLogger(Batch13Seeder.class);

    public void seedAll(ProblemService problemService, ProblemRepository problemRepository, TestCaseRepository testCaseRepository) {
        seedBatch13(problemService, problemRepository, testCaseRepository);
    }

    // =========================================================================
    // BATCH 13: 20 Pattern Gap-Closers (121 -> 141 curated total)
    // =========================================================================
    private void seedBatch13(ProblemService problemService, ProblemRepository problemRepository, TestCaseRepository testCaseRepository) {
        // --- Union Find (3) ---
        seed(problemService, problemRepository, testCaseRepository, "Number of Provinces", () -> {
            ProblemCreateRequest p = new ProblemCreateRequest();
            p.setTitle("Number of Provinces");
            p.setDescription("There are n cities where isConnected[i][j] == 1 means city i and city j are directly connected, and 0 otherwise.\n\nA province is a group of directly or indirectly connected cities. Return the total number of provinces.");
            p.setDifficulty(Difficulty.MEDIUM);
            p.setTimeLimit(1000);
            p.setMemoryLimit(256);
            p.setConstraints("- 1 <= n <= 200\n- isConnected is an n x n symmetric matrix of 0s and 1s with 1s on the diagonal.");
            p.setStarterCode("{\"java\": \"class Solution {\\n    public int findCircleNum(int[][] isConnected) {\\n        // Your code here\\n    }\\n}\", \"python\": \"class Solution:\\n    def findCircleNum(self, isConnected: List[List[int]]) -> int:\\n        # Your code here\\n        pass\", \"cpp\": \"class Solution {\\npublic:\\n    int findCircleNum(vector<vector<int>>& isConnected) {\\n        // Your code here\\n    }\\n};\"}");
            p.setTopics(new HashSet<>(Arrays.asList("Union Find", "Graph", "Depth-First Search")));
            p.setTestCases(Arrays.asList(
                new TestCaseCreateRequest("isConnected = [[1,1,0],[1,1,0],[0,0,1]]", "2", true, false, "Cities 0 and 1 form one province; city 2 forms another."),
                new TestCaseCreateRequest("isConnected = [[1,0,0],[0,1,0],[0,0,1]]", "3", true, false, null),
                new TestCaseCreateRequest("isConnected = [[1,0,1],[0,1,0],[1,0,1]]", "2", false, true, null),
                new TestCaseCreateRequest("isConnected = [[1]]", "1", false, true, null)
            ));
            return p;
        });

        seed(problemService, problemRepository, testCaseRepository, "Redundant Connection", () -> {
            ProblemCreateRequest p = new ProblemCreateRequest();
            p.setTitle("Redundant Connection");
            p.setDescription("You are given an undirected graph that started as a tree with n nodes labeled 1 to n, with one extra edge added.\n\nReturn the edge that can be removed so the remaining graph is a tree. If multiple answers exist, return the edge that appears last in edges.");
            p.setDifficulty(Difficulty.MEDIUM);
            p.setTimeLimit(1000);
            p.setMemoryLimit(256);
            p.setConstraints("- n == edges.length\n- 3 <= n <= 1000\n- edges[i] = [u, v] with 1 <= u < v <= n");
            p.setStarterCode("{\"java\": \"class Solution {\\n    public int[] findRedundantConnection(int[][] edges) {\\n        // Your code here\\n    }\\n}\", \"python\": \"class Solution:\\n    def findRedundantConnection(self, edges: List[List[int]]) -> List[int]:\\n        # Your code here\\n        pass\", \"cpp\": \"class Solution {\\npublic:\\n    vector<int> findRedundantConnection(vector<vector<int>>& edges) {\\n        // Your code here\\n    }\\n};\"}");
            p.setTopics(new HashSet<>(Arrays.asList("Union Find", "Graph")));
            p.setTestCases(Arrays.asList(
                new TestCaseCreateRequest("edges = [[1,2],[1,3],[2,3]]", "[2,3]", true, false, null),
                new TestCaseCreateRequest("edges = [[1,2],[2,3],[3,4],[1,4],[1,5]]", "[1,4]", true, false, null),
                new TestCaseCreateRequest("edges = [[1,4],[3,4],[1,3],[1,2],[4,5]]", "[1,3]", false, true, null)
            ));
            return p;
        });

        seed(problemService, problemRepository, testCaseRepository, "Satisfiability of Equality Equations", () -> {
            ProblemCreateRequest p = new ProblemCreateRequest();
            p.setTitle("Satisfiability of Equality Equations");
            p.setDescription("You are given an array of 4-character strings equations where each string is either \"a==b\" or \"a!=b\", representing equality or inequality between lowercase variable names.\n\nReturn true if there exists an integer assignment to the variables that satisfies every equation, otherwise return false.");
            p.setDifficulty(Difficulty.MEDIUM);
            p.setTimeLimit(1000);
            p.setMemoryLimit(256);
            p.setConstraints("- 1 <= equations.length <= 500\n- equations[i].length == 4");
            p.setStarterCode("{\"java\": \"class Solution {\\n    public boolean equationsPossible(String[] equations) {\\n        // Your code here\\n    }\\n}\", \"python\": \"class Solution:\\n    def equationsPossible(self, equations: List[str]) -> bool:\\n        # Your code here\\n        pass\", \"cpp\": \"class Solution {\\npublic:\\n    bool equationsPossible(vector<string>& equations) {\\n        // Your code here\\n    }\\n};\"}");
            p.setTopics(new HashSet<>(Arrays.asList("Union Find", "Graph", "Strings")));
            p.setTestCases(Arrays.asList(
                new TestCaseCreateRequest("equations = [\"a==b\",\"b!=a\"]", "false", true, false, null),
                new TestCaseCreateRequest("equations = [\"b==a\",\"a==b\"]", "true", true, false, null),
                new TestCaseCreateRequest("equations = [\"a==b\",\"b==c\",\"a==c\"]", "true", false, true, null),
                new TestCaseCreateRequest("equations = [\"a==b\",\"b!=c\",\"c==a\"]", "false", false, true, null),
                new TestCaseCreateRequest("equations = [\"a!=a\"]", "false", false, true, null)
            ));
            return p;
        });

        // --- Prefix Sum (2) ---
        seed(problemService, problemRepository, testCaseRepository, "Find Pivot Index", () -> {
            ProblemCreateRequest p = new ProblemCreateRequest();
            p.setTitle("Find Pivot Index");
            p.setDescription("Given an integer array nums, return the leftmost index i where the sum of all elements strictly to the left of i equals the sum of all elements strictly to the right of i.\n\nIf no such index exists, return -1.");
            p.setDifficulty(Difficulty.EASY);
            p.setTimeLimit(1000);
            p.setMemoryLimit(256);
            p.setConstraints("- 1 <= nums.length <= 10^4\n- -1000 <= nums[i] <= 1000");
            p.setStarterCode("{\"java\": \"class Solution {\\n    public int pivotIndex(int[] nums) {\\n        // Your code here\\n    }\\n}\", \"python\": \"class Solution:\\n    def pivotIndex(self, nums: List[int]) -> int:\\n        # Your code here\\n        pass\", \"cpp\": \"class Solution {\\npublic:\\n    int pivotIndex(vector<int>& nums) {\\n        // Your code here\\n    }\\n};\"}");
            p.setTopics(new HashSet<>(Arrays.asList("Arrays", "Prefix Sum")));
            p.setTestCases(Arrays.asList(
                new TestCaseCreateRequest("nums = [1,7,3,6,5,6]", "3", true, false, "Left sum 1+7+3 = 11 equals right sum 5+6 = 11."),
                new TestCaseCreateRequest("nums = [1,2,3]", "-1", true, false, null),
                new TestCaseCreateRequest("nums = [2,1,-1]", "0", true, false, null),
                new TestCaseCreateRequest("nums = [-1,-1,0,1,1,0]", "5", false, true, null)
            ));
            return p;
        });

        seed(problemService, problemRepository, testCaseRepository, "Contiguous Array", () -> {
            ProblemCreateRequest p = new ProblemCreateRequest();
            p.setTitle("Contiguous Array");
            p.setDescription("Given a binary array nums containing only 0s and 1s, return the maximum length of a contiguous subarray with an equal number of 0s and 1s.");
            p.setDifficulty(Difficulty.MEDIUM);
            p.setTimeLimit(1000);
            p.setMemoryLimit(256);
            p.setConstraints("- 1 <= nums.length <= 10^5\n- nums[i] is either 0 or 1.");
            p.setStarterCode("{\"java\": \"class Solution {\\n    public int findMaxLength(int[] nums) {\\n        // Your code here\\n    }\\n}\", \"python\": \"class Solution:\\n    def findMaxLength(self, nums: List[int]) -> int:\\n        # Your code here\\n        pass\", \"cpp\": \"class Solution {\\npublic:\\n    int findMaxLength(vector<int>& nums) {\\n        // Your code here\\n    }\\n};\"}");
            p.setTopics(new HashSet<>(Arrays.asList("Arrays", "Hash Table", "Prefix Sum")));
            p.setTestCases(Arrays.asList(
                new TestCaseCreateRequest("nums = [0,1]", "2", true, false, null),
                new TestCaseCreateRequest("nums = [0,1,0]", "2", true, false, null),
                new TestCaseCreateRequest("nums = [0,1,0,1,1,0]", "6", false, true, null),
                new TestCaseCreateRequest("nums = [0,0,0,1,1,1,0]", "6", false, true, null),
                new TestCaseCreateRequest("nums = [1,1,1]", "0", false, true, null)
            ));
            return p;
        });

        // --- Binary Search on Answer (2) ---
        seed(problemService, problemRepository, testCaseRepository, "Capacity To Ship Packages Within D Days", () -> {
            ProblemCreateRequest p = new ProblemCreateRequest();
            p.setTitle("Capacity To Ship Packages Within D Days");
            p.setDescription("A conveyor belt has packages with weights given in order by weights[]. Each day we load packages sequentially without exceeding the ship's weight capacity.\n\nReturn the least weight capacity required to ship all packages within days days.");
            p.setDifficulty(Difficulty.MEDIUM);
            p.setTimeLimit(1000);
            p.setMemoryLimit(256);
            p.setConstraints("- 1 <= days <= weights.length <= 5 * 10^4\n- 1 <= weights[i] <= 500");
            p.setStarterCode("{\"java\": \"class Solution {\\n    public int shipWithinDays(int[] weights, int days) {\\n        // Your code here\\n    }\\n}\", \"python\": \"class Solution:\\n    def shipWithinDays(self, weights: List[int], days: int) -> int:\\n        # Your code here\\n        pass\", \"cpp\": \"class Solution {\\npublic:\\n    int shipWithinDays(vector<int>& weights, int days) {\\n        // Your code here\\n    }\\n};\"}");
            p.setTopics(new HashSet<>(Arrays.asList("Arrays", "Binary Search")));
            p.setTestCases(Arrays.asList(
                new TestCaseCreateRequest("weights = [1,2,3,4,5,6,7,8,9,10]\ndays = 5", "15", true, false, null),
                new TestCaseCreateRequest("weights = [3,2,2,4,1,4]\ndays = 3", "6", true, false, null),
                new TestCaseCreateRequest("weights = [1,2,3,1,1]\ndays = 4", "3", false, true, null),
                new TestCaseCreateRequest("weights = [10]\ndays = 1", "10", false, true, null)
            ));
            return p;
        });

        seed(problemService, problemRepository, testCaseRepository, "Find the Smallest Divisor Given a Threshold", () -> {
            ProblemCreateRequest p = new ProblemCreateRequest();
            p.setTitle("Find the Smallest Divisor Given a Threshold");
            p.setDescription("Given an array of positive integers nums and an integer threshold, choose a positive integer divisor such that the sum of ceil(nums[i] / divisor) over all elements is less than or equal to threshold.\n\nReturn the smallest such divisor.");
            p.setDifficulty(Difficulty.MEDIUM);
            p.setTimeLimit(1000);
            p.setMemoryLimit(256);
            p.setConstraints("- 1 <= nums.length <= 5 * 10^4\n- 1 <= nums[i] <= 10^6\n- nums.length <= threshold <= 10^6");
            p.setStarterCode("{\"java\": \"class Solution {\\n    public int smallestDivisor(int[] nums, int threshold) {\\n        // Your code here\\n    }\\n}\", \"python\": \"class Solution:\\n    def smallestDivisor(self, nums: List[int], threshold: int) -> int:\\n        # Your code here\\n        pass\", \"cpp\": \"class Solution {\\npublic:\\n    int smallestDivisor(vector<int>& nums, int threshold) {\\n        // Your code here\\n    }\\n};\"}");
            p.setTopics(new HashSet<>(Arrays.asList("Arrays", "Binary Search")));
            p.setTestCases(Arrays.asList(
                new TestCaseCreateRequest("nums = [1,2,5,9]\nthreshold = 6", "5", true, false, null),
                new TestCaseCreateRequest("nums = [44,22,33,11,1]\nthreshold = 5", "44", true, false, null),
                new TestCaseCreateRequest("nums = [2,3,5,7,11]\nthreshold = 11", "3", false, true, null),
                new TestCaseCreateRequest("nums = [19]\nthreshold = 5", "4", false, true, null)
            ));
            return p;
        });

        // --- Stack (2) ---
        seed(problemService, problemRepository, testCaseRepository, "Evaluate Reverse Polish Notation", () -> {
            ProblemCreateRequest p = new ProblemCreateRequest();
            p.setTitle("Evaluate Reverse Polish Notation");
            p.setDescription("Evaluate an arithmetic expression given as an array of tokens in Reverse Polish (postfix) Notation.\n\nValid operators are +, -, *, and /. Division between two integers truncates toward zero.");
            p.setDifficulty(Difficulty.MEDIUM);
            p.setTimeLimit(1000);
            p.setMemoryLimit(256);
            p.setConstraints("- 1 <= tokens.length <= 10^4\n- Each token is an operator or an integer in [-200, 200].\n- The expression is always valid and never divides by zero.");
            p.setStarterCode("{\"java\": \"class Solution {\\n    public int evalRPN(String[] tokens) {\\n        // Your code here\\n    }\\n}\", \"python\": \"class Solution:\\n    def evalRPN(self, tokens: List[str]) -> int:\\n        # Your code here\\n        pass\", \"cpp\": \"class Solution {\\npublic:\\n    int evalRPN(vector<string>& tokens) {\\n        // Your code here\\n    }\\n};\"}");
            p.setTopics(new HashSet<>(Arrays.asList("Stack", "Arrays", "Math")));
            p.setTestCases(Arrays.asList(
                new TestCaseCreateRequest("tokens = [\"2\",\"1\",\"+\",\"3\",\"*\"]", "9", true, false, "((2 + 1) * 3) = 9."),
                new TestCaseCreateRequest("tokens = [\"4\",\"13\",\"5\",\"/\",\"+\"]", "6", true, false, "(4 + (13 / 5)) = 6."),
                new TestCaseCreateRequest("tokens = [\"10\",\"6\",\"9\",\"3\",\"+\",\"-11\",\"*\",\"/\",\"*\",\"17\",\"+\",\"5\",\"+\"]", "22", true, false, null),
                new TestCaseCreateRequest("tokens = [\"3\",\"-4\",\"+\"]", "-1", false, true, null)
            ));
            return p;
        });

        seed(problemService, problemRepository, testCaseRepository, "Decode String", () -> {
            ProblemCreateRequest p = new ProblemCreateRequest();
            p.setTitle("Decode String");
            p.setDescription("Given an encoded string following the rule k[encoded_string], repeat the encoded_string inside the brackets k times. Patterns may be nested.\n\nReturn the fully decoded string.");
            p.setDifficulty(Difficulty.MEDIUM);
            p.setTimeLimit(1000);
            p.setMemoryLimit(256);
            p.setConstraints("- 1 <= s.length <= 30\n- s contains lowercase English letters, digits, '[' and ']'.\n- All integers k are in [1, 300].");
            p.setStarterCode("{\"java\": \"class Solution {\\n    public String decodeString(String s) {\\n        // Your code here\\n    }\\n}\", \"python\": \"class Solution:\\n    def decodeString(self, s: str) -> str:\\n        # Your code here\\n        pass\", \"cpp\": \"class Solution {\\npublic:\\n    string decodeString(string s) {\\n        // Your code here\\n    }\\n};\"}");
            p.setTopics(new HashSet<>(Arrays.asList("Stack", "Strings", "Recursion")));
            p.setTestCases(Arrays.asList(
                new TestCaseCreateRequest("s = \"3[a]2[bc]\"", "aaabcbc", true, false, null),
                new TestCaseCreateRequest("s = \"3[a2[c]]\"", "accaccacc", true, false, null),
                new TestCaseCreateRequest("s = \"2[abc]3[cd]ef\"", "abcabccdcdcdef", true, false, null),
                new TestCaseCreateRequest("s = \"10[a]\"", "aaaaaaaaaa", false, true, null)
            ));
            return p;
        });

        // --- Monotonic Stack (2) ---
        seed(problemService, problemRepository, testCaseRepository, "Next Greater Element I", () -> {
            ProblemCreateRequest p = new ProblemCreateRequest();
            p.setTitle("Next Greater Element I");
            p.setDescription("Given two distinct-element arrays nums1 and nums2 where nums1 is a subset of nums2, find for each element in nums1 the first greater element to its right in nums2.\n\nIf no greater element exists, record -1.");
            p.setDifficulty(Difficulty.EASY);
            p.setTimeLimit(1000);
            p.setMemoryLimit(256);
            p.setConstraints("- 1 <= nums1.length <= nums2.length <= 1000\n- 0 <= nums1[i], nums2[i] <= 10^4\n- All integers in nums1 and nums2 are unique.");
            p.setStarterCode("{\"java\": \"class Solution {\\n    public int[] nextGreaterElement(int[] nums1, int[] nums2) {\\n        // Your code here\\n    }\\n}\", \"python\": \"class Solution:\\n    def nextGreaterElement(self, nums1: List[int], nums2: List[int]) -> List[int]:\\n        # Your code here\\n        pass\", \"cpp\": \"class Solution {\\npublic:\\n    vector<int> nextGreaterElement(vector<int>& nums1, vector<int>& nums2) {\\n        // Your code here\\n    }\\n};\"}");
            p.setTopics(new HashSet<>(Arrays.asList("Stack", "Monotonic Stack", "Hash Table", "Arrays")));
            p.setTestCases(Arrays.asList(
                new TestCaseCreateRequest("nums1 = [4,1,2]\nnums2 = [1,3,4,2]", "[-1,3,-1]", true, false, null),
                new TestCaseCreateRequest("nums1 = [2,4]\nnums2 = [1,2,3,4]", "[3,-1]", true, false, null),
                new TestCaseCreateRequest("nums1 = [1,3,5]\nnums2 = [6,5,4,3,2,1,7]", "[7,7,7]", false, true, null)
            ));
            return p;
        });

        seed(problemService, problemRepository, testCaseRepository, "Daily Temperatures", () -> {
            ProblemCreateRequest p = new ProblemCreateRequest();
            p.setTitle("Daily Temperatures");
            p.setDescription("Given an array temperatures representing daily temperatures, return an array answer where answer[i] is the number of days you must wait after day i for a warmer temperature.\n\nIf no future day is warmer, set answer[i] = 0.");
            p.setDifficulty(Difficulty.MEDIUM);
            p.setTimeLimit(1000);
            p.setMemoryLimit(256);
            p.setConstraints("- 1 <= temperatures.length <= 10^5\n- 30 <= temperatures[i] <= 100");
            p.setStarterCode("{\"java\": \"class Solution {\\n    public int[] dailyTemperatures(int[] temperatures) {\\n        // Your code here\\n    }\\n}\", \"python\": \"class Solution:\\n    def dailyTemperatures(self, temperatures: List[int]) -> List[int]:\\n        # Your code here\\n        pass\", \"cpp\": \"class Solution {\\npublic:\\n    vector<int> dailyTemperatures(vector<int>& temperatures) {\\n        // Your code here\\n    }\\n};\"}");
            p.setTopics(new HashSet<>(Arrays.asList("Stack", "Monotonic Stack", "Arrays")));
            p.setTestCases(Arrays.asList(
                new TestCaseCreateRequest("temperatures = [73,74,75,71,69,72,76,73]", "[1,1,4,2,1,1,0,0]", true, false, null),
                new TestCaseCreateRequest("temperatures = [30,40,50,60]", "[1,1,1,0]", true, false, null),
                new TestCaseCreateRequest("temperatures = [30,60,90]", "[1,1,0]", true, false, null),
                new TestCaseCreateRequest("temperatures = [90,80,70]", "[0,0,0]", false, true, null)
            ));
            return p;
        });

        // --- Merge Intervals (2) ---
        seed(problemService, problemRepository, testCaseRepository, "Insert Interval", () -> {
            ProblemCreateRequest p = new ProblemCreateRequest();
            p.setTitle("Insert Interval");
            p.setDescription("Given a sorted list of non-overlapping intervals and a newInterval = [start, end], insert newInterval into intervals and merge any overlapping intervals so the result stays sorted and non-overlapping.");
            p.setDifficulty(Difficulty.MEDIUM);
            p.setTimeLimit(1000);
            p.setMemoryLimit(256);
            p.setConstraints("- 0 <= intervals.length <= 10^4\n- intervals[i].length == newInterval.length == 2\n- intervals is sorted ascending by start.");
            p.setStarterCode("{\"java\": \"class Solution {\\n    public int[][] insert(int[][] intervals, int[] newInterval) {\\n        // Your code here\\n    }\\n}\", \"python\": \"class Solution:\\n    def insert(self, intervals: List[List[int]], newInterval: List[int]) -> List[List[int]]:\\n        # Your code here\\n        pass\", \"cpp\": \"class Solution {\\npublic:\\n    vector<vector<int>> insert(vector<vector<int>>& intervals, vector<int>& newInterval) {\\n        // Your code here\\n    }\\n};\"}");
            p.setTopics(new HashSet<>(Arrays.asList("Arrays", "Intervals")));
            p.setTestCases(Arrays.asList(
                new TestCaseCreateRequest("intervals = [[1,3],[6,9]]\nnewInterval = [2,5]", "[[1,5],[6,9]]", true, false, null),
                new TestCaseCreateRequest("intervals = [[1,2],[3,5],[6,7],[8,10],[12,16]]\nnewInterval = [4,8]", "[[1,2],[3,10],[12,16]]", true, false, null),
                new TestCaseCreateRequest("intervals = []\nnewInterval = [5,7]", "[[5,7]]", false, true, null),
                new TestCaseCreateRequest("intervals = [[1,5]]\nnewInterval = [2,3]", "[[1,5]]", false, true, null)
            ));
            return p;
        });

        seed(problemService, problemRepository, testCaseRepository, "Non-overlapping Intervals", () -> {
            ProblemCreateRequest p = new ProblemCreateRequest();
            p.setTitle("Non-overlapping Intervals");
            p.setDescription("Given an array of intervals [start, end], return the minimum number of intervals you must remove to make the remaining intervals non-overlapping.\n\nIntervals that only touch at an endpoint (such as [1,2] and [2,3]) are non-overlapping.");
            p.setDifficulty(Difficulty.MEDIUM);
            p.setTimeLimit(1000);
            p.setMemoryLimit(256);
            p.setConstraints("- 1 <= intervals.length <= 10^5\n- -5 * 10^4 <= start < end <= 5 * 10^4");
            p.setStarterCode("{\"java\": \"class Solution {\\n    public int eraseOverlapIntervals(int[][] intervals) {\\n        // Your code here\\n    }\\n}\", \"python\": \"class Solution:\\n    def eraseOverlapIntervals(self, intervals: List[List[int]]) -> int:\\n        # Your code here\\n        pass\", \"cpp\": \"class Solution {\\npublic:\\n    int eraseOverlapIntervals(vector<vector<int>>& intervals) {\\n        // Your code here\\n    }\\n};\"}");
            p.setTopics(new HashSet<>(Arrays.asList("Arrays", "Intervals", "Greedy", "Sorting")));
            p.setTestCases(Arrays.asList(
                new TestCaseCreateRequest("intervals = [[1,2],[2,3],[3,4],[1,3]]", "1", true, false, "Removing [1,3] leaves all others non-overlapping."),
                new TestCaseCreateRequest("intervals = [[1,2],[1,2],[1,2]]", "2", true, false, null),
                new TestCaseCreateRequest("intervals = [[1,2],[2,3]]", "0", true, false, null),
                new TestCaseCreateRequest("intervals = [[1,100],[11,22],[1,11],[2,12]]", "2", false, true, null)
            ));
            return p;
        });

        // --- Tree BFS (2) ---
        seed(problemService, problemRepository, testCaseRepository, "Binary Tree Right Side View", () -> {
            ProblemCreateRequest p = new ProblemCreateRequest();
            p.setTitle("Binary Tree Right Side View");
            p.setDescription("Given the root of a binary tree, imagine standing on its right side and return the node values visible from top to bottom (the rightmost node at each depth).");
            p.setDifficulty(Difficulty.MEDIUM);
            p.setTimeLimit(1000);
            p.setMemoryLimit(256);
            p.setConstraints("- The number of nodes is in the range [0, 100].\n- -100 <= Node.val <= 100");
            p.setStarterCode("{\"java\": \"class Solution {\\n    public List<Integer> rightSideView(TreeNode root) {\\n        // Your code here\\n    }\\n}\", \"python\": \"class Solution:\\n    def rightSideView(self, root: Optional[TreeNode]) -> List[int]:\\n        # Your code here\\n        pass\", \"cpp\": \"class Solution {\\npublic:\\n    vector<int> rightSideView(TreeNode* root) {\\n        // Your code here\\n    }\\n};\"}");
            p.setTopics(new HashSet<>(Arrays.asList("Trees", "Breadth-First Search")));
            p.setTestCases(Arrays.asList(
                new TestCaseCreateRequest("root = [1,2,3,null,5,null,4]", "[1,3,4]", true, false, null),
                new TestCaseCreateRequest("root = [1,null,3]", "[1,3]", true, false, null),
                new TestCaseCreateRequest("root = []", "[]", false, true, null),
                new TestCaseCreateRequest("root = [1,2,3,4]", "[1,3,4]", false, true, null)
            ));
            return p;
        });

        seed(problemService, problemRepository, testCaseRepository, "Minimum Depth of Binary Tree", () -> {
            ProblemCreateRequest p = new ProblemCreateRequest();
            p.setTitle("Minimum Depth of Binary Tree");
            p.setDescription("Given a binary tree, return its minimum depth — the number of nodes along the shortest path from the root down to the nearest leaf node.");
            p.setDifficulty(Difficulty.EASY);
            p.setTimeLimit(1000);
            p.setMemoryLimit(256);
            p.setConstraints("- The number of nodes is in the range [0, 10^5].\n- -1000 <= Node.val <= 1000");
            p.setStarterCode("{\"java\": \"class Solution {\\n    public int minDepth(TreeNode root) {\\n        // Your code here\\n    }\\n}\", \"python\": \"class Solution:\\n    def minDepth(self, root: Optional[TreeNode]) -> int:\\n        # Your code here\\n        pass\", \"cpp\": \"class Solution {\\npublic:\\n    int minDepth(TreeNode* root) {\\n        // Your code here\\n    }\\n};\"}");
            p.setTopics(new HashSet<>(Arrays.asList("Trees", "Breadth-First Search")));
            p.setTestCases(Arrays.asList(
                new TestCaseCreateRequest("root = [3,9,20,null,null,15,7]", "2", true, false, null),
                new TestCaseCreateRequest("root = [2,null,3,null,4,null,5,null,6]", "5", true, false, null),
                new TestCaseCreateRequest("root = []", "0", false, true, null),
                new TestCaseCreateRequest("root = [1]", "1", false, true, null)
            ));
            return p;
        });

        // --- Greedy (2) ---
        seed(problemService, problemRepository, testCaseRepository, "Jump Game II", () -> {
            ProblemCreateRequest p = new ProblemCreateRequest();
            p.setTitle("Jump Game II");
            p.setDescription("Given a 0-indexed array nums where nums[i] is the maximum jump length from index i, return the minimum number of jumps required to reach the last index. You can assume the last index is always reachable.");
            p.setDifficulty(Difficulty.MEDIUM);
            p.setTimeLimit(1000);
            p.setMemoryLimit(256);
            p.setConstraints("- 1 <= nums.length <= 10^4\n- 0 <= nums[i] <= 1000");
            p.setStarterCode("{\"java\": \"class Solution {\\n    public int jump(int[] nums) {\\n        // Your code here\\n    }\\n}\", \"python\": \"class Solution:\\n    def jump(self, nums: List[int]) -> int:\\n        # Your code here\\n        pass\", \"cpp\": \"class Solution {\\npublic:\\n    int jump(vector<int>& nums) {\\n        // Your code here\\n    }\\n};\"}");
            p.setTopics(new HashSet<>(Arrays.asList("Arrays", "Greedy", "Dynamic Programming")));
            p.setTestCases(Arrays.asList(
                new TestCaseCreateRequest("nums = [2,3,1,1,4]", "2", true, false, "Jump 0 -> 1 -> 4."),
                new TestCaseCreateRequest("nums = [2,3,0,1,4]", "2", true, false, null),
                new TestCaseCreateRequest("nums = [0]", "0", false, true, null),
                new TestCaseCreateRequest("nums = [1,2,1,1,1]", "3", false, true, null)
            ));
            return p;
        });

        seed(problemService, problemRepository, testCaseRepository, "Gas Station", () -> {
            ProblemCreateRequest p = new ProblemCreateRequest();
            p.setTitle("Gas Station");
            p.setDescription("There are n gas stations arranged along a circular route. Station i provides gas[i] fuel and traveling to station (i + 1) % n costs cost[i] fuel.\n\nReturn the unique starting station index if you can complete a full clockwise lap starting with an empty tank, or -1 if impossible.");
            p.setDifficulty(Difficulty.MEDIUM);
            p.setTimeLimit(1000);
            p.setMemoryLimit(256);
            p.setConstraints("- n == gas.length == cost.length\n- 1 <= n <= 10^5\n- 0 <= gas[i], cost[i] <= 10^4");
            p.setStarterCode("{\"java\": \"class Solution {\\n    public int canCompleteCircuit(int[] gas, int[] cost) {\\n        // Your code here\\n    }\\n}\", \"python\": \"class Solution:\\n    def canCompleteCircuit(self, gas: List[int], cost: List[int]) -> int:\\n        # Your code here\\n        pass\", \"cpp\": \"class Solution {\\npublic:\\n    int canCompleteCircuit(vector<int>& gas, vector<int>& cost) {\\n        // Your code here\\n    }\\n};\"}");
            p.setTopics(new HashSet<>(Arrays.asList("Arrays", "Greedy")));
            p.setTestCases(Arrays.asList(
                new TestCaseCreateRequest("gas = [1,2,3,4,5]\ncost = [3,4,5,1,2]", "3", true, false, null),
                new TestCaseCreateRequest("gas = [2,3,4]\ncost = [3,4,3]", "-1", true, false, null),
                new TestCaseCreateRequest("gas = [5,1,2,3,4]\ncost = [4,4,1,5,1]", "4", false, true, null),
                new TestCaseCreateRequest("gas = [2]\ncost = [2]", "0", false, true, null)
            ));
            return p;
        });

        // --- Fast & Slow Pointers (2) ---
        seed(problemService, problemRepository, testCaseRepository, "Find the Duplicate Number", () -> {
            ProblemCreateRequest p = new ProblemCreateRequest();
            p.setTitle("Find the Duplicate Number");
            p.setDescription("Given an array nums of n + 1 integers where every integer lies in [1, n], exactly one value repeats (possibly more than twice).\n\nReturn the duplicate number without modifying nums and using only O(1) extra space (Floyd's tortoise and hare cycle detection).");
            p.setDifficulty(Difficulty.MEDIUM);
            p.setTimeLimit(1000);
            p.setMemoryLimit(256);
            p.setConstraints("- 1 <= n <= 10^5\n- nums.length == n + 1\n- 1 <= nums[i] <= n");
            p.setStarterCode("{\"java\": \"class Solution {\\n    public int findDuplicate(int[] nums) {\\n        // Your code here\\n    }\\n}\", \"python\": \"class Solution:\\n    def findDuplicate(self, nums: List[int]) -> int:\\n        # Your code here\\n        pass\", \"cpp\": \"class Solution {\\npublic:\\n    int findDuplicate(vector<int>& nums) {\\n        // Your code here\\n    }\\n};\"}");
            p.setTopics(new HashSet<>(Arrays.asList("Arrays", "Two Pointers", "Binary Search")));
            p.setTestCases(Arrays.asList(
                new TestCaseCreateRequest("nums = [1,3,4,2,2]", "2", true, false, null),
                new TestCaseCreateRequest("nums = [3,1,3,4,2]", "3", true, false, null),
                new TestCaseCreateRequest("nums = [3,3,3,3,3]", "3", false, true, null),
                new TestCaseCreateRequest("nums = [1,1]", "1", false, true, null)
            ));
            return p;
        });

        seed(problemService, problemRepository, testCaseRepository, "Palindrome Linked List", () -> {
            ProblemCreateRequest p = new ProblemCreateRequest();
            p.setTitle("Palindrome Linked List");
            p.setDescription("Given the head of a singly linked list, return true if the sequence of node values reads the same forward and backward, and false otherwise.\n\nTry doing it in O(n) time and O(1) extra space.");
            p.setDifficulty(Difficulty.EASY);
            p.setTimeLimit(1000);
            p.setMemoryLimit(256);
            p.setConstraints("- The number of nodes is in the range [1, 10^5].\n- 0 <= Node.val <= 9");
            p.setStarterCode("{\"java\": \"class Solution {\\n    public boolean isPalindrome(ListNode head) {\\n        // Your code here\\n    }\\n}\", \"python\": \"class Solution:\\n    def isPalindrome(self, head: Optional[ListNode]) -> bool:\\n        # Your code here\\n        pass\", \"cpp\": \"class Solution {\\npublic:\\n    bool isPalindrome(ListNode* head) {\\n        // Your code here\\n    }\\n};\"}");
            p.setTopics(new HashSet<>(Arrays.asList("Linked List", "Two Pointers")));
            p.setTestCases(Arrays.asList(
                new TestCaseCreateRequest("head = [1,2,2,1]", "true", true, false, null),
                new TestCaseCreateRequest("head = [1,2]", "false", true, false, null),
                new TestCaseCreateRequest("head = [1]", "true", false, true, null),
                new TestCaseCreateRequest("head = [1,2,3,2,1]", "true", false, true, null)
            ));
            return p;
        });

        // --- Dynamic Programming (1) ---
        seed(problemService, problemRepository, testCaseRepository, "Partition Equal Subset Sum", () -> {
            ProblemCreateRequest p = new ProblemCreateRequest();
            p.setTitle("Partition Equal Subset Sum");
            p.setDescription("Given an integer array nums of positive integers, return true if you can partition it into two subsets whose sums are equal, and false otherwise.");
            p.setDifficulty(Difficulty.MEDIUM);
            p.setTimeLimit(1000);
            p.setMemoryLimit(256);
            p.setConstraints("- 1 <= nums.length <= 200\n- 1 <= nums[i] <= 100");
            p.setStarterCode("{\"java\": \"class Solution {\\n    public boolean canPartition(int[] nums) {\\n        // Your code here\\n    }\\n}\", \"python\": \"class Solution:\\n    def canPartition(self, nums: List[int]) -> bool:\\n        # Your code here\\n        pass\", \"cpp\": \"class Solution {\\npublic:\\n    bool canPartition(vector<int>& nums) {\\n        // Your code here\\n    }\\n};\"}");
            p.setTopics(new HashSet<>(Arrays.asList("Arrays", "Dynamic Programming")));
            p.setTestCases(Arrays.asList(
                new TestCaseCreateRequest("nums = [1,5,11,5]", "true", true, false, "Split into [1,5,5] and [11]."),
                new TestCaseCreateRequest("nums = [1,2,3,5]", "false", true, false, null),
                new TestCaseCreateRequest("nums = [2,2,1,1]", "true", false, true, null),
                new TestCaseCreateRequest("nums = [1]", "false", false, true, null)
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
