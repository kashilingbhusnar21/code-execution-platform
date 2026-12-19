output "core_public_ip" {
  value = aws_instance.core.public_ip
}

output "core_private_ip" {
  value = aws_instance.core.private_ip
}

output "worker_public_ip" {
  value = aws_instance.worker.public_ip
}

output "worker_private_ip" {
  value = aws_instance.worker.private_ip
}
