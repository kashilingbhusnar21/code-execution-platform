package com.codeplatform.code_executor.docker;

import com.codeplatform.code_executor.entity.SubmissionStatus;
import com.codeplatform.code_executor.executor.CodeExecutor;
import com.codeplatform.code_executor.executor.CppExecutor;
import com.codeplatform.code_executor.executor.JavaExecutor;
import com.codeplatform.code_executor.executor.PythonExecutor;
import com.codeplatform.code_executor.service.ContainerManagerService;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.test.util.ReflectionTestUtils;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

@Tag("docker")
class DockerSandboxTest {

    @TempDir
    static Path tempDir;

    private static ContainerManagerService containerManager;
    private static JavaExecutor javaExecutor;
    private static PythonExecutor pythonExecutor;
    private static CppExecutor cppExecutor;

    @BeforeAll
    static void setUp() {
        containerManager = new ContainerManagerService();
        ReflectionTestUtils.setField(containerManager, "configuredTempDir", tempDir.toAbsolutePath().toString());
        ReflectionTestUtils.setField(containerManager, "poolSize", 1);
        containerManager.startAllContainers();

        javaExecutor = new JavaExecutor();
        pythonExecutor = new PythonExecutor();
        cppExecutor = new CppExecutor();
        ReflectionTestUtils.setField(javaExecutor, "containerManager", containerManager);
        ReflectionTestUtils.setField(pythonExecutor, "containerManager", containerManager);
        ReflectionTestUtils.setField(cppExecutor, "containerManager", containerManager);
    }

    @AfterAll
    static void tearDown() {
        if (containerManager != null) {
            containerManager.shutdownContainers();
        }
    }

    @Test
    void javaPythonAndCpp_executeRealPrograms() throws IOException {
        CodeExecutor.ExecutionResult javaRes = run(
                javaExecutor,
                "public class Main { public static void main(String[] args) { System.out.println(\"java-ok\"); } }",
                null
        );
        assertEquals(SubmissionStatus.SUCCESS, javaRes.getStatus(), javaRes.getOutput());
        assertEquals("java-ok", javaRes.getOutput());

        CodeExecutor.ExecutionResult pyRes = run(
                pythonExecutor,
                "print('py-' + input())",
                "ok"
        );
        assertEquals(SubmissionStatus.SUCCESS, pyRes.getStatus(), pyRes.getOutput());
        assertEquals("py-ok", pyRes.getOutput());

        CodeExecutor.ExecutionResult cppRes = run(
                cppExecutor,
                "#include <iostream>\nint main(){ std::cout << \"cpp-ok\"; return 0; }",
                null
        );
        assertEquals(SubmissionStatus.SUCCESS, cppRes.getStatus(), cppRes.getOutput());
        assertEquals("cpp-ok", cppRes.getOutput());
    }

    @Test
    void timeoutCap_terminatesRunawayProcess() throws IOException {
        CodeExecutor.ExecutionResult res = run(pythonExecutor, "import time\ntime.sleep(40)", null);
        assertEquals(SubmissionStatus.TIMEOUT, res.getStatus(), res.getOutput());
    }

    @Test
    void pidCap_enforcesPidsLimit() throws IOException {
        String code = """
                import os, signal, time
                pids = []
                limited = False
                try:
                    for _ in range(80):
                        pid = os.fork()
                        if pid == 0:
                            time.sleep(5)
                            os._exit(0)
                        pids.append(pid)
                except OSError:
                    limited = True
                finally:
                    for pid in pids:
                        try:
                            os.kill(pid, signal.SIGKILL)
                        except OSError:
                            pass
                    for pid in pids:
                        try:
                            os.waitpid(pid, 0)
                        except OSError:
                            pass
                print("PID_LIMITED" if limited else f"NO_LIMIT:{len(pids)}")
                """;
        CodeExecutor.ExecutionResult res = run(pythonExecutor, code, null);
        assertEquals(SubmissionStatus.SUCCESS, res.getStatus(), res.getOutput());
        assertEquals("PID_LIMITED", res.getOutput());
    }

    @Test
    void networkNone_blocksOutboundConnections() throws IOException {
        String code = """
                import socket
                try:
                    s = socket.create_connection(("1.1.1.1", 53), timeout=3)
                    s.close()
                    print("NET_OPEN")
                except OSError:
                    print("NET_BLOCKED")
                """;
        CodeExecutor.ExecutionResult res = run(pythonExecutor, code, null);
        assertEquals(SubmissionStatus.SUCCESS, res.getStatus(), res.getOutput());
        assertEquals("NET_BLOCKED", res.getOutput());
    }

    @Test
    void warmPool_doesNotBleedTmpBetweenJobAAndJobB() throws IOException {
        String token = UUID.randomUUID().toString();
        String path = "/tmp/codearena_bleed_" + token + ".txt";

        String jobACode = "open('" + path + "', 'w').write('" + token + "')\nprint('WROTE')";
        CodeExecutor.ExecutionResult jobA = run(pythonExecutor, jobACode, null);
        assertEquals(SubmissionStatus.SUCCESS, jobA.getStatus(), jobA.getOutput());
        assertEquals("WROTE", jobA.getOutput());

        String jobBCode = """
                import os
                p = '%s'
                if os.path.exists(p):
                    data = open(p).read()
                    os.remove(p)
                    print('BLEED:' + data)
                else:
                    print('CLEAN')
                """.formatted(path);
        CodeExecutor.ExecutionResult jobB = run(pythonExecutor, jobBCode, null);
        assertEquals(SubmissionStatus.SUCCESS, jobB.getStatus(), jobB.getOutput());
        assertFalse(jobB.getOutput().contains(token), "Job B read Job A's /tmp file: " + jobB.getOutput());
        assertEquals("CLEAN", jobB.getOutput());
    }

    private static CodeExecutor.ExecutionResult run(CodeExecutor executor, String code, String input)
            throws IOException {
        Path workDir = Files.createDirectories(tempDir.resolve("job_" + UUID.randomUUID()));
        Path source = workDir.resolve(executor.getSourceFileName());
        Files.writeString(source, code);
        return executor.execute(code, source.toString(), input, null);
    }
}
