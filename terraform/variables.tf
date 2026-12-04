
variable "subscription_id" {
  description = "Azure subscription GUID"
  type        = string
  default     = "44d80e79-9051-4a78-b819-ed7e1db15997"
}

variable "location" {
  description = "Azure region"
  type        = string
  default     = "Central India"
}

variable "resource_group_name" {
  description = "Existing Azure resource group"
  type        = string
  default     = "RG-Birlasoft17"
}

variable "vm_name" {
  description = "Azure Linux VM name"
  type        = string
  default     = "vm-itg-004"
}

variable "admin_username" {
  description = "Linux VM administrator username"
  type        = string
  default     = "azureuser"
}

variable "ssh_public_key" {
  description = "SSH public key"
  type        = string

  default = "ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIInH2rQQr0NW6MAebfz4oZu1w943z+L0jna9d6n9LICD itg004-azure-admin"
}

variable "ssh_source_cidr" {
  description = "Trusted client public IP allowed for SSH"
  type        = string
  default     = "103.178.166.140/32"
}

variable "vm_size" {
  description = "Azure VM size"
  type        = string
  default     = "Standard_B2s_v2"
}
