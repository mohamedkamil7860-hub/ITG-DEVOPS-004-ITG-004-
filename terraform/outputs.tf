
output "resource_group_name" {
  description = "Azure resource group name"
  value       = data.azurerm_resource_group.existing.name
}

output "resource_group_location" {
  description = "Azure resource group location"
  value       = data.azurerm_resource_group.existing.location
}

output "vm_name" {
  description = "Azure virtual machine name"
  value       = azurerm_linux_virtual_machine.main.name
}

output "public_ip_address" {
  description = "Public IP address of the Azure VM"
  value       = azurerm_public_ip.main.ip_address
}

output "private_ip_address" {
  description = "Private IP address of the Azure VM"
  value       = azurerm_network_interface.main.private_ip_address
}

output "virtual_network_name" {
  description = "Virtual network name"
  value       = azurerm_virtual_network.main.name
}

output "subnet_name" {
  description = "Subnet name"
  value       = azurerm_subnet.main.name
}

output "network_security_group_name" {
  description = "Network security group name"
  value       = azurerm_network_security_group.main.name
}

output "network_interface_name" {
  description = "Network interface name"
  value       = azurerm_network_interface.main.name
}

output "website_url" {
  description = "Application URL"
  value       = "http://${azurerm_public_ip.main.ip_address}"
}

output "ssh_command" {
  description = "SSH command for Mano to connect to the VM"
  value       = "ssh -i ~/.ssh/mano_itg004 azureuser@${azurerm_public_ip.main.ip_address}"
}
