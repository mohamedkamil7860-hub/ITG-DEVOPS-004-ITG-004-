
variable "subscription_id" {
  description = "Azure subscription ID"
  type        = string
  default     = "44d80e79-9051-4a78-b819-ed7e1db15997"
}

variable "resource_group_name" {
  description = "Existing Azure resource group"
  type        = string
  default     = "RG-Birlasoft17"
}

variable "vm_name" {
  description = "Azure virtual machine name"
  type        = string
  default     = "vm-itg-004"
}

variable "admin_username" {
  description = "Linux VM administrator username"
  type        = string
  default     = "azureuser"
}

variable "vm_size" {
  description = "Azure VM size"
  type        = string
  default     = "Standard_B2s_v2"
}

variable "ssh_public_keys" {
  description = "Approved public SSH keys for VM access"
  type        = list(string)

  default = [
    "ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIInH2rQQr0NW6MAebfz4oZulw943z+L0jna9d6n9LICD itg004-azure-admin",
    "ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIKrOJ21s6TAAmsdjaG0cpMr/nPDADQJSFrGqtTechEJ3 mano-itg004",
    "ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAILzfrfriZmboHX5nIBzshKFqc7GpDu9zHC44J7XPTd8y itg-asset-portal-deploy"
  ]
}

variable "ssh_source_cidr" {
  description = "Trusted public IPv4 address allowed to SSH into the VM, in CIDR notation"
  type        = string

  validation {
    condition     = can(cidrhost(var.ssh_source_cidr, 0))
    error_message = "Provide a valid IPv4 CIDR, for example 203.0.113.10/32."
  }
}
