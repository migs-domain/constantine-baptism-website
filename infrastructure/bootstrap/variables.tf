variable "aws_region" {
  description = "Primary AWS region for the Terraform state bucket."
  type        = string
  default     = "ap-southeast-1"
}

variable "project_name" {
  description = "Project slug used for naming bootstrap resources."
  type        = string
  default     = "a-blessed-beginning"
}
