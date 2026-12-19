package com.codeplatform.code_executor.service;

import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.locks.ReentrantLock;

/**
 * Maintains a pool of warm Docker containers per language and executes code via {@code docker exec}.
 * Avoids the 3–5s cold-start cost of {@code docker run --rm} while isolating concurrent jobs
 * across separate containers in the pool.
 */
@Service
public class ContainerManagerService {

    private static final Logger logger = LoggerFactory.getLogger(ContainerManagerService.class);

    @Value("${worker.temp.dir:}")
    private String configuredTempDir;

    @Value("${worker.pool.size:2}")
    private int poolSize;

    public static Path HOST_TEMP_DIR;
    private static final long COMMAND_TIMEOUT_SECONDS = 30;
    private static final long START_TIMEOUT_SECONDS = 180;

    /** language -> pool of idle container names */
    private final Map<String, BlockingQueue<String>> languagePools = new ConcurrentHashMap<>();

    /** all managed container names across all pools (for shutdown cleanup) */
    private final List<String> allManagedContainers = new ArrayList<>();

    /** language -> image */
    private final Map<String, String> languageToImage = new LinkedHashMap<>();

    /** per-container lock for start/restart */
    private final Map<String, ReentrantLock> containerLocks = new ConcurrentHashMap<>();

    @PostConstruct
    public void startAllContainers() {
        // Initialize temp directory from config or system default
        if (configuredTempDir != null && !configuredTempDir.trim().isEmpty()) {
            HOST_TEMP_DIR = Paths.get(configuredTempDir);
        } else {
            HOST_TEMP_DIR = Paths.get(System.getProperty("java.io.tmpdir"), "code-worker");
        }
        logger.info("Using temp directory: {}", HOST_TEMP_DIR.toAbsolutePath());

        int effectivePoolSize = Math.max(1, poolSize);
        languageToImage.put("java", "eclipse-temurin:17-jdk");
        languageToImage.put("python", "python:3.10");
        languageToImage.put("cpp", "gcc:latest");

        ensureHostTempDir();

        logger.info("Starting warm execution container pool (poolSize={} per language)...", effectivePoolSize);
        for (Map.Entry<String, String> entry : languageToImage.entrySet()) {
            String language = entry.getKey();
            String image = entry.getValue();
            BlockingQueue<String> pool = new LinkedBlockingQueue<>(effectivePoolSize);
            languagePools.put(language, pool);

            for (int i = 1; i <= effectivePoolSize; i++) {
                String containerName = language + "-container-" + i;
                allManagedContainers.add(containerName);
                containerLocks.put(containerName, new ReentrantLock());
                pool.offer(containerName);

                try {
                    ensureContainerInstanceRunning(containerName, image);
                    logger.info("Warm container ready in pool: {} -> {}", language, containerName);
                } catch (Exception e) {
                    logger.error("Failed to start warm container {}: {}", containerName, e.getMessage(), e);
                }
            }
        }
    }

    @PreDestroy
    public void shutdownContainers() {
        logger.info("Shutting down warm execution container pool...");
        for (String containerName : new ArrayList<>(allManagedContainers)) {
            try {
                runDocker(List.of("docker", "stop", containerName), null, 60);
                runDocker(List.of("docker", "rm", "-f", containerName), null, 30);
                logger.info("Removed container: {}", containerName);
            } catch (Exception e) {
                logger.warn("Failed to remove container {}: {}", containerName, e.getMessage());
            }
        }
        allManagedContainers.clear();
        languagePools.clear();
    }

    public int getPoolSize() {
        return Math.max(1, poolSize);
    }

    public Path getHostTempDir() {
        return HOST_TEMP_DIR;
    }

    /**
     * Borrows an idle container from the language pool, executes a single command inside it,
     * and returns the container to the pool.
     */
    public ExecResult exec(String language, Path workDir, String command, String stdin)
            throws IOException, InterruptedException {
        String containerName = acquireContainer(language);
        try {
            return execInContainer(containerName, workDir, command, stdin);
        } finally {
            releaseContainer(language, containerName);
        }
    }

    /**
     * Leases an idle container from the language's BlockingQueue pool (waiting if all are busy)
     * and ensures it is running before returning its name.
     */
    public String acquireContainer(String language) throws IOException, InterruptedException {
        String lang = normalize(language);
        BlockingQueue<String> pool = languagePools.get(lang);
        String image = languageToImage.get(lang);
        if (pool == null || image == null) {
            throw new IllegalArgumentException("No warm container pool configured for language: " + language);
        }

        String containerName = pool.take();
        try {
            ensureContainerInstanceRunning(containerName, image);
            return containerName;
        } catch (Exception e) {
            pool.offer(containerName);
            throw e;
        }
    }

    /**
     * Returns a leased container back to its language pool.
     */
    public void releaseContainer(String language, String containerName) {
        if (containerName == null || containerName.isEmpty()) {
            return;
        }
        String lang = normalize(language);
        BlockingQueue<String> pool = languagePools.get(lang);
        if (pool != null) {
            pool.offer(containerName);
        }
    }

    /**
     * Executes a command inside a specific leased container.
     */
    public ExecResult execInContainer(String containerName, Path workDir, String command, String stdin)
            throws IOException, InterruptedException {
        String workRel = toDockerRelative(workDir);
        List<String> args = List.of(
                "docker", "exec",
                "-i",
                "-w", "/app/" + workRel,
                containerName,
                "sh", "-c",
                command
        );

        logger.info("docker exec [{}]: {}", containerName, String.join(" ", args));
        return runDocker(args, stdin, COMMAND_TIMEOUT_SECONDS);
    }

    /**
     * Verifies that the language has a configured pool and at least one container is healthy.
     */
    public void ensureContainerRunning(String language) throws IOException, InterruptedException {
        String containerName = acquireContainer(language);
        releaseContainer(language, containerName);
    }

    private void ensureContainerInstanceRunning(String containerName, String image)
            throws IOException, InterruptedException {
        ReentrantLock lock = containerLocks.computeIfAbsent(containerName, k -> new ReentrantLock());
        lock.lock();
        try {
            if (isContainerRunning(containerName)) {
                return;
            }

            if (containerExists(containerName)) {
                logger.warn("Container {} exists but is not running — starting it", containerName);
                ExecResult startResult = runDocker(List.of("docker", "start", containerName), null, START_TIMEOUT_SECONDS);
                if (!startResult.isSuccess() || !isContainerRunning(containerName)) {
                    logger.warn("docker start failed for {}, recreating. output={}",
                            containerName, startResult.getOutput());
                    runDocker(List.of("docker", "rm", "-f", containerName), null, 30);
                    createAndStartContainer(containerName, image);
                }
            } else {
                createAndStartContainer(containerName, image);
            }

            if (!isContainerRunning(containerName)) {
                throw new IOException("Failed to start warm container: " + containerName);
            }
        } finally {
            lock.unlock();
        }
    }

    private void createAndStartContainer(String containerName, String image)
            throws IOException, InterruptedException {
        ensureHostTempDir();

        List<String> createArgs = Arrays.asList(
                "docker", "run", "-dit",
                "--name", containerName,
                "--memory=256m",
                "--cpus=1",
                "--pids-limit=50",
                "--network=none",
                "-v", HOST_TEMP_DIR.toAbsolutePath() + ":/app",
                "-w", "/app",
                image,
                "sleep", "infinity"
        );

        logger.info("Creating warm container: {}", String.join(" ", createArgs));
        ExecResult result = runDocker(createArgs, null, START_TIMEOUT_SECONDS);
        if (!result.isSuccess()) {
            logger.warn("Create failed for {}, retrying after rm -f. output={}",
                    containerName, result.getOutput());
            runDocker(List.of("docker", "rm", "-f", containerName), null, 30);
            result = runDocker(createArgs, null, START_TIMEOUT_SECONDS);
            if (!result.isSuccess()) {
                throw new IOException("Unable to create container " + containerName + ": " + result.getOutput());
            }
        }
    }

    private boolean isContainerRunning(String containerName) throws IOException, InterruptedException {
        ExecResult result = runDocker(
                List.of("docker", "inspect", "-f", "{{.State.Running}}", containerName),
                null,
                15
        );
        return result.isSuccess() && result.getOutput().trim().equalsIgnoreCase("true");
    }

    private boolean containerExists(String containerName) throws IOException, InterruptedException {
        ExecResult result = runDocker(
                List.of("docker", "inspect", containerName),
                null,
                15
        );
        return result.isSuccess();
    }

    private void ensureHostTempDir() {
        try {
            Files.createDirectories(HOST_TEMP_DIR);
        } catch (IOException e) {
            logger.warn("Could not create host temp dir {}: {}", HOST_TEMP_DIR, e.getMessage());
        }
    }

    public String toDockerRelative(Path absolutePath) {
        Path base = HOST_TEMP_DIR.toAbsolutePath().normalize();
        Path abs = absolutePath.toAbsolutePath().normalize();
        return base.relativize(abs).toString().replace("\\", "/");
    }

    private ExecResult runDocker(List<String> args, String stdin, long timeoutSeconds)
            throws IOException, InterruptedException {
        ProcessBuilder processBuilder = new ProcessBuilder(args);
        processBuilder.redirectErrorStream(true);

        Process process = processBuilder.start();
        StringBuilder output = new StringBuilder();

        if (stdin != null && !stdin.isEmpty()) {
            try (OutputStream outputStream = process.getOutputStream()) {
                outputStream.write(stdin.getBytes(StandardCharsets.UTF_8));
                if (!stdin.endsWith("\n")) {
                    outputStream.write('\n');
                }
                outputStream.flush();
            }
        } else {
            process.getOutputStream().close();
        }

        try (BufferedReader reader = new BufferedReader(
                new InputStreamReader(process.getInputStream(), StandardCharsets.UTF_8))) {
            String line;
            while ((line = reader.readLine()) != null) {
                output.append(line).append("\n");
            }
        }

        boolean finished = process.waitFor(timeoutSeconds, TimeUnit.SECONDS);
        if (!finished) {
            process.destroyForcibly();
            return ExecResult.timeout(timeoutSeconds);
        }

        return new ExecResult(output.toString(), process.exitValue(), false);
    }

    private static String normalize(String language) {
        if (language == null) {
            return "";
        }
        return language.trim().toLowerCase(Locale.ROOT);
    }

    public static class ExecResult {
        private final String output;
        private final int exitCode;
        private final boolean timedOut;

        ExecResult(String output, int exitCode, boolean timedOut) {
            this.output = output;
            this.exitCode = exitCode;
            this.timedOut = timedOut;
        }

        static ExecResult timeout(long seconds) {
            return new ExecResult(
                    "Error: Execution timeout after " + seconds + " seconds",
                    -1,
                    true
            );
        }

        public String getOutput() {
            return output == null ? "" : output;
        }

        public int getExitCode() {
            return exitCode;
        }

        public boolean isTimedOut() {
            return timedOut;
        }

        public boolean isSuccess() {
            return !timedOut && exitCode == 0;
        }
    }
}
