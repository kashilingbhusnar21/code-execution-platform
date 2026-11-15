package com.codeplatform.code_executor.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import software.amazon.awssdk.auth.credentials.DefaultCredentialsProvider;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;

/**
 * Spring configuration for AWS S3 and S3Presigner clients.
 * Uses DefaultCredentialsProvider to automatically resolve credentials via:
 * 1. Environment variables (AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY)
 * 2. System properties
 * 3. ECS Task Role / EKS IRSA credentials
 * 4. EC2 Instance Profile (IMDSv2)
 *
 * Eliminates race conditions and ensures clean resource shutdown via destroyMethod = "close".
 */
@Configuration
public class AwsS3Config {

    private static final Logger logger = LoggerFactory.getLogger(AwsS3Config.class);

    @Value("${aws.region:us-east-1}")
    private String region;

    @Bean(destroyMethod = "close")
    public S3Client s3Client() {
        logger.info("Initializing managed AWS S3Client with region: {}", region);
        return S3Client.builder()
                .region(Region.of(region))
                .credentialsProvider(DefaultCredentialsProvider.create())
                .build();
    }

    @Bean(destroyMethod = "close")
    public S3Presigner s3Presigner() {
        logger.info("Initializing managed AWS S3Presigner with region: {}", region);
        return S3Presigner.builder()
                .region(Region.of(region))
                .credentialsProvider(DefaultCredentialsProvider.create())
                .build();
    }
}
