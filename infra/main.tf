terraform {
  required_version = ">= 1.6"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }

  backend "s3" {}
}

provider "aws" {
  region = "us-west-2"
}

variable "image" {
  type = string

  validation {
    condition     = can(regex("^[a-z0-9][a-z0-9._/-]*:[a-f0-9]{40}$", var.image))
    error_message = "Use a public Docker Hub image with a full commit SHA tag."
  }
}

data "aws_ssm_parameter" "ami" {
  name = "/aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-x86_64"
}

resource "aws_vpc" "signal" {
  cidr_block           = "10.42.0.0/16"
  enable_dns_support   = true
  enable_dns_hostnames = true

  tags = {
    Name = "signal-final"
  }
}

resource "aws_subnet" "public" {
  vpc_id                  = aws_vpc.signal.id
  cidr_block              = "10.42.1.0/24"
  map_public_ip_on_launch = true
}

resource "aws_internet_gateway" "signal" {
  vpc_id = aws_vpc.signal.id
}

resource "aws_route_table" "public" {
  vpc_id = aws_vpc.signal.id

  route {
    cidr_block = "0.0.0.0/0"
    gateway_id = aws_internet_gateway.signal.id
  }
}

resource "aws_route_table_association" "public" {
  subnet_id      = aws_subnet.public.id
  route_table_id = aws_route_table.public.id
}

resource "aws_security_group" "web" {
  name   = "signal-web"
  vpc_id = aws_vpc.signal.id

  ingress {
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

resource "aws_instance" "signal" {
  ami                         = data.aws_ssm_parameter.ami.value
  instance_type               = "t2.micro"
  subnet_id                   = aws_subnet.public.id
  vpc_security_group_ids      = [aws_security_group.web.id]
  associate_public_ip_address = true
  user_data_replace_on_change = true

  metadata_options {
    http_tokens = "required"
  }

  root_block_device {
    volume_size           = 8
    volume_type           = "gp2"
    delete_on_termination = true
  }

  user_data = <<-SCRIPT
    #!/bin/bash
    set -euxo pipefail

    dnf install -y docker
    systemctl enable --now docker

    docker pull ${var.image}
    docker run -d --restart unless-stopped --name signal -p 80:8080 ${var.image}
  SCRIPT

  depends_on = [aws_route_table_association.public]

  tags = {
    Name = "signal-final"
  }
}

output "app_url" {
  value = "http://${aws_instance.signal.public_ip}"
}