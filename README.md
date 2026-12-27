# CodeArena — Distributed Code Execution, DSA Evaluation & Career Learning Platform

[![Java](https://img.shields.io/badge/Java-17%2F21-ED8B00?style=for-the-badge&logo=openjdk&logoColor=white)](https://openjdk.org/)
[![Spring Boot](https://img.shields.io/badge/Spring_Boot-3.x-6DB33F?style=for-the-badge&logo=spring-boot&logoColor=white)](https://spring.io/projects/spring-boot)
[![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Docker](https://img.shields.io/badge/Docker-Sandboxed-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://www.docker.com/)
[![RabbitMQ](https://img.shields.io/badge/RabbitMQ-AMQP_Broker-FF6600?style=for-the-badge&logo=rabbitmq&logoColor=white)](https://www.rabbitmq.com/)
[![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1?style=for-the-badge&logo=mysql&logoColor=white)](https://www.mysql.com/)
[![AWS S3](https://img.shields.io/badge/AWS_S3-Object_Storage-569A31?style=for-the-badge&logo=amazon-s3&logoColor=white)](https://aws.amazon.com/s3/)
[![Vite](https://img.shields.io/badge/Vite-5.0-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)

---

## 1. Project Title & Overview

**CodeArena** is a production-grade, distributed developer learning and automated code evaluation platform. It unites an asynchronous **LeetCode-style Online Judge** with an interactive, milestone-driven **Career Learning Platform**.

Developers can solve curated Data Structures & Algorithms (DSA) problems across **Java, Python, and C++**, evaluate untrusted code in hardened **Docker execution sandboxes**, test custom input in an ad-hoc playground, and follow dual structured engineering career tracks (**Java Backend Developer** and **Java Full Stack Developer**) with interactive roadmaps and Markdown lessons.

The backend is built as an asynchronous **Microservices Architecture**:
- **`code-api`**: Public REST API gateway and orchestrator handling JWT authentication, problem catalogs, submission state management, career curricula, and progress tracking.
- **`code-worker`**: A dedicated headless worker service consuming execution jobs via **RabbitMQ**, orchestrating warm Docker containers with OS-level resource limits, generating language-specific test harnesses, and performing automated output normalization.
- **`frontend`**: A modern React 18 single-page application powered by Vite, Tailwind CSS, Monaco Editor, and client-side Markdown rendering.

---

## 2. Project Goals & Key Features

### Key Platform Capabilities

- **Asynchronous Microservices Pipeline**: Decouples web ingestion from CPU-intensive code execution via RabbitMQ message queues (`code.submission.queue` and `code.result.queue`), keeping API response latency under 50ms and preventing web thread exhaustion during traffic spikes.
- **Sub-Second Execution via Warm Docker Containers**: Pre-warms language-specific containers (`eclipse-temurin:17-jdk`, `python:3.10`, `gcc:latest`) on worker startup. Commands are dispatched via `docker exec`, bypassing the 3–5 second container initialization penalty of traditional `docker run --rm`.
- **Hardened Multi-Layer Sandbox Security**:
  - Air-gapped network isolation (`--network=none`) blocking all inbound/outbound socket calls, cryptomining, and SSRF.
  - Process table quota (`--pids-limit=50`) mitigating fork-bomb denial-of-service exploits.
  - Memory ceilings (`--memory=256m`) and CPU caps (`--cpus=1`) preventing host resource starvation.
  - Process execution timeouts (30s) forcibly destroying runaway processes.
  - Ephemeral namespaced filesystem mounting (`/app/{userId}_{timestamp}`) cleaned up in a `finally` block after each run.
- **LeetCode-Style Dynamic Test Harnessing**:
  - Automatically wraps user `class Solution` implementations with synthetic drivers (`Main.java`, `main.py`, `solution.h` + `main.cpp`).
  - Supports automated input deserialization for arrays, matrices, linked lists (`ListNode`), binary trees (`TreeNode`), and target primitives across multiple problem archetypes.
- **Robust Output Normalization & Early-Exit Evaluation**:
  - Tolerates CRLF/LF line ending differences, surrounding whitespace, array bracket spacing, string quote variations, and boolean casing.
  - Supports unordered integer pairs for problems like Two Sum and multi-alternative outputs (`|`).
  - Aborts subsequent test case execution immediately upon the first failure (`WRONG_ANSWER`, `TIME_LIMIT_EXCEEDED`, `RUNTIME_ERROR`) to conserve compute resources.
- **Dual-Track Career Learning Platform**:
  - **Java Backend Developer Track**: 12 structured phases, 40 core topics (Java fundamentals, JVM internals, concurrency, SQL, JDBC, Spring Boot, microservices).
  - **Java Full Stack Developer Track**: 14 structured phases, 98 curated lessons (complete backend track + HTML5, CSS3, ES6+ JavaScript, React 18, full-stack integration).
  - Client-side Markdown rendering via Vite raw glob imports, reading-time estimates, total learning effort metrics, and persistent student progress tracking.
- **Dual-Tier Storage Segregation**:
  - Structured metadata, user streaks, problem definitions, test cases, and progress persisted in **MySQL 8.0**.
  - Immutable source code snapshots stored as durable object blobs in **AWS S3**.
- **Interactive Developer UI**: Monaco Editor with multi-language starter templates, real-time solved vs. attempting metrics, difficulty tags (Easy, Medium, Hard), collapsible roadmap banners, and animated roadmap timeline overlays.

---

## 3. Technology Stack

| Domain | Technology | Version | Purpose in CodeArena |
| :--- | :--- | :--- | :--- |
| **Frontend Framework** | React | 18.2.0 | Reactive component architecture, SPA routing, state management |
| **Frontend Bundler** | Vite | 5.0.8 | Fast HMR dev server and optimized production assets |
| **Code Editor** | Monaco Editor | 4.7.0 (`@monaco-editor/react`) | In-browser VS Code editing experience, syntax highlighting |
| **Styling & Design** | Tailwind CSS | 4.3.3 | Dark-themed glassmorphic UI, responsive utility styling |
| **Routing** | React Router | 6.30.6 | Client-side routing, protected navigation guards |
| **HTTP Client** | Axios | 1.6.0 | REST communication with Bearer token request interceptors |
| **API Backend** | Java / Spring Boot | Java 17 / Spring Boot 3.x | REST API Gateway, JPA repositories, security filter chain |
| **Compute Worker** | Java / Spring Boot | Java 17 / Spring Boot 3.x | Headless worker (`web-application-type=none`), container manager |
| **Security & Auth** | Spring Security & JJWT | JJWT 0.11.5 | Stateless JWT generation and verification, BCrypt password hashing |
| **Message Broker** | RabbitMQ | 3.x (Management) | AMQP topic exchange, asynchronous task queuing and result routing |
| **Relational Database** | MySQL | 8.0+ | Relational persistence (users, problems, test cases, submissions, roadmaps) |
| **Object Storage** | AWS S3 SDK | 2.21.1 (AWS SDK v2) | Durable code snapshot archival, presigned upload URL generation |
| **Sandbox Sandboxing** | Docker Engine | 20.10+ | Containerized language environments (`Temurin 17`, `Python 3.10`, `GCC`) |

---

## 4. High-Level System Architecture

The following diagram illustrates the overall CodeArena ecosystem across the Presentation, API Gateway, Messaging, Compute Worker, Sandbox, and Persistence layers:

```mermaid
flowchart TD
    subgraph PresentationLayer["1. Presentation Layer (Frontend)"]
        Browser["User Browser"]
        ReactApp["React 18 SPA (Vite :3000)"]
        Monaco["Monaco Code Editor"]
        RoadmapUI["Career Roadmaps & Topic Reader"]
        Browser --> ReactApp
        ReactApp --> Monaco
        ReactApp --> RoadmapUI
    end

    subgraph APILayer["2. API Gateway & Business Layer (code-api :8080)"]
        Security["Spring Security (Stateless JWT Filter)"]
        AuthCtrl["AuthController (/auth/*)"]
        ProblemCtrl["ProblemController (/api/problems/*)"]
        CodeCtrl["CodeExecutionController (/api/code/*)"]
        LearnCtrl["LearningController (/api/learning/*)"]
        S3Ctrl["S3Controller (/api/s3/*)"]
        
        Producer["RabbitMQProducerService"]
        Consumer["RabbitMQResultConsumerService"]
        StreakSvc["User Progress & Streak Engine"]

        ReactApp -- "REST / JWT (Bearer)" --> Security
        Security --> AuthCtrl
        Security --> ProblemCtrl
        Security --> CodeCtrl
        Security --> LearnCtrl
        Security --> S3Ctrl

        CodeCtrl --> Producer
        Consumer --> StreakSvc
    end

    subgraph MessagingLayer["3. Messaging Infrastructure (RabbitMQ :5672)"]
        Exchange["Topic Exchange: code.exchange"]
        SubQueue["Queue: code.submission.queue\n(Routing Key: code.submission)"]
        ResQueue["Queue: code.result.queue\n(Routing Key: code.result)"]

        Producer -- "Publish CodeSubmissionMessage" --> Exchange
        Exchange --> SubQueue
        ResQueue --> Consumer
    end

    subgraph ComputeLayer["4. Compute & Execution Layer (code-worker Headless)"]
        WorkerListener["RabbitMQConsumerService (@RabbitListener)"]
        ExecService["CodeExecutionService"]
        ContainerMgr["ContainerManagerService (Warm Containers)"]
        HarnessGen["DsaHarnessGenerator & Archetype Registry"]
        Normalizer["OutputNormalizer (Grading Engine)"]
        WorkerProducer["Worker RabbitMQProducerService"]

        SubQueue -- "Consume Task" --> WorkerListener
        WorkerListener --> ExecService
        ExecService --> HarnessGen
        ExecService --> ContainerMgr
        ExecService --> Normalizer
        ExecService --> WorkerProducer
        WorkerProducer -- "Publish CodeResultMessage" --> ResQueue
    end

    subgraph SandboxLayer["5. Hardened Execution Sandbox (Docker)"]
        JavaBox["java-container\n(eclipse-temurin:17-jdk)"]
        PyBox["python-container\n(python:3.10)"]
        CppBox["cpp-container\n(gcc:latest)"]

        ContainerMgr -- "docker exec (-w /app/{subId})" --> JavaBox
        ContainerMgr -- "docker exec (-w /app/{subId})" --> PyBox
        ContainerMgr -- "docker exec (-w /app/{subId})" --> CppBox
    end

    subgraph PersistenceLayer["6. Database & Storage Infrastructure"]
        MySQL[(MySQL 8.0 Database)]
        S3Bucket[(AWS S3 Object Storage)]
        ViteGlob["Frontend Client Markdown Files\n(/src/content/tracks/**/*.md)"]

        AuthCtrl --> MySQL
        ProblemCtrl --> MySQL
        CodeCtrl --> MySQL
        LearnCtrl --> MySQL
        Consumer --> MySQL
        CodeCtrl -- "Store / Fetch Code" --> S3Bucket
        RoadmapUI -- "Eager import.meta.glob" --> ViteGlob
    end
```

![System Architecture](diagrams/01-system-architecture.png)

---

## 5. Project Directory Structure

```
code-execution-microservices-test/
├── frontend/                                   # React 18 + Vite Frontend Application
│   ├── src/
│   │   ├── components/                         # Shared UI Components
│   │   │   ├── AuthModal.jsx                   # Popup authentication modal
│   │   │   ├── CareerRoadmapBanner.jsx         # Direct-access roadmap card on DSA page
│   │   │   ├── CodeEditor.jsx                  # Monaco code editor wrapper
│   │   │   ├── DsaProgressCard.jsx             # Solved vs Attempting progress widget
│   │   │   ├── HistoryPanel.jsx                # Submission log history modal
│   │   │   ├── MarkdownViewer.jsx              # Lesson Markdown renderer
│   │   │   ├── Navbar.jsx                      # Navigation header with auth controls
│   │   │   ├── OutputConsole.jsx               # Execution console & verdict panel
│   │   │   ├── ProblemStatement.jsx            # DSA problem prompt & sample cases
│   │   │   └── RoadmapOverlay.jsx              # Full-screen animated 14-phase roadmap
│   │   ├── content/                            # Curriculum Markdown Files
│   │   │   └── tracks/
│   │   │       ├── java-backend/               # Java Backend lessons (legacy subset)
│   │   │       └── java-fullstack/             # Complete 14-phase curriculum (~98 lessons)
│   │   │           ├── 01-foundations/ ... 14-capstone/
│   │   ├── pages/                              # Page Views
│   │   │   ├── CareerTracksPage.jsx            # /learning — Available career tracks
│   │   │   ├── EditorPage.jsx                  # /editor — Standalone playground editor
│   │   │   ├── LoginPage.jsx                   # /login — User registration and login
│   │   │   ├── ProblemDetailPage.jsx           # /problems/:id — Split-screen problem solver
│   │   │   ├── ProblemListPage.jsx             # /problems — DSA problem catalog & filters
│   │   │   ├── TopicReaderPage.jsx             # /learning/:track/:topic — Lesson reader
│   │   │   └── TrackRoadmapPage.jsx            # /learning/:track — Phase roadmap view
│   │   ├── routes/
│   │   │   └── ProtectedRoute.jsx              # Route auth gate
│   │   ├── services/
│   │   │   └── api.js                          # Axios HTTP service with Bearer interceptor
│   │   ├── utils/
│   │   │   ├── contentLoader.js                # Vite glob Markdown lesson importer
│   │   │   └── starterCodeTemplates.js         # Default starter code per language
│   │   ├── App.jsx                             # Root router & route definitions
│   │   ├── index.css                           # Tailwind utilities and keyframe animations
│   │   └── main.jsx                            # React application entry point
│   ├── package.json                            # Frontend dependencies & npm scripts
│   └── vite.config.js                          # Vite configuration & backend proxy (/api, /auth)
│
├── code-api/                                   # Spring Boot API Gateway (Port 8080)
│   ├── src/main/java/com/codeplatform/code_executor/
│   │   ├── CodeExecutorApplication.java        # Spring Boot entry point
│   │   ├── config/
│   │   │   ├── Batch4To6Seeder.java            # DSA problems seeder batch (Problems 41-70)
│   │   │   ├── Batch7To10Seeder.java           # DSA problems seeder batch (Problems 71-100+)
│   │   │   ├── DataSeeder.java                 # Initial DSA problems & test cases seeder
│   │   │   └── RabbitMQConfig.java             # Exchange, queues, and routing keys definition
│   │   ├── controller/
│   │   │   ├── AuthController.java             # /auth/register, /auth/login, /auth/me
│   │   │   ├── CodeExecutionController.java    # /api/code/run, /submit, /status, /history
│   │   │   ├── ProblemController.java          # /api/problems CRUD, filtering, /progress
│   │   │   └── S3Controller.java               # /api/s3/presigned-url
│   │   ├── dto/                                # Request & response DTOs
│   │   ├── entity/                             # JPA Entities (User, Problem, Topic, TestCase, Submission)
│   │   ├── exception/                          # Global exception handler
│   │   ├── learning/                           # Career Learning Platform Module
│   │   │   ├── config/LearningDataSeeder.java  # Idempotent manifest seeder (JSON to MySQL)
│   │   │   ├── controller/LearningController.java # /api/learning/tracks, /topics, /progress
│   │   │   ├── dto/                            # Career path & progress DTOs
│   │   │   ├── entity/                         # CareerPath, RoadmapPhase, LearningTopic, UserTopicProgress
│   │   │   ├── repository/                     # Learning JPA repositories
│   │   │   └── service/LearningService.java    # Roadmap assembly & progress calculation logic
│   │   ├── repository/                         # Problem, Submission, User JPA repositories
│   │   ├── security/                           # JwtFilter, JwtUtil, SecurityConfig (BCrypt)
│   │   └── service/                            # AuthService, CodeExecutionService, ProblemService,
│   │                                           # RabbitMQProducerService, RabbitMQResultConsumerService, S3Service
│   ├── src/main/resources/
│   │   ├── application.properties              # DB, RabbitMQ, S3, and JWT configuration
│   │   └── learning/                           # Canonical Curriculum Manifests
│   │       ├── content-manifest-backend.json   # 12-phase Java Backend manifest
│   │       └── content-manifest-fullstack.json # 14-phase Java Full Stack manifest
│   └── pom.xml                                 # Maven dependencies and build configuration
│
├── code-worker/                                # Headless Code Execution Worker (No HTTP)
│   ├── src/main/java/com/codeplatform/code_executor/
│   │   ├── CodeExecutorApplication.java        # Worker entry point
│   │   ├── config/RabbitMQConfig.java          # AMQP queue configuration
│   │   ├── dto/                                # Task & Result message DTOs
│   │   ├── entity/SubmissionStatus.java        # Status enums (ACCEPTED, WRONG_ANSWER, etc.)
│   │   ├── executor/                           # Multi-Language Execution Engine
│   │   │   ├── AbstractDockerExecutor.java     # Base class for docker exec execution
│   │   │   ├── CodeExecutor.java               # Execution strategy interface
│   │   │   ├── CppExecutor.java                # G++ compilation & runner
│   │   │   ├── DsaArchetype.java               # 30+ DSA method signature archetypes
│   │   │   ├── DsaHarnessGenerator.java        # Driver synthesizer for Solution classes
│   │   │   ├── DsaProblemDef.java              # Problem definition metadata
│   │   │   ├── DsaProblemRegistry.java         # Registry mapping titles to archetypes
│   │   │   ├── DsaProblemType.java             # Problem type classifier
│   │   │   ├── ExecutorRegistry.java           # Dynamic language executor lookup
│   │   │   ├── JavaExecutor.java               # Javac compilation & runner
│   │   │   ├── OutputNormalizer.java           # Flexible test output comparator
│   │   │   └── PythonExecutor.java             # Python runner with typing imports
│   │   └── service/
│   │       ├── CodeExecutionService.java       # Grading loop & test-case evaluation
│   │       ├── ContainerManagerService.java    # Warm Docker container lifecycle & exec
│   │       ├── RabbitMQConsumerService.java    # AMQP listener for code submissions
│   │       └── RabbitMQProducerService.java    # Sends CodeResultMessage back to API
│   ├── src/main/resources/
│   │   └── application.properties              # RabbitMQ connection & worker temp dir
│   └── pom.xml                                 # Worker dependencies
│
├── backend/                                    # Legacy standalone configuration (reference only)
│   └── src/main/resources/application.properties
├── .env.example                                # Environment variable template
├── .gitignore                                  # Git ignore rules
├── presentation.md                             # Academic project presentation overview
└── README.md                                   # Root project documentation (this file)
```

---

## 6. Module-by-Module Explanation

### 6.1 Core API Gateway (`code-api`)
- Runs as an HTTP service on port `8080`.
- Implements stateless security with a custom `JwtFilter` extending Spring's `OncePerRequestFilter`.
- Exposes REST endpoints for user authentication, DSA problem catalogs, code submission ingestion, and career roadmap browsing.
- Decouples submission persistence from execution: writes a `PENDING` submission row to MySQL and immediately pushes a `CodeSubmissionMessage` onto RabbitMQ.
- Runs `RabbitMQResultConsumerService` on `code.result.queue` to asynchronously record verdicts in MySQL and update user streaks.

### 6.2 Compute Engine Worker (`code-worker`)
- Runs in headless non-web mode (`spring.main.web-application-type=none`) without an HTTP servlet container or direct database connection.
- Listens to `code.submission.queue` via Spring AMQP `@RabbitListener`.
- Manages pre-warmed long-running Docker containers (`java-container`, `python-container`, `cpp-container`) running `sleep infinity`.
- Mounts an ephemeral host directory (default `{java.io.tmpdir}/code-worker`) into `/app` across all containers.
- Generates language-specific harness files (`Main.java`, `main.py`, `solution.h`) for LeetCode-style submissions, invokes commands inside containers using `docker exec`, runs test cases sequentially, checks results using `OutputNormalizer`, and publishes `CodeResultMessage` to `code.result.queue`.

### 6.3 DSA Problem Library & Online Judge
- Curates 100+ DSA problems categorized into standard topics (Arrays, Strings, Linked Lists, Trees, Dynamic Programming, Two Pointers, Binary Search).
- Each problem maintains difficulty levels (`EASY`, `MEDIUM`, `HARD`), time/memory limits, constraint definitions, JSON starter templates, and public sample vs. hidden test cases.
- Tracks user solving metrics: total solved count, difficulty breakdown, attempting count, and consecutive daily streak calculations.

### 6.4 Career Learning Platform
- Provides two distinct, non-overlapping learning pathways:
  1. **Java Backend Developer**: Focuses on deep Java language mastery, JVM architecture, multithreading, relational databases, SQL mastery, JDBC, clean testing, Spring Boot, REST, and security.
  2. **Java Full Stack Developer**: Expands the backend curriculum with modern frontend technologies including HTML5, CSS3, modern JavaScript (ES6+), React 18, component architecture, state management, full-stack API integration, and capstone deployment.
- Canonical track specifications are defined in JSON manifests (`content-manifest-backend.json` and `content-manifest-fullstack.json`).
- Automatically seeded into MySQL tables (`career_paths`, `roadmap_phases`, `learning_topics`) upon application startup via `LearningDataSeeder`.
- Markdown lessons are authored under `frontend/src/content/tracks/` and loaded dynamically on the client side using Vite's `import.meta.glob`.
- Individual topic progress (`NOT_STARTED`, `IN_PROGRESS`, `COMPLETED`), quiz scores, and timestamps are recorded in `user_topic_progress`.

---

## 7. Detailed Module Flow Diagrams

### Module A: DSA Problem Library & Question-Solving Flow

The following sequence diagram illustrates how a user discovers problems, reviews test cases, runs exploratory code, and submits solutions for grading:

```mermaid
sequenceDiagram
    autonumber
    actor User as Developer / Student
    participant UI as React Frontend (Monaco)
    participant API as code-api (:8080)
    participant DB as MySQL Database
    participant MQ as RabbitMQ Broker
    participant Worker as code-worker

    Note over User, UI: 1. Problem Browsing & Discovery
    User->>UI: Navigate to /problems
    UI->>API: GET /api/problems (with filters / search)
    API->>DB: Query problems & topics
    DB-->>API: Return problem list
    UI->>API: GET /api/problems/progress (JWT)
    API->>DB: Calculate solved, attempting, streak
    DB-->>API: Return progress metrics
    API-->>UI: Display catalog & progress summary

    Note over User, UI: 2. Problem Detail & Code Editing
    User->>UI: Select Problem (e.g. "Two Sum")
    UI->>API: GET /api/problems/{id}
    API->>DB: Load problem details & sample test cases
    DB-->>API: Problem entity & sample cases
    API-->>UI: Render statement, constraints, samples & Monaco template

    Note over User, Worker: 3. Ad-Hoc Execution (Run Code)
    User->>UI: Enter solution & click "Run Code"
    UI->>API: POST /api/code/run { code, language, input, problemId }
    API->>DB: Save Submission (status = PENDING)
    API->>MQ: Publish CodeSubmissionMessage (mode = "RUN")
    API-->>UI: HTTP 200 OK { submissionId, status: "PENDING" }
    
    MQ->>Worker: Consume from code.submission.queue
    Worker->>Worker: Execute in warm container with custom input
    Worker->>MQ: Publish CodeResultMessage (status = SUCCESS / ERROR)
    
    loop Poll Every 2 Seconds
        UI->>API: GET /api/code/status/{submissionId}
        API->>DB: Query submission verdict
        alt Still Pending
            API-->>UI: { status: "PENDING" }
        else Execution Finished
            API-->>UI: { status: "SUCCESS", output: "..." }
        end
    end

    Note over User, Worker: 4. Formal Submission & Grading
    User->>UI: Click "Submit Solution"
    UI->>API: POST /api/code/submit { code, language, problemId }
    API->>DB: Load ALL test cases (sample + hidden)
    API->>DB: Save Submission (status = PENDING, totalCount = N)
    API->>MQ: Publish CodeSubmissionMessage (mode = "SUBMIT", testCases)
    API-->>UI: HTTP 200 OK { submissionId, status: "PENDING" }

    MQ->>Worker: Consume submission job
    Worker->>Worker: Generate harness & grade test cases sequentially
    Worker->>MQ: Publish CodeResultMessage (ACCEPTED / WRONG_ANSWER, passedCount)
    MQ->>API: Consume from code.result.queue
    API->>DB: Update submission record
    opt If Verdict == ACCEPTED
        API->>DB: Increment user daily streak & update lastSubmissionDate
    end

    UI->>API: GET /api/code/status/{submissionId}
    API-->>UI: Final verdict, passed test counts, and execution metrics
```

![DSA Problem Flow](diagrams/02-dsa-flow.png)

---

### Module B: Code Execution & Sandbox Evaluation System

The diagram below details the execution lifecycle from RabbitMQ task consumption to warm container execution, output normalization, and result persistence:

```mermaid
flowchart TD
    subgraph Ingestion["API Submission Ingestion"]
        Req["HTTP POST /api/code/submit"] --> Validate{"Valid Request & Auth?"}
        Validate -- No --> ErrResp["Return HTTP 400 Bad Request"]
        Validate -- Yes --> LoadTests["Load Test Cases from MySQL"]
        LoadTests --> SavePending["Save Submission record (status = PENDING)"]
        SavePending --> PubQueue["Publish CodeSubmissionMessage to RabbitMQ"]
        PubQueue --> ImmResp["Return HTTP 200 OK (submissionId, PENDING)"]
    end

    subgraph WorkerProcessing["Worker Task Lifecycle (code-worker)"]
        SubQueue2["code.submission.queue"] --> Listen["RabbitMQConsumerService.receiveSubmission()"]
        Listen --> ExecSvc["CodeExecutionService.evaluateSubmission()"]
        
        ExecSvc --> MkDir["Create ephemeral folder:\n{tempDir}/sub_{userId}_{subId}_{timestamp}"]
        ExecSvc --> DetectHarness{"Is LeetCode Solution Class?"}
        
        DetectHarness -- Yes --> GenHarness["DsaHarnessGenerator:\nWrite Solution.java + Main.java\n(or solution.py + main.py / solution.h + main.cpp)"]
        DetectHarness -- No --> WriteRaw["Write raw user code to Main file"]

        GenHarness --> EnsureWarm["ContainerManagerService.ensureContainerRunning(lang)"]
        WriteRaw --> EnsureWarm

        EnsureWarm --> CompileCheck{"Language Requires Compilation?"}
        CompileCheck -- "Java / C++" --> ExecCompile["docker exec container javac / g++"]
        ExecCompile -- "Compile Failed" --> RetCE["Emit COMPILE_ERROR verdict"]
        
        CompileCheck -- "Python (No Compile)" --> GradeLoop
        ExecCompile -- "Compile Succeeded" --> GradeLoop

        subgraph GradeLoop["Sequential Test Case Grading"]
            TC1["Execute Test Case i with docker exec"]
            TC1 --> TCComp{"Output matches Expected?\n(OutputNormalizer.matches)"}
            TCComp -- No / Runtime Err / Timeout --> EarlyExit["Record Failure (WA / TLE / RE)\nEarly Exit Loop"]
            TCComp -- Yes --> IncPass["Increment passedCount"]
            IncPass --> NextTC{"More Test Cases?"}
            NextTC -- Yes --> TC1
            NextTC -- No --> AllPassed["All Test Cases Passed\nVerdict = ACCEPTED"]
        end

        RetCE --> CleanUp["finally: Delete ephemeral workspace folder"]
        EarlyExit --> CleanUp
        AllPassed --> CleanUp
        CleanUp --> PubResult["Publish CodeResultMessage to code.result.queue"]
    end

    subgraph ResultConsumption["Result Consumption & State Update"]
        PubResult --> ResQueue2["code.result.queue"]
        ResQueue2 --> ConsResult["RabbitMQResultConsumerService.handleCodeResult()"]
        ConsResult --> UpdateDB["Update MySQL submissions row:\nstatus, output, executionTime, passedCount, errorDetails"]
        UpdateDB --> StreakCheck{"Verdict == ACCEPTED?"}
        StreakCheck -- Yes --> UpdateStreak["Update user streak_count & last_submission_date in MySQL"]
        StreakCheck -- No --> Done["Completed"]
        UpdateStreak --> Done
    end
```

![Execution Lifecycle](diagrams/03-execution-lifecycle.png)

---

### Module C: Career Learning Platform Architecture & Flow

The Career Learning Platform functions as a standalone developer education ecosystem with distinct tracks, structured roadmaps, and local Markdown content rendering:

```mermaid
flowchart TD
    subgraph ContentAuthoring["Curriculum Definition & Storage"]
        FSManifest["Canonical Manifest (Full Stack):\ncontent-manifest-fullstack.json\n(14 Phases, 98 Topics)"]
        BEManifest["Canonical Manifest (Backend):\ncontent-manifest-backend.json\n(12 Phases, 40 Topics)"]
        MDContent["Markdown Lesson Files on Disk:\nfrontend/src/content/tracks/java-fullstack/**/*.md"]
    end

    subgraph Seeding["Server Boot Initialization (code-api)"]
        Seeder["LearningDataSeeder (CommandLineRunner)"]
        FSManifest --> Seeder
        BEManifest --> Seeder
        Seeder -- "Idempotent Upsert" --> CPTable["career_paths table"]
        Seeder -- "Idempotent Upsert" --> RPTable["roadmap_phases table"]
        Seeder -- "Idempotent Upsert" --> LTTable["learning_topics table"]
    end

    subgraph FrontendNavigation["Student Navigation Workflow"]
        TracksPage["/learning (CareerTracksPage)"]
        RoadmapPage["/learning/:trackSlug (TrackRoadmapPage)"]
        Overlay["RoadmapOverlay (14-Phase Animated Journey)"]
        ReaderPage["/learning/:trackSlug/:topicSlug (TopicReaderPage)"]

        TracksPage -- "Select Track" --> RoadmapPage
        RoadmapPage -- "Click 'Explore Roadmap'" --> Overlay
        RoadmapPage -- "Select Topic" --> ReaderPage
    end

    subgraph ClientLoading["Content Loading & Progress Lifecycle"]
        ViteGlob["contentLoader.js (import.meta.glob eager raw)"]
        MDContent --> ViteGlob
        ViteGlob --> ReaderPage

        ReaderPage -- "GET /api/learning/topics/{slug}" --> LearnAPI["LearningController"]
        LearnAPI --> LTTable
        LearnAPI -- "Fetch User Progress" --> UTPTable["user_topic_progress table"]
        
        ReaderPage -- "Click 'Mark as Completed'" --> PostProg["POST /api/learning/topics/{slug}/progress"]
        PostProg --> SaveProg["Update user_topic_progress in MySQL\n(status = COMPLETED, completedAt)"]
        SaveProg --> UTPTable
    end
```

![Career Learning Platform](diagrams/04-career-learning.png)

---

### Module D: Authentication & Authorization Lifecycle

CodeArena uses stateless JWT authentication with token storage in browser `localStorage`. Below is the complete registration, login, and request authorization sequence:

```mermaid
sequenceDiagram
    autonumber
    actor Client as User Browser
    participant UI as React Frontend
    participant Filter as JwtFilter (OncePerRequestFilter)
    participant AuthCtrl as AuthController
    participant AuthSvc as AuthService
    participant UserRepo as UserRepository
    participant DB as MySQL Database

    Note over Client, DB: Registration Flow
    Client->>UI: Enter username, email, password
    UI->>AuthCtrl: POST /auth/register { username, email, password }
    AuthCtrl->>AuthSvc: register(username, email, password)
    AuthSvc->>UserRepo: findByEmail(email)
    alt Email Already Registered
        UserRepo-->>AuthSvc: User exists
        AuthSvc-->>UI: HTTP 400 "Email already registered"
    else New Registration
        AuthSvc->>AuthSvc: Hash password with BCryptPasswordEncoder
        AuthSvc->>UserRepo: save(new User)
        UserRepo->>DB: INSERT INTO users
        AuthSvc->>AuthSvc: Generate JWT (subject: email, claim: userId)
        AuthSvc-->>UI: HTTP 200 { token, userId, username, email }
        UI->>UI: Save token & user to localStorage
    end

    Note over Client, DB: Login Flow
    Client->>UI: Enter email & password
    UI->>AuthCtrl: POST /auth/login { email, password }
    AuthCtrl->>AuthSvc: login(email, password)
    AuthSvc->>UserRepo: findByEmail(email)
    AuthSvc->>AuthSvc: Verify password via passwordEncoder.matches()
    alt Password Mismatch
        AuthSvc-->>UI: HTTP 401 "Invalid email or password"
    else Verification Success
        AuthSvc->>AuthSvc: Generate signed JWT token
        AuthSvc-->>UI: HTTP 200 { token, userId, username, email }
        UI->>UI: Save token in localStorage & redirect to /learning
    end

    Note over Client, DB: Authenticated Request to Protected Endpoint
    UI->>Filter: GET /api/code/history (Header: Authorization: Bearer <token>)
    Filter->>Filter: Check header format (starts with "Bearer ")
    alt No Token or Invalid Format
        Filter-->>UI: HTTP 401 Unauthorized
    else Valid Token
        Filter->>Filter: jwtUtil.validateToken(token)
        Filter->>Filter: Extract userId & email from claims
        Filter->>Filter: Create UsernamePasswordAuthenticationToken
        Filter->>Filter: SecurityContextHolder.getContext().setAuthentication()
        Filter->>Filter: request.setAttribute("userId", userId)
        Filter->>AuthCtrl: Proceed down FilterChain to Controller
        AuthCtrl-->>UI: HTTP 200 OK with requested user data
    end
```

---

### Module E: Database & Persistence Architecture (ER Diagram)

The following entity-relationship diagram shows the verified database schema across both the DSA Online Judge and the Career Learning Platform:

```mermaid
erDiagram
    users ||--o{ submissions : "submits"
    users ||--o{ user_topic_progress : "tracks"
    problems ||--o{ test_cases : "contains"
    problems ||--o{ submissions : "evaluated_against"
    problem_topics }o--|| problems : "problem_id"
    problem_topics }o--|| topics : "topic_id"
    career_paths ||--o{ roadmap_phases : "composed_of"
    roadmap_phases ||--o{ learning_topics : "includes"
    learning_topics ||--o{ user_topic_progress : "progress_recorded_for"

    users {
        bigint id PK
        varchar username
        varchar email UK
        varchar password
        int streak_count
        date last_submission_date
    }

    problems {
        bigint id PK
        varchar title
        text description
        varchar difficulty
        int time_limit
        int memory_limit
        text constraints
        json starter_code
        datetime created_at
        datetime updated_at
    }

    topics {
        bigint id PK
        varchar name UK
        text description
    }

    problem_topics {
        bigint problem_id PK,FK
        bigint topic_id PK,FK
    }

    test_cases {
        bigint id PK
        bigint problem_id FK
        text input
        text expected_output
        boolean is_sample
        boolean is_hidden
        text explanation
    }

    submissions {
        bigint id PK
        bigint user_id FK
        bigint problem_id FK
        varchar language
        varchar s3_key
        text output
        varchar status
        bigint execution_time
        int passed_count
        int total_count
        text error_details
        datetime created_at
    }

    career_paths {
        bigint id PK
        varchar slug UK
        varchar title
        text description
        varchar icon
        int total_phases
        int estimated_weeks
        boolean is_active
        datetime created_at
        datetime updated_at
    }

    roadmap_phases {
        bigint id PK
        bigint career_path_id FK
        int phase_number
        varchar title
        text description
        int estimated_hours
        varchar color
    }

    learning_topics {
        bigint id PK
        bigint phase_id FK
        int sequence_order
        varchar slug UK
        varchar title
        text summary
        varchar content_path
        int estimated_minutes
        double total_learning_hours
        varchar tier
        boolean has_quiz
        boolean has_project
        datetime created_at
        datetime updated_at
    }

    user_topic_progress {
        bigint id PK
        bigint user_id FK
        bigint topic_id FK
        varchar status
        int quiz_score
        datetime completed_at
        datetime updated_at
    }
```

![ER Diagram](diagrams/06-er-diagram.png)

### Storage Layer Distribution

1. **MySQL 8.0 (Relational Storage)**:
   - User credentials, password hashes, and streak tracking.
   - DSA problem statements, topics, sample/hidden test cases.
   - Submission execution metadata, verdicts, runtimes, and error outputs.
   - Career tracks, roadmap phases, topic catalog, and user topic progress.
2. **AWS S3 (Object Storage)**:
   - Full user source code files stored under key pattern `{userId}_{timestamp}_{fileName}`.
   - Segregating source code strings from relational tables prevents row bloat, memory buffer pool churn, and index degradation in MySQL.
3. **Local Ephemeral Host Storage (`code-worker`)**:
   - Temporary compilation and execution directories created under `worker.temp.dir` (or system temp folder).
   - Cleaned up automatically inside a `finally` block upon job completion.
4. **Client-Side Bundled Content (`frontend`)**:
   - Curriculum Markdown lessons (`.md`) loaded eagerly as raw text strings via Vite's `import.meta.glob`.

---

## 8. Verified API Reference

All protected endpoints require the HTTP header:  
`Authorization: Bearer <your_jwt_token>`

### 8.1 Authentication Endpoints (`/auth`)

| Method | Endpoint | Description | Auth Required | Request Payload | Response Structure |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/auth/register` | Register a new user | No | `{"username": "...", "email": "...", "password": "..."}` | `{"token": "...", "userId": 1, "username": "...", "email": "..."}` |
| `POST` | `/auth/login` | Authenticate user & get JWT | No | `{"email": "...", "password": "..."}` | `{"token": "...", "userId": 1, "username": "...", "email": "..."}` |
| `GET` | `/auth/me` | Fetch authenticated user profile | **Yes** | None | `{"id": 1, "username": "...", "email": "...", "streakCount": 5}` |

### 8.2 DSA Problem Library Endpoints (`/api/problems`)

| Method | Endpoint | Description | Auth Required | Request Params / Body | Response Structure |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/problems` | List all DSA problems | No | None | `[{"id": 1, "title": "Two Sum", "difficulty": "EASY", "topics": [...]}]` |
| `GET` | `/api/problems/{id}` | Get problem statement & sample test cases | No | Path `id` | `{"id": 1, "title": "...", "description": "...", "sampleTestCases": [...]}` |
| `GET` | `/api/problems/progress` | Get user solve counts & daily streak | **Yes** | None | `{"solvedProblemIds": [1, 2], "streakCount": 3, "difficultyBreakdown": {...}}` |
| `GET` | `/api/problems/filter` | Filter by difficulty and topic | No | Query: `?difficulty=EASY&topicId=1` | Array of filtered `ProblemDTO` |
| `GET` | `/api/problems/search` | Search problems by keyword | No | Query: `?keyword=array` | Array of matching `ProblemDTO` |
| `GET` | `/api/problems/topics/all` | List all topic categories | No | None | `[{"id": 1, "name": "Arrays", "description": "..."}]` |

### 8.3 Code Execution & Submission Endpoints (`/api/code`)

| Method | Endpoint | Description | Auth Required | Request Payload | Response Structure |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/code/run` | Execute ad-hoc code with custom stdin | **Yes** | `{"code": "...", "language": "java", "input": "...", "problemId": 1}` | `{"submissionId": 101, "status": "PENDING", "output": "Queued..."}` |
| `POST` | `/api/code/submit` | Submit code for test case evaluation | **Yes** | `{"code": "...", "language": "java", "problemId": 1}` | `{"submissionId": 102, "status": "PENDING", "output": "Queued..."}` |
| `GET` | `/api/code/status/{id}` | Poll submission status and verdict | **Yes** | Path `id` | `{"id": 102, "status": "ACCEPTED", "executionTime": 124, "passedCount": 5, "totalCount": 5}` |
| `GET` | `/api/code/history` | List submission history for user | **Yes** | Query: `?problemId=1` (optional) | Array of past `CodeResponse` records |
| `GET` | `/api/code/{id}` | Download raw code file from S3 | **Yes** | Path `id` | Plaintext source code string |

### 8.4 Career Learning Platform Endpoints (`/api/learning`)

| Method | Endpoint | Description | Auth Required | Request Params / Body | Response Structure |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/learning/tracks` | List all active career paths | No (Optional Auth) | None | `[{"slug": "java-fullstack", "title": "Java Full Stack Developer", "totalPhases": 14, ...}]` |
| `GET` | `/api/learning/tracks/{slug}` | Get full roadmap with phases & topics | No (Optional Auth) | Path `slug` | `CareerPathDTO` with nested phases, topics, and completion status |
| `GET` | `/api/learning/manifest/{slug}`| Fetch canonical classpath JSON manifest | No | Path `slug` (`java-backend` / `java-fullstack`) | Raw JSON manifest tree |
| `GET` | `/api/learning/topics/{slug}` | Get individual topic metadata | No (Optional Auth) | Path `slug` | `LearningTopicDTO` with phase info, estimated reading time, and tier |
| `GET` | `/api/learning/progress/{slug}`| Get user completion percentage for track | **Yes** | Path `slug` | `{"trackSlug": "...", "completedTopics": 12, "completionPercentage": 15}` |
| `POST`| `/api/learning/topics/{slug}/progress` | Mark topic as COMPLETED or update score | **Yes** | `{"status": "COMPLETED", "quizScore": 100}` | `{"topicSlug": "...", "status": "COMPLETED", "completedAt": "..."}` |

### 8.5 S3 Presigned URL Endpoints (`/api/s3`)

| Method | Endpoint | Description | Auth Required | Request Params | Response Structure |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/s3/presigned-url` | Generate presigned S3 upload URL | **Yes** | Query: `?fileName=Solution.java` | Plaintext presigned S3 upload URL |

---

## 9. Local Installation & Reproducible Setup Guide

Follow this guide to run CodeArena locally from source.

### 9.1 Prerequisites

Ensure you have the following installed and running on your system:
- **Java Development Kit (JDK) 17+** (verify with `java -version`)
- **Apache Maven 3.8+** (verify with `mvn -version`)
- **Node.js 18+ & npm** (verify with `node -v` and `npm -v`)
- **Docker Desktop** (verify with `docker info`)
- **MySQL 8.0+** running locally on port `3306`
- **RabbitMQ 3.x** running locally on port `5672`

---

### 9.2 Step 1: Start Infrastructure (RabbitMQ & Docker Warm Containers)

1. **Launch RabbitMQ with Management Console:**
   ```bash
   docker run -d --name rabbitmq \
     -p 5672:5672 \
     -p 15672:15672 \
     rabbitmq:3-management
   ```
   *(Management UI will be available at [http://localhost:15672](http://localhost:15672) with default credentials `guest`/`guest`).*

2. **Pull Docker Sandbox Images:**
   The `code-worker` maintains warm containers based on these specific images:
   ```bash
   docker pull eclipse-temurin:17-jdk
   docker pull python:3.10
   docker pull gcc:latest
   ```

3. **Initialize MySQL Database:**
   Connect to your MySQL server and create the database schema:
   ```sql
   CREATE DATABASE code_executor CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```
   *(Hibernate will automatically create and update tables on startup via `ddl-auto=update`).*

---

### 9.3 Step 2: Configure Environment Variables

The project includes a `.env.example` file in the root directory. You can export these environment variables in your terminal or configure them in `application.properties`:

| Variable Name | Description | Default / Example Value |
| :--- | :--- | :--- |
| `SPRING_DATASOURCE_URL` | JDBC URL for MySQL database | `jdbc:mysql://localhost:3306/code_executor` |
| `SPRING_DATASOURCE_USERNAME` | MySQL database username | `root` |
| `SPRING_DATASOURCE_PASSWORD` | MySQL database password | `your_mysql_password` |
| `SPRING_RABBITMQ_HOST` | RabbitMQ broker host | `localhost` |
| `SPRING_RABBITMQ_PORT` | RabbitMQ broker port | `5672` |
| `SPRING_RABBITMQ_USERNAME` | RabbitMQ username | `guest` |
| `SPRING_RABBITMQ_PASSWORD` | RabbitMQ password | `guest` |
| `AWS_REGION` | AWS region for S3 bucket | `us-east-1` |
| `AWS_BUCKET_NAME` | AWS S3 bucket name | `codearena-submissions` |
| `AWS_ACCESS_KEY_ID` | AWS IAM Access Key | `your_aws_access_key` |
| `AWS_SECRET_ACCESS_KEY` | AWS IAM Secret Key | `your_aws_secret_key` |
| `JWT_SECRET` | 256-bit secret key for signing JWTs | `your-secure-256-bit-secret-key-change-in-production` |
| `WORKER_TEMP_DIR` | Optional temp directory for worker | Defaults to `{java.io.tmpdir}/code-worker` |

> [!NOTE]
> If AWS credentials are not configured, core code execution and database features will continue to operate normally; only S3 code snapshot uploads will be skipped or log a warning.

---

### 9.4 Step 3: Run the Microservices

Open three separate terminal windows:

#### Terminal 1: Start API Gateway (`code-api`)
```bash
cd code-api
mvn clean spring-boot:run
```
- **Port**: `8080`
- **What happens on startup**:
  - Connects to MySQL and executes Hibernate schema updates.
  - Connects to RabbitMQ and declares `code.exchange`, `code.submission.queue`, and `code.result.queue`.
  - Runs `DataSeeder` (populates 100+ DSA problems and test cases).
  - Runs `LearningDataSeeder` (seeds Java Backend and Java Full Stack roadmaps from classpath JSON manifests).

#### Terminal 2: Start Execution Worker (`code-worker`)
```bash
cd code-worker
mvn clean spring-boot:run
```
- **Port**: None (Runs headless: `spring.main.web-application-type=none`)
- **What happens on startup**:
  - Connects to RabbitMQ and starts `@RabbitListener` on `code.submission.queue`.
  - Initializes `ContainerManagerService` and starts warm Docker containers (`java-container`, `python-container`, `cpp-container`) running `sleep infinity`.
  - Ready to accept and execute incoming code jobs.

#### Terminal 3: Start React Frontend (`frontend`)
```bash
cd frontend
npm install
npm run dev
```
- **Port**: `3000` (configured in `vite.config.js`)
- Open your browser and navigate to: **[http://localhost:3000](http://localhost:3000)**

---

## 10. How to Use CodeArena

### 10.1 Authentication & First-Time Access
1. When opening [http://localhost:3000](http://localhost:3000), unauthenticated users are automatically redirected to the **Login Page** (`/login`).
2. Click **"Create one"** to register a new account (Username, Email, Password).
3. Upon registration or login, your JWT token is stored in browser `localStorage`, and you are redirected to the **Career Learning Dashboard**.

### 10.2 Practicing DSA Problems
1. Navigate to **DSA Library** in the top navigation bar (`/problems`).
2. Filter problems by **Status** (All / Solved / Unsolved), **Difficulty** (Easy / Medium / Hard), **Topic** (Arrays, Strings, Trees, etc.), or search by title keyword.
3. Click on any problem to open the split-screen IDE (`/problems/:id`).
4. Read the problem statement, constraints, and sample test cases on the left panel.
5. Write your solution in the Monaco Editor on the right panel.
6. Click **"Run Code"** to test your code against custom input.
7. Click **"Solve" / "Submit"** to trigger formal evaluation against all test cases. The verdict (`ACCEPTED`, `WRONG_ANSWER`, `COMPILE_ERROR`, `TIME_LIMIT_EXCEEDED`) and pass ratios will stream to the result console.
8. Passing all test cases automatically increments your consecutive daily solving streak!

### 10.3 Exploring Career Roadmaps
1. Navigate to **Career Roadmaps** in the navigation bar (`/learning`).
2. Choose your path:
   - **Java Backend Developer**: 12 phases, 40 core topics covering Java language fundamentals, JVM memory, concurrency, SQL, JDBC, Spring Boot, and microservices.
   - **Java Full Stack Developer**: 14 phases, 98 curated lessons expanding into HTML5, CSS3, modern JavaScript, and React 18.
3. Click **"Explore Roadmap"** to open the full-screen animated journey overview highlighting all phase titles and milestone badges.
4. Click on any lesson to open the **Topic Reader** (`/learning/:trackSlug/:topicSlug`).
5. Read lesson notes, review architecture snippets, and click **"Mark as Completed"** to record your progress in MySQL.

---

## 11. Testing & Verification

Automated test suites can be executed via Maven:

```bash
# Run unit & integration tests for code-api
cd code-api
mvn test

# Run unit tests for code-worker
cd code-worker
mvn test
```

Key test coverage includes:
- `OutputNormalizerTest`: Verifies flexible whitespace, CRLF, boolean, and unordered array matching.
- `DsaHarnessGeneratorTest`: Validates synthesized driver code across Java, Python, and C++.
- JPA repository queries and JWT token parsing tests.

---

## 12. Troubleshooting Common Issues

| Issue | Likely Cause | Resolution |
| :--- | :--- | :--- |
| **`docker: command not found` or worker fails to start containers** | Docker Desktop is closed or not in PATH | Start Docker Desktop and verify that `docker ps` works in your terminal. |
| **`RabbitMQ connection refused: localhost:5672`** | RabbitMQ container is not running | Run `docker start rabbitmq` or launch a new instance via `docker run -d --name rabbitmq -p 5672:5672 -p 15672:15672 rabbitmq:3-management`. |
| **`Communications link failure: localhost:3306`** | MySQL service is not running | Start your local MySQL server (`net start MySQL80` or MySQL service in Services manager). |
| **`Access denied for user 'root'@'localhost'`** | Incorrect MySQL password | Set `SPRING_DATASOURCE_PASSWORD=your_actual_password` in your environment or `application.properties`. |
| **Frontend displays blank white page or API 404** | API service not running on port 8080 | Ensure `code-api` is running on `http://localhost:8080`. Vite proxies `/api` and `/auth` directly to port 8080. |
| **Opening `localhost:3000` loops to `/login`** | Token expired or invalid | Clear browser `localStorage` and log in again via `/login`. |
| **Worker logs `No such container: java-container`** | Container failed to start on boot | Pull the images manually (`docker pull eclipse-temurin:17-jdk`) and restart `code-worker`. |

---

## 13. Known Limitations & Technical Considerations

- **Single Worker Lock**: `ContainerManagerService` employs a per-language `ReentrantLock` during container start/restart. Multiple concurrent executions of the same language inside the same container execute as concurrent `docker exec` processes sharing container CPU and memory quotas.
- **Client Polling**: The frontend currently polls `GET /api/code/status/{id}` every 2 seconds. Replacing polling with Server-Sent Events (SSE) or WebSockets is slated for a future release to eliminate database read overhead.
- **Legacy `backend/` Folder**: The repository contains a legacy root `backend/` directory with older configuration files. Active development is strictly housed under `code-api/` and `code-worker/`.
- **MicroVM Isolation**: Code execution uses Docker containers with cgroup constraints. While secure against typical script threats, hostile multi-tenant environments benefit from microVM hypervisors such as AWS Firecracker or gVisor.

---

## 14. Future Improvements

- [ ] **Real-Time Push Notifications**: Implement Server-Sent Events (SSE) or STOMP WebSockets in `code-api` to push execution verdicts immediately upon RabbitMQ result consumption.
- [ ] **Kubernetes Autoscaling**: Deploy worker pods with **KEDA** (Kubernetes Event-driven Autoscaling) to scale worker pods dynamically based on `code.submission.queue` depth.
- [ ] **Redis Caching**: Cache problem statements, starter templates, and classpath manifests in Redis to reduce MySQL read load.
- [ ] **MicroVM Sandboxes**: Integrate AWS Firecracker or gVisor (`runsc`) container runtime for hardware-virtualized isolation boundaries.
- [ ] **In-Browser Interactive Quizzes**: Add multiple-choice interactive quizzes at the end of Career Learning lessons with score tracking in `user_topic_progress`.

---

## 15. License & Attribution

This project is developed and maintained as part of academic and software engineering reaserch ...

- **Author**: **Kashiling Bhusnar**
- **Institution**: Department of MCA, P.E.S. Modern College of Engineering, Pune
- **GitHub Repository**: [github.com/kashilingbhusnar21/code-execution-platform](https://github.com/kashilingbhusnar21/code-execution-platform)

Licensed under the [MIT License](https://opensource.org/licenses/MIT).
