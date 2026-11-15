package com.codeplatform.code_executor.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import software.amazon.awssdk.core.ResponseInputStream;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectResponse;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.model.S3Exception;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.PresignedPutObjectRequest;
import software.amazon.awssdk.services.s3.presigner.model.PutObjectPresignRequest;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

@Service
public class S3Service {

    private static final Logger logger = LoggerFactory.getLogger(S3Service.class);
    private static final String TEMP_FOLDER = System.getProperty("java.io.tmpdir");

    @Value("${aws.bucketName:codearena-submissions}")
    private String bucketName;

    @Autowired
    private S3Client s3Client;

    @Autowired
    private S3Presigner s3Presigner;

    /**
     * Uploads code directly to S3 as an object using an authenticated, collision-safe key.
     *
     * @param code     the raw source code text
     * @param userId   the ID of the submitting user
     * @param language the programming language (java, python, cpp)
     * @return the S3 object key, or null if upload failed or was skipped
     */
    public String uploadCode(String code, Long userId, String language) {
        if (code == null || code.trim().isEmpty()) {
            return null;
        }

        String extension = getFileExtension(language);
        String timestamp = String.valueOf(Instant.now().toEpochMilli());
        String shortId = UUID.randomUUID().toString().substring(0, 8);
        String s3Key = "submissions/" + (userId != null ? userId : "anonymous") + "/" + timestamp + "_" + shortId + extension;

        logger.info("Uploading code to S3: bucket={}, key={}", bucketName, s3Key);

        try {
            PutObjectRequest putObjectRequest = PutObjectRequest.builder()
                    .bucket(bucketName)
                    .key(s3Key)
                    .contentType("text/plain")
                    .build();

            s3Client.putObject(putObjectRequest, RequestBody.fromString(code, StandardCharsets.UTF_8));
            logger.info("Code uploaded successfully to S3: {}", s3Key);
            return s3Key;
        } catch (Exception e) {
            logger.warn("Failed to upload code to S3 bucket '{}': {}. Platform will continue execution.",
                    bucketName, e.getMessage());
            return null;
        }
    }

    /**
     * Downloads code content directly from S3 as a String without intermediate disk writes.
     */
    public String downloadCodeAsString(String s3Key) throws IOException {
        logger.info("Reading code from S3: bucket={}, key={}", bucketName, s3Key);

        try {
            GetObjectRequest getObjectRequest = GetObjectRequest.builder()
                    .bucket(bucketName)
                    .key(s3Key)
                    .build();

            try (ResponseInputStream<GetObjectResponse> inputStream = s3Client.getObject(getObjectRequest)) {
                return new String(inputStream.readAllBytes(), StandardCharsets.UTF_8);
            }
        } catch (S3Exception e) {
            logger.error("S3 error fetching code key {}: {}", s3Key, e.getMessage());
            throw new IOException("Failed to fetch code from S3: " + e.getMessage(), e);
        }
    }

    /**
     * Downloads an S3 file to a local cross-platform temporary directory.
     * Sanitizes file names to guard against path traversal.
     */
    public String downloadFile(String fileName) throws IOException {
        logger.info("Downloading file from S3: bucket={}, key={}", bucketName, fileName);

        try {
            GetObjectRequest getObjectRequest = GetObjectRequest.builder()
                    .bucket(bucketName)
                    .key(fileName)
                    .build();

            String safeName = Paths.get(fileName).getFileName().toString();
            Path tempPath = Paths.get(TEMP_FOLDER, safeName);

            Files.createDirectories(Paths.get(TEMP_FOLDER));
            Files.deleteIfExists(tempPath);

            s3Client.getObject(getObjectRequest, tempPath);

            logger.info("File downloaded successfully: {}", tempPath);
            return tempPath.toString();

        } catch (S3Exception e) {
            logger.error("S3 error downloading file: {}", e.getMessage());
            if (e.statusCode() == 404) {
                throw new IOException("File not found in S3: " + fileName, e);
            }
            throw new IOException("Failed to download file from S3: " + e.getMessage(), e);
        }
    }

    /**
     * Generates a presigned PUT URL for client-side uploads.
     * Namespaces and sanitizes object keys to prevent arbitrary S3 bucket overwriting.
     */
    public String generateUploadUrl(String fileName) {
        String safeName = (fileName != null && !fileName.trim().isEmpty())
                ? Paths.get(fileName).getFileName().toString()
                : "file_" + Instant.now().toEpochMilli() + ".txt";

        String s3Key = "uploads/" + Instant.now().toEpochMilli() + "_" + UUID.randomUUID().toString().substring(0, 8) + "_" + safeName;
        logger.info("Generating presigned upload URL for sanitized key: {}", s3Key);

        PutObjectRequest objectRequest = PutObjectRequest.builder()
                .bucket(bucketName)
                .key(s3Key)
                .contentType("text/plain")
                .build();

        PutObjectPresignRequest presignRequest = PutObjectPresignRequest.builder()
                .signatureDuration(Duration.ofMinutes(10))
                .putObjectRequest(objectRequest)
                .build();

        PresignedPutObjectRequest presignedRequest = s3Presigner.presignPutObject(presignRequest);
        return presignedRequest.url().toString();
    }

    public String handleCodeSubmission(String fileName, String language) {
        return generateUploadUrl(fileName);
    }

    public String uploadFile(String filePath, String userId, String fileName) throws IOException {
        logger.info("Uploading file to S3: userId={}, fileName={}", userId, fileName);

        try {
            String safeFileName = (fileName != null && !fileName.trim().isEmpty())
                    ? Paths.get(fileName).getFileName().toString()
                    : "submission.txt";

            String timestamp = String.valueOf(Instant.now().toEpochMilli());
            String s3Key = "submissions/" + (userId != null ? userId : "anonymous") + "/" + timestamp + "_" + safeFileName;

            Path path = Paths.get(filePath);

            PutObjectRequest putObjectRequest = PutObjectRequest.builder()
                    .bucket(bucketName)
                    .key(s3Key)
                    .build();

            s3Client.putObject(putObjectRequest, path);

            logger.info("File uploaded successfully to S3: {}", s3Key);
            return s3Key;

        } catch (S3Exception e) {
            logger.error("S3 error uploading file: {}", e.getMessage());
            throw new IOException("Failed to upload file to S3: " + e.getMessage(), e);
        }
    }

    private String getFileExtension(String language) {
        if (language == null) return ".txt";
        return switch (language.toLowerCase().trim()) {
            case "java" -> ".java";
            case "python", "py" -> ".py";
            case "cpp", "c++" -> ".cpp";
            default -> ".txt";
        };
    }
}
