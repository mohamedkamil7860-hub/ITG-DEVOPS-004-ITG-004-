
output "resource_group_name" {
  value = data.azurerm_resource_group.existing.name
}

output "vm_name" {
  value = azurerm_linux_virtual_machine.main.name
}

output "public_ip_address" {
  value = azurerm_public_ip.main.ip_address
}

output "private_ip_address" {
  value = azurerm_network_interface.main.private_ip_address
}

output "virtual_network_name" {
  value = azurerm_virtual_network.main.name
}

output "subnet_name" {
  value = azurerm_subnet.main.name
}

output "network_security_group_name" {
  value = azurerm_network_security_group.main.name
}

output "network_interface_name" {
  value = azurerm_network_interface.main.name
}

output "website_url" {
  value = "http://${azurerm_public_ip.main.ip_address}"
}

output "ssh_command" {
  value = "ssh -i ~/.ssh/itg004-admin ${var.admin_username}@${azurerm_public_ip.main.ip_address}"
}
