# 1. VPC
resource "aws_vpc" "main" {
  cidr_block           = "10.0.0.0/16"
  enable_dns_support   = true
  enable_dns_hostnames = true

  tags = {
    Name = "${var.project_name}-vpc"
  }
}

# 2. Internet Gateway
resource "aws_internet_gateway" "igw" {
  vpc_id = aws_vpc.main.id

  tags = {
    Name = "${var.project_name}-igw"
  }
}

# 3. Subnets
resource "aws_subnet" "core_public" {
  vpc_id                  = aws_vpc.main.id
  cidr_block              = "10.0.1.0/24"
  map_public_ip_on_launch = true

  tags = {
    Name = "${var.project_name}-core-subnet"
  }
}

resource "aws_subnet" "worker_isolated" {
  vpc_id                  = aws_vpc.main.id
  cidr_block              = "10.0.2.0/24"
  map_public_ip_on_launch = true

  tags = {
    Name = "${var.project_name}-worker-subnet"
  }
}

# 4. Route Table
resource "aws_route_table" "public_rt" {
  vpc_id = aws_vpc.main.id

  route {
    cidr_block = "0.0.0.0/0"
    gateway_id = aws_internet_gateway.igw.id
  }

  tags = {
    Name = "${var.project_name}-rt"
  }
}

resource "aws_route_table_association" "core_assoc" {
  subnet_id      = aws_subnet.core_public.id
  route_table_id = aws_route_table.public_rt.id
}

resource "aws_route_table_association" "worker_assoc" {
  subnet_id      = aws_subnet.worker_isolated.id
  route_table_id = aws_route_table.public_rt.id
}

# 5. Security Group: Worker Node (ZERO public inbound ports)
resource "aws_security_group" "worker_sg" {
  name        = "${var.project_name}-worker-sg"
  description = "Isolated worker node - no public inbound traffic"
  vpc_id      = aws_vpc.main.id

  # SSH only from your IP (or core_sg later for CI/CD jump host)
  ingress {
    from_port   = 22
    to_port     = 22
    protocol    = "tcp"
    cidr_blocks = [var.my_ip_cidr]
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = {
    Name = "${var.project_name}-worker-sg"
  }
}

# 6. Security Group: Core Node (Web + RabbitMQ restricted to Worker SG)
resource "aws_security_group" "core_sg" {
  name        = "${var.project_name}-core-sg"
  description = "Core node - HTTP/HTTPS public, RabbitMQ restricted to Worker SG"
  vpc_id      = aws_vpc.main.id

  ingress {
    description = "HTTP (NGINX)"
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  ingress {
    description = "HTTPS (NGINX)"
    from_port   = 443
    to_port     = 443
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  ingress {
    description = "SSH from my IP only"
    from_port   = 22
    to_port     = 22
    protocol    = "tcp"
    cidr_blocks = [var.my_ip_cidr]
  }

  # Security-Group Chaining: RabbitMQ open ONLY to Worker SG
  ingress {
    description     = "RabbitMQ AMQP from Worker SG only"
    from_port       = 5672
    to_port         = 5672
    protocol        = "tcp"
    security_groups = [aws_security_group.worker_sg.id]
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = {
    Name = "${var.project_name}-core-sg"
  }
}