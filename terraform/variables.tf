variable "aws_region" {
  description = "AWS region (matches S3 bucket)"
  type        = string
  default     = "eu-north-1"
}

variable "project_name" {
  type    = string
  default = "codearena"
}

variable "my_ip_cidr" {
  description = "Your public IP in CIDR format (e.g. 1.2.3.4/32) for SSH"
  type        = string
}

variable "key_name" {
  description = "Name of your existing EC2 Key Pair in AWS"
  type        = string
}

variable "s3_bucket_name" {
  type    = string
  default = "code-executor-kashiling-21"
}

variable "core_instance_type" {
  type    = string
  default = "t3.small"
}

variable "worker_instance_type" {
  type    = string
  default = "t3.small"
}