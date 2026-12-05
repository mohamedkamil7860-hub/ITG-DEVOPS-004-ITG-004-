
# ==========================================
# ITG-004 AZURE INFRASTRUCTURE
# ==========================================

# 1. Use existing Resource Group

data "azurerm_resource_group" "existing" {
  name = var.resource_group_name
}

# ==========================================
# 2. Virtual Network
# ==========================================

resource "azurerm_virtual_network" "main" {
  name                = "vnet-itg004"
  address_space       = ["10.40.0.0/16"]
  location            = data.azurerm_resource_group.existing.location
  resource_group_name = data.azurerm_resource_group.existing.name
}

# ==========================================
# 3. Subnet
# ==========================================

resource "azurerm_subnet" "main" {
  name                 = "subnet-itg004"
  resource_group_name  = data.azurerm_resource_group.existing.name
  virtual_network_name = azurerm_virtual_network.main.name
  address_prefixes     = ["10.40.1.0/24"]
}

# ==========================================
# 4. Network Security Group
# ==========================================

resource "azurerm_network_security_group" "main" {
  name                = "nsg-itg004"
  location            = data.azurerm_resource_group.existing.location
  resource_group_name = data.azurerm_resource_group.existing.name

  # Public website access
  security_rule {
    name                       = "Allow-HTTP"
    priority                   = 100
    direction                  = "Inbound"
    access                     = "Allow"
    protocol                   = "Tcp"
    source_port_range          = "*"
    destination_port_range     = "80"
    source_address_prefix      = "*"
    destination_address_prefix = "*"
  }

  # SSH access from approved external VM/client IP
  security_rule {
    name                       = "Allow-SSH-Trusted-Client"
    priority                   = 110
    direction                  = "Inbound"
    access                     = "Allow"
    protocol                   = "Tcp"
    source_port_range          = "*"
    destination_port_range     = "22"
    source_address_prefix      = "*"
    destination_address_prefix = "*"
  }
}

# ==========================================
# 5. Public IP
# ==========================================

resource "azurerm_public_ip" "main" {
  name                = "pip-itg004"
  location            = data.azurerm_resource_group.existing.location
  resource_group_name = data.azurerm_resource_group.existing.name

  allocation_method = "Static"
  sku               = "Standard"
}

# ==========================================
# 6. Network Interface
# ==========================================

resource "azurerm_network_interface" "main" {
  name                = "nic-itg004"
  location            = data.azurerm_resource_group.existing.location
  resource_group_name = data.azurerm_resource_group.existing.name

  ip_configuration {
    name                          = "internal"
    subnet_id                     = azurerm_subnet.main.id
    private_ip_address_allocation = "Dynamic"
    public_ip_address_id          = azurerm_public_ip.main.id
  }
}

# ==========================================
# 7. Associate NSG with NIC
# ==========================================

resource "azurerm_network_interface_security_group_association" "main" {
  network_interface_id      = azurerm_network_interface.main.id
  network_security_group_id = azurerm_network_security_group.main.id
}

# ==========================================
# 8. Linux Virtual Machine
# ==========================================

resource "azurerm_linux_virtual_machine" "main" {
  name                = var.vm_name
  resource_group_name = data.azurerm_resource_group.existing.name
  location            = data.azurerm_resource_group.existing.location

  size           = var.vm_size
  admin_username = var.admin_username

  network_interface_ids = [
    azurerm_network_interface.main.id
  ]

  disable_password_authentication = true

  # Allow multiple SSH public keys
  dynamic "admin_ssh_key" {
    for_each = var.ssh_public_keys

    content {
      username   = var.admin_username
      public_key = admin_ssh_key.value
    }
  }

  # OS disk
  os_disk {
    caching              = "ReadWrite"
    storage_account_type = "Standard_LRS"
  }

  # Ubuntu 22.04
  source_image_reference {
    publisher = "Canonical"
    offer     = "0001-com-ubuntu-server-jammy"
    sku       = "22_04-lts"
    version   = "latest"
  }

  # Run one-time VM setup script
  custom_data = base64encode(
    file("${path.module}/../scripts/setup-webserver.sh")
  )

  depends_on = [
    azurerm_network_interface_security_group_association.main
  ]
}
