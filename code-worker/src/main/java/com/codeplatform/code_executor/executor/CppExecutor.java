package com.codeplatform.code_executor.executor;

import com.codeplatform.code_executor.entity.SubmissionStatus;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.file.Path;
import java.nio.file.Paths;

@Component
public class CppExecutor extends AbstractDockerExecutor {

    private static final Logger logger = LoggerFactory.getLogger(CppExecutor.class);

    public static final String SOLUTION_HEADER_PREFIX = "#pragma once\n"
            + "#include <iostream>\n"
            + "#include <vector>\n"
            + "#include <string>\n"
            + "#include <algorithm>\n"
            + "#include <stack>\n"
            + "#include <queue>\n"
            + "#include <deque>\n"
            + "#include <unordered_map>\n"
            + "#include <unordered_set>\n"
            + "#include <map>\n"
            + "#include <set>\n"
            + "#include <climits>\n"
            + "#include <cmath>\n"
            + "#include <numeric>\n"
            + "#include <functional>\n"
            + "#include <sstream>\n"
            + "#include <iomanip>\n"
            + "using namespace std;\n\n"
            + "struct ListNode {\n"
            + "    int val;\n"
            + "    ListNode *next;\n"
            + "    ListNode() : val(0), next(nullptr) {}\n"
            + "    ListNode(int x) : val(x), next(nullptr) {}\n"
            + "    ListNode(int x, ListNode *next) : val(x), next(next) {}\n"
            + "};\n\n"
            + "struct TreeNode {\n"
            + "    int val;\n"
            + "    TreeNode *left;\n"
            + "    TreeNode *right;\n"
            + "    TreeNode() : val(0), left(nullptr), right(nullptr) {}\n"
            + "    TreeNode(int x) : val(x), left(nullptr), right(nullptr) {}\n"
            + "    TreeNode(int x, TreeNode *left, TreeNode *right) : val(x), left(left), right(right) {}\n"
            + "};\n\n";

    @Override
    public String getLanguage() {
        return "cpp";
    }

    @Override
    public String getSourceFileName() {
        return "main.cpp";
    }

    @Override
    public ExecutionResult execute(String code, String filePath, String input) {
        return execute(code, filePath, input, null);
    }

    @Override
    public ExecutionResult execute(String code, String filePath, String input, String problemTitle) {
        return execute(code, filePath, input, problemTitle, null);
    }

    @Override
    public ExecutionResult execute(String code, String filePath, String input, String problemTitle, String leasedContainer) {
        long startTime = System.currentTimeMillis();
        StringBuilder output = new StringBuilder();
        SubmissionStatus status = SubmissionStatus.SUCCESS;

        Path sourceFile = Paths.get(filePath).toAbsolutePath().normalize();
        Path workDir = sourceFile.getParent();
        boolean ownsLease = false;

        try {
            boolean isProblem = DsaProblemType.isProblemMode(problemTitle, code);
            DsaProblemDef problemDef = isProblem ? DsaProblemType.from(problemTitle, code) : null;

            if (isProblem && problemDef == null) {
                status = SubmissionStatus.ERROR;
                output.append("Error: Unsupported problem type: '").append(problemTitle != null ? problemTitle : "unknown")
                      .append("'. Automated harness is not configured for this problem.");
                return new ExecutionResult(output.toString().trim(), status, System.currentTimeMillis() - startTime);
            }

            if (problemDef != null) {
                logger.info("C++ DSA problem mode detected: {}", problemDef);
                Path solutionHeader = workDir.resolve("solution.h");
                java.nio.file.Files.writeString(solutionHeader, SOLUTION_HEADER_PREFIX + code);

                Path mainFile = workDir.resolve("main.cpp");
                String harnessCode = DsaHarnessGenerator.getCppHarness(problemDef);
                java.nio.file.Files.writeString(mainFile, harnessCode);
            }

            logger.info("C++ work dir: {}", workDir);

            // Lease one container if caller didn't already lease one so /tmp/a.out persists for this job
            String activeContainer = leasedContainer;
            if (activeContainer == null) {
                activeContainer = containerManager.acquireContainer(getLanguage());
                ownsLease = true;
            }
            try {
                var compileResult = containerManager.execInContainer(
                        activeContainer, workDir, "g++ -std=c++17 main.cpp -o /tmp/a.out", null, 25);

                if (compileResult.isTimedOut()) {
                    status = SubmissionStatus.TIMEOUT;
                    output.append(compileResult.getOutput());
                } else if (!compileResult.isSuccess()) {
                    status = SubmissionStatus.COMPILATION_ERROR;
                    output.append("Compilation Error:\n").append(compileResult.getOutput());
                } else {
                    var runResult = containerManager.execInContainer(
                            activeContainer, workDir, "/tmp/a.out", input, 10);

                    if (runResult.isTimedOut()) {
                        status = SubmissionStatus.TIMEOUT;
                    } else if (!runResult.isSuccess()) {
                        status = SubmissionStatus.RUNTIME_ERROR;
                    }
                    output.append(runResult.getOutput());
                }
            } finally {
                if (ownsLease) {
                    containerManager.releaseContainer(getLanguage(), activeContainer);
                }
            }
        } catch (IOException | InterruptedException e) {
            if (e instanceof InterruptedException) {
                Thread.currentThread().interrupt();
            }
            logger.error("C++ execution failed", e);
            status = SubmissionStatus.RUNTIME_ERROR;
            output.append("Error executing code: ").append(e.getMessage());
        } finally {
            cleanupWorkDir(workDir);
        }

        return new ExecutionResult(
                output.toString().trim(),
                status,
                System.currentTimeMillis() - startTime
        );
    }
}
