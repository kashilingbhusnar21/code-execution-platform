data "aws_ami" "ubuntu" {
  most_recent = true
  owners      = ["099720109477"] # Canonical

  filter {
    name   = "name"
    values = ["ubuntu/images/hvm-ssd/ubuntu-jammy-22.04-amd64-server-*"]
  }

  filter {
    name   = "virtualization-type"
    values = ["hvm"]
  }
}

resource "aws_instance" "core" {
  ami                         = data.aws_ami.ubuntu.id
  instance_type               = var.core_instance_type
  subnet_id                   = aws_subnet.core_public.id
  vpc_security_group_ids      = [aws_security_group.core_sg.id]
  key_name                    = var.key_name
  iam_instance_profile        = aws_iam_instance_profile.core_profile.name
  associate_public_ip_address = true

  root_block_device {
    volume_size = 20
    volume_type = "gp3"
  }

  user_data = file("${path.module}/user_data_core.sh")

  tags = {
    Name = "${var.project_name}-core"
  }
}

resource "aws_instance" "worker" {
  ami                         = data.aws_ami.ubuntu.id
  instance_type               = var.worker_instance_type
  subnet_id                   = aws_subnet.worker_isolated.id
  vpc_security_group_ids      = [aws_security_group.worker_sg.id]
  key_name                    = var.key_name
  associate_public_ip_address = true

  root_block_device {
    volume_size = 25
    volume_type = "gp3"
  }

  user_data = file("${path.module}/user_data_worker.sh")

  tags = {
    Name = "${var.project_name}-worker"
  }
}
