# ITG-DEVOPS-004 — Real-World Workflow & Implementation Guide

**Project:** IT Asset Tracking and Allocation Portal  
**Repository:** [mohamedkamil7860-hub/ITG-DEVOPS-004-ITG-004-](https://github.com/mohamedkamil7860-hub/ITG-DEVOPS-004-ITG-004-)  
**Audience:** Ishwa, Nisha, Kamil, Abinaya, and Mano  
**Purpose:** Presentation-ready delivery workflow and implementation checklist for the application, GitHub Actions, Azure infrastructure, server setup, deployment, and rollback.

---

## 1. Team responsibilities

| Member | Assigned person | Responsibility | Main deliverables |
|---|---|---|---|
| M1 | Ishwa | Application source code: asset registration, search, asset list/dashboard, asset ID generation, categories | Frontend/application source code and relevant tests |
| M2 | Nisha | Application source code: allocation, return, status updates, employee mapping, duplicate-allocation prevention | Application/source code and relevant tests |
| M3 | Kamil | GitHub repository, branch rules, CI/CD coordination, PR checks, automated test setup and review coordination | `.github/workflows/pr-check.yml`, `.github/workflows/test.yml`, test integration, branch protection |
| M4 | Abinaya | Terraform and Azure infrastructure only | `infra/terraform/` configuration and infrastructure plan/apply |
| M5 | Mano | VM configuration, Nginx/Apache as required, application deployment, releases and rollback | `deployment/` scripts and server configuration |

**Ownership boundary:** Ishwa and Nisha own the application implementation. They choose and maintain its source code and application structure. Kamil supplies CI wiring and coordinates the test contract; Abinaya owns Terraform; Mano owns server configuration and release/rollback. Coordinate interfaces and commands before merging—do not have two people independently edit the same files without agreement.

---

## 2. The real-world flow at a glance

There are two long-lived branches: `develop` and `main`.

```text
feature branches ──PR/checks/review──> develop ──PR/checks/review──> main
       │                                  │                            │
       │                                  └─ integration/test           └─ production pipeline
       │                                                                  ├─ test (required)
       └─ app and infrastructure work can proceed in parallel             ├─ Terraform, only if infra changed
                                                                          ├─ deploy application
                                                                          └─ health check → release or rollback
```

### What happens automatically?

- A push to a feature branch runs basic validation.
- A PR into `develop` runs application tests and requires review.
- A merge into `develop` runs the integration test suite. It does **not** deploy to production.
- A PR from `develop` to `main` runs required checks and receives review.
- A merge into `main` starts the production workflow. Tests must pass before any deployment job can run (`needs: test`).
- Terraform runs only when Terraform files change. Its plan is reviewed in the PR; `apply` is run from `main` after merge. For a classroom/demo setup this can be automatic; in production, protect it with a GitHub Environment approval.
- VM/server configuration is established when the VM is first provisioned, and changed when its configuration changes. Do not reinstall Nginx/Apache on every ordinary application release.
- Application deployment runs for each successful release to `main`, followed by a health check. A failed health check triggers restoration of the previous release.

**Key distinction:** Application code can be pushed, reviewed, and tested while Abinaya is building infrastructure. Deployment to an Azure VM waits until that VM and Mano's server setup are ready. Terraform and application deployment are related in the release lifecycle, but Terraform should not recreate/update infrastructure on every application-only release.

---

## 3. Repository layout to create

The app team owns the application directories and package commands. The following is the proposed DevOps layout; adjust the application root with Ishwa and Nisha before merging workflows.

```text
.
├── .github/
│   └── workflows/
│       ├── pr-check.yml
│       ├── test.yml
│       ├── terraform.yml
│       └── deploy.yml
├── infra/
│   └── terraform/
│       ├── provider.tf
│       ├── variables.tf
│       ├── main.tf
│       └── outputs.tf
├── deployment/
│   ├── deploy.sh
│   ├── rollback.sh
│   └── nginx/
│       └── asset-portal.conf
├── tests/                 # agreed location; application team supplies tests
├── README.md
└── [application files owned by M1 and M2]
```

Do not commit `.tfstate`, `.tfstate.backup`, `.terraform/`, private keys, passwords, Azure credentials, or production secrets. Add these to `.gitignore`.

---

## 4. Branch and PR conventions

### Branch names

Use short-lived branches created from the latest `develop`:

```text
feature/asset-registration       # Ishwa
feature/asset-search             # Ishwa
feature/asset-allocation         # Nisha
feature/asset-return             # Nisha
ci/github-actions                # Kamil
infra/azure-terraform            # Abinaya
ops/nginx-deployment              # Mano
```

For fixes use `fix/<short-description>`. Use lowercase kebab-case. Do not push directly to `main`; protect `develop` as well once initial setup is complete.

### Normal development loop

1. Pull the latest `develop` and create a feature branch.
2. Implement a small, reviewable change; run the app's local checks.
3. Push the branch. `pr-check.yml` runs automatically.
4. Open a PR into `develop`. `test.yml` runs automatically.
5. Fix any failures by pushing another commit to the same branch; checks rerun.
6. Request review from another member. Merge only after required checks pass and approval is granted.
7. Delete the feature branch after merge.
8. When the integrated work is ready, open a PR from `develop` to `main`.
9. Review and merge it. The production workflow runs from `main`.

### Recommended protection rules

In **Settings → Branches** (or repository rulesets), protect `main` and `develop`:

- Require a pull request before merging.
- Require at least one approval (another team member; no self-approval).
- Require the applicable status checks: `pr-check` and `test`.
- Require the branch to be up to date if appropriate for the team.
- Block force pushes and deletion.
- Do not require checks that have not yet run at least once; create the workflow and a test PR first, then select the exact check names shown by GitHub.

---

## 5. Step-by-step implementation by member

### Phase A — Kamil (M3): initialize GitHub and CI

1. Clone the existing empty repository and create `develop` from `main`:

   ```bash
   git clone https://github.com/mohamedkamil7860-hub/ITG-DEVOPS-004-ITG-004-.git
   cd ITG-DEVOPS-004-ITG-004-
   git switch -c develop
   git push -u origin develop
   ```

2. Add the proposed folders and CI workflows below. Initially, coordinate with M1/M2 on the runtime, app root, and test command. The sample workflows assume Node.js and `npm ci` / `npm test`; change them if their application uses a different toolchain.
3. Open a PR for the initial CI setup. Enable branch protections after checks have appeared in GitHub.
4. Work with Ishwa/Nisha to choose a test framework and ensure `npm test` exits non-zero when a test fails. A file named `script.test.js` alone is not sufficient; the framework and command must discover and execute it.
5. Add application tests for registration, allocation, return, status, duplicate prevention, and persistence through the application's actual interface. Do not write tests that only assert constants or always pass.
6. Review PRs and help resolve integration failures. M3 coordinates CI; the application owners remain responsible for application behavior.

#### `.github/workflows/pr-check.yml`

This lightweight workflow runs on feature pushes and PR updates. It deliberately does not pretend to lint/build an application before M1/M2 have agreed and supplied the relevant command.

```yaml
name: PR checks

on:
  push:
    branches-ignore:
      - main
      - develop
  pull_request:
    branches:
      - develop
      - main

permissions:
  contents: read

jobs:
  pr-check:
    name: pr-check
    runs-on: ubuntu-latest
    steps:
      - name: Check out repository
        uses: actions/checkout@v4
      - name: Check for whitespace errors
        run: git diff --check
      - name: Verify expected project files exist
        run: |
          test -d .github/workflows
          test -d infra/terraform
          test -d deployment
```

Once M1/M2 confirm their app structure, add their real formatting/lint/build commands here. Avoid making a required check depend on a file that has not been agreed or created.

#### `.github/workflows/test.yml`

Assumption: the Node.js application and `package-lock.json` are in the repository root. If the app is in a subdirectory, set `working-directory` and the matching `cache-dependency-path` accordingly.

```yaml
name: Application tests

on:
  push:
    branches:
      - develop
  pull_request:
    branches:
      - develop
      - main

permissions:
  contents: read

jobs:
  test:
    name: test
    runs-on: ubuntu-latest
    steps:
      - name: Check out repository
        uses: actions/checkout@v4
      - name: Set up Node.js
        uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
      - name: Install dependencies
        run: npm ci
      - name: Run application tests
        run: npm test
```

**M1/M2 integration contract:** supply a committed `package-lock.json` and a working `npm test` script, or tell Kamil the actual package manager/runtime and test command so he can update this workflow. The test job must fail when a test fails.

#### `infra/terraform/.gitignore` (or repository `.gitignore`)

```gitignore
.terraform/
*.tfstate
*.tfstate.*
crash.log
crash.*.log
*.tfplan
```

Terraform state should ultimately use a secured remote backend with locking and restricted access. The starter configuration below does not configure a backend; agree on one before multiple people apply shared infrastructure.

### Phase B — Abinaya (M4): Azure Terraform only

1. Confirm Azure subscription, region, VM sizing, allowed SSH source CIDR, and naming with the team.
2. Create `infra/terraform/provider.tf`, `variables.tf`, `main.tf`, and `outputs.tf` using the starter code below.
3. Run locally in `infra/terraform`:

   ```bash
   terraform fmt -check -recursive
   terraform init
   terraform validate
   terraform plan
   ```

4. Open `infra/terraform` PR. Share the plan with reviewers; never include secret values in PR output.
5. After review and approval, merge the Terraform PR. Apply only from the approved `main` workflow (or the explicitly agreed controlled process), then pass the VM public IP and username to Mano through an approved secure channel.
6. Keep VM SSH restricted to the team's trusted public IP/CIDR. Do not open SSH to the whole internet (`0.0.0.0/0`).
7. Do not store credentials in `.tf` files or GitHub source. For local work, use Azure CLI login or environment variables. For GitHub Actions, use OIDC if configured; otherwise protect credentials as repository/environment secrets and rotate them.

#### `infra/terraform/provider.tf`

```hcl
terraform {
  required_version = ">= 1.6.0"
  required_providers {
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "~> 4.0"
    }
  }
}

provider "azurerm" {
  features {}
  subscription_id = var.subscription_id
}
```

#### `infra/terraform/variables.tf`

```hcl
variable "subscription_id" {
  description = "Azure subscription ID; provide via environment/CI secret, not source control."
  type        = string
  sensitive   = true
}

variable "location" {
  description = "Azure region for the demo environment."
  type        = string
  default     = "eastus"
}

variable "name_prefix" {
  description = "Lowercase, short prefix used in Azure resource names."
  type        = string
  default     = "itgassetdemo"
}

variable "admin_username" {
  description = "Linux VM administrator username."
  type        = string
  default     = "azureuser"
}

variable "ssh_public_key" {
  description = "Public SSH key content. Never provide a private key here."
  type        = string
  sensitive   = true
}

variable "ssh_allowed_cidr" {
  description = "Trusted public IPv4 CIDR permitted to SSH, e.g. 203.0.113.10/32."
  type        = string
}
```

#### `infra/terraform/main.tf`

```hcl
resource "azurerm_resource_group" "app" {
  name     = "${var.name_prefix}-rg"
  location = var.location
}

resource "azurerm_virtual_network" "app" {
  name                = "${var.name_prefix}-vnet"
  address_space       = ["10.20.0.0/16"]
  location            = azurerm_resource_group.app.location
  resource_group_name = azurerm_resource_group.app.name
}

resource "azurerm_subnet" "app" {
  name                 = "${var.name_prefix}-subnet"
  resource_group_name  = azurerm_resource_group.app.name
  virtual_network_name = azurerm_virtual_network.app.name
  address_prefixes     = ["10.20.1.0/24"]
}

resource "azurerm_network_security_group" "app" {
  name                = "${var.name_prefix}-nsg"
  location            = azurerm_resource_group.app.location
  resource_group_name = azurerm_resource_group.app.name

  security_rule {
    name                       = "allow-ssh-trusted-source"
    priority                   = 100
    direction                  = "Inbound"
    access                     = "Allow"
    protocol                   = "Tcp"
    source_port_range          = "*"
    destination_port_range     = "22"
    source_address_prefix      = var.ssh_allowed_cidr
    destination_address_prefix = "*"
  }

  security_rule {
    name                       = "allow-http"
    priority                   = 110
    direction                  = "Inbound"
    access                     = "Allow"
    protocol                   = "Tcp"
    source_port_range          = "*"
    destination_port_range     = "80"
    source_address_prefix      = "*"
    destination_address_prefix = "*"
  }

  security_rule {
    name                       = "allow-https"
    priority                   = 120
    direction                  = "Inbound"
    access                     = "Allow"
    protocol                   = "Tcp"
    source_port_range          = "*"
    destination_port_range     = "443"
    source_address_prefix      = "*"
    destination_address_prefix = "*"
  }
}

resource "azurerm_public_ip" "app" {
  name                = "${var.name_prefix}-pip"
  location            = azurerm_resource_group.app.location
  resource_group_name = azurerm_resource_group.app.name
  allocation_method   = "Static"
  sku                 = "Standard"
}

resource "azurerm_network_interface" "app" {
  name                = "${var.name_prefix}-nic"
  location            = azurerm_resource_group.app.location
  resource_group_name = azurerm_resource_group.app.name

  ip_configuration {
    name                          = "internal"
    subnet_id                     = azurerm_subnet.app.id
    private_ip_address_allocation = "Dynamic"
    public_ip_address_id          = azurerm_public_ip.app.id
  }
}

resource "azurerm_network_interface_security_group_association" "app" {
  network_interface_id      = azurerm_network_interface.app.id
  network_security_group_id = azurerm_network_security_group.app.id
}

resource "azurerm_linux_virtual_machine" "app" {
  name                            = "${var.name_prefix}-vm"
  computer_name                   = "itgassetvm"
  resource_group_name             = azurerm_resource_group.app.name
  location                        = azurerm_resource_group.app.location
  size                            = "Standard_B1s"
  admin_username                  = var.admin_username
  disable_password_authentication = true
  network_interface_ids           = [azurerm_network_interface.app.id]

  admin_ssh_key {
    username   = var.admin_username
    public_key = var.ssh_public_key
  }

  os_disk {
    caching              = "ReadWrite"
    storage_account_type = "Standard_LRS"
  }

  source_image_reference {
    publisher = "Canonical"
    offer     = "0001-com-ubuntu-server-jammy"
    sku       = "22_04-lts-gen2"
    version   = "latest"
  }
}
```

#### `infra/terraform/outputs.tf`

```hcl
output "resource_group_name" {
  value = azurerm_resource_group.app.name
}

output "vm_public_ip" {
  value = azurerm_public_ip.app.ip_address
}

output "vm_admin_username" {
  value = var.admin_username
}
```

**Azure note:** Azure names, quotas, image availability, subscription permissions, Terraform/AzureRM provider versions, and cost vary. Abinaya must run `plan` and confirm the actual plan and budget before applying. This starter is a demo baseline, not a production security review. Consider no public SSH at all and use Azure Bastion or another managed access method for a real deployment.

### Phase C — Mano (M5): VM and release management

1. Wait until Abinaya confirms the VM is provisioned. Receive its IP and access instructions securely.
2. Configure Ubuntu, install the runtime required by M1/M2, and configure Nginx as the public reverse proxy. Install Apache only if the agreed application design needs it; running both is not automatically necessary. Avoid exposing the application runtime directly to the internet.
3. Make configuration repeatable (for example, an idempotent setup script or Ansible). Keep configuration in `deployment/`; do not rely on undocumented manual changes.
4. Create a health endpoint/command and agree with M1/M2 on its path, e.g. `/health`.
5. Implement release directories and a `current` symlink. Keep the previous known-good release so rollback is a fast symlink switch.
6. Test deployment and rollback in the test/demo environment before production.
7. Coordinate GitHub Actions access. Store `DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_SSH_KEY`, and `DEPLOY_KNOWN_HOSTS` as protected GitHub Environment secrets. Do not put keys in YAML or the repository.

#### Example Nginx reverse proxy: `deployment/nginx/asset-portal.conf`

This assumes the app listens only on `127.0.0.1:3000`; Mano must change the upstream to match M1/M2's actual runtime. Use TLS for a real public deployment.

```nginx
server {
    listen 80;
    server_name _;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location = /health {
        proxy_pass http://127.0.0.1:3000/health;
        access_log off;
    }
}
```

Do not enable both Apache and Nginx as competing listeners on port 80. Select the agreed architecture. If Apache is required, define its role clearly (for example, Apache serving a separate app or Nginx proxying to Apache on localhost).

#### Deployment/rollback release model

On the VM, use a layout like:

```text
/opt/asset-portal/
├── releases/
│   ├── <commit-sha-1>/
│   └── <commit-sha-2>/
├── current -> releases/<active-release>
└── previous -> releases/<previous-release>
```

A deployment should upload a new release, validate it, retain the previous release, switch `current`, restart/reload the application service, and check health. If health fails, switch `current` back to `previous`, restart/reload, and verify recovery. Do not delete the previous good release until the new release is verified.

### Phase D — Ishwa and Nisha (M1/M2): application and test integration

1. Agree on the runtime, repository root/subdirectory, install command, test command, application start command, and health endpoint with Kamil and Mano.
2. Implement features on separate feature branches. Push early and frequently; do not wait for Terraform to finish.
3. Add meaningful tests for the assigned behaviors. Coordinate shared data structures and interfaces before both members implement overlapping files.
4. Ensure the application can be started by the deployment process and listens on the agreed local port/interface.
5. Merge only after `pr-check` and `test` pass and review is complete.
6. Help Mano verify the deployed application and health endpoint in the test environment.

---

## 6. Terraform automation workflow

Create `.github/workflows/terraform.yml`. It validates and plans on Terraform PRs. After merge to `main`, it plans and applies only if `infra/terraform/**` changed. Configure `ARM_SUBSCRIPTION_ID`, `ARM_CLIENT_ID`, `ARM_TENANT_ID`, and `ARM_CLIENT_SECRET` as GitHub Environment secrets if using service-principal credentials; OIDC is preferred when the Azure/GitHub trust is configured. Do not use this sample until repository secrets and Azure permissions are set correctly.

```yaml
name: Terraform

on:
  pull_request:
    paths:
      - "infra/terraform/**"
      - ".github/workflows/terraform.yml"
  push:
    branches:
      - main
    paths:
      - "infra/terraform/**"
      - ".github/workflows/terraform.yml"

permissions:
  contents: read

jobs:
  validate:
    name: terraform-validate
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: infra/terraform
    steps:
      - uses: actions/checkout@v4
      - uses: hashicorp/setup-terraform@v3
        with:
          terraform_version: 1.6.6
      - name: Format check
        run: terraform fmt -check -recursive
      - name: Initialize
        run: terraform init -backend=false
      - name: Validate
        run: terraform validate

  plan:
    name: terraform-plan
    if: github.event_name == 'pull_request'
    needs: validate
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: infra/terraform
    steps:
      - uses: actions/checkout@v4
      - uses: hashicorp/setup-terraform@v3
        with:
          terraform_version: 1.6.6
      - name: Initialize
        run: terraform init
      - name: Plan
        run: terraform plan -input=false
        env:
          TF_VAR_subscription_id: ${{ secrets.AZURE_SUBSCRIPTION_ID }}
          TF_VAR_ssh_public_key: ${{ secrets.VM_SSH_PUBLIC_KEY }}
          TF_VAR_ssh_allowed_cidr: ${{ vars.SSH_ALLOWED_CIDR }}
          ARM_SUBSCRIPTION_ID: ${{ secrets.AZURE_SUBSCRIPTION_ID }}
          ARM_CLIENT_ID: ${{ secrets.AZURE_CLIENT_ID }}
          ARM_TENANT_ID: ${{ secrets.AZURE_TENANT_ID }}
          ARM_CLIENT_SECRET: ${{ secrets.AZURE_CLIENT_SECRET }}

  apply:
    name: terraform-apply
    if: github.event_name == 'push' && github.ref == 'refs/heads/main'
    needs: validate
    runs-on: ubuntu-latest
    environment: production-infrastructure
    defaults:
      run:
        working-directory: infra/terraform
    steps:
      - uses: actions/checkout@v4
      - uses: hashicorp/setup-terraform@v3
        with:
          terraform_version: 1.6.6
      - name: Initialize
        run: terraform init
      - name: Apply reviewed main configuration
        run: terraform apply -auto-approve -input=false
        env:
          TF_VAR_subscription_id: ${{ secrets.AZURE_SUBSCRIPTION_ID }}
          TF_VAR_ssh_public_key: ${{ secrets.VM_SSH_PUBLIC_KEY }}
          TF_VAR_ssh_allowed_cidr: ${{ vars.SSH_ALLOWED_CIDR }}
          ARM_SUBSCRIPTION_ID: ${{ secrets.AZURE_SUBSCRIPTION_ID }}
          ARM_CLIENT_ID: ${{ secrets.AZURE_CLIENT_ID }}
          ARM_TENANT_ID: ${{ secrets.AZURE_TENANT_ID }}
          ARM_CLIENT_SECRET: ${{ secrets.AZURE_CLIENT_SECRET }}
```

**Before enabling apply:** Configure a remote state backend and lock, set the environment secrets/variables, verify the service principal has only required permissions, and make sure the PR plan is reviewed. In production, configure required reviewers on `production-infrastructure`. `-auto-approve` is safe only when the protected main-branch review and environment approval are the intended approval gates.

---

## 7. Production application deployment gate

The deployment workflow below runs tests again on `main`. The deploy job has `needs: test`, which is the enforcement mechanism: if tests fail, the deploy job is skipped. It assumes Mano provides `deployment/deploy.sh` and `deployment/rollback.sh` with the release model described above. Adapt artifact packaging to the actual app structure.

#### `.github/workflows/deploy.yml`

```yaml
name: Production deployment

on:
  push:
    branches:
      - main

permissions:
  contents: read

jobs:
  test:
    name: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
      - name: Install dependencies
        run: npm ci
      - name: Run tests
        run: npm test

  deploy:
    name: deploy
    needs: test
    runs-on: ubuntu-latest
    environment: production
    steps:
      - uses: actions/checkout@v4
      - name: Configure SSH
        env:
          DEPLOY_SSH_KEY: ${{ secrets.DEPLOY_SSH_KEY }}
          DEPLOY_KNOWN_HOSTS: ${{ secrets.DEPLOY_KNOWN_HOSTS }}
        run: |
          install -m 700 -d ~/.ssh
          printf '%s\n' "$DEPLOY_SSH_KEY" > ~/.ssh/id_ed25519
          chmod 600 ~/.ssh/id_ed25519
          printf '%s\n' "$DEPLOY_KNOWN_HOSTS" > ~/.ssh/known_hosts
          chmod 600 ~/.ssh/known_hosts
      - name: Deploy and health-check
        env:
          DEPLOY_HOST: ${{ secrets.DEPLOY_HOST }}
          DEPLOY_USER: ${{ secrets.DEPLOY_USER }}
          RELEASE_ID: ${{ github.sha }}
        run: bash deployment/deploy.sh
```

The `deploy.sh` script is intentionally not fabricated around an unknown application build system. Mano and M1/M2 must agree whether to ship source, a built artifact, or a container image, then implement the matching upload/release commands. It must return a non-zero exit code if deployment or health verification fails and initiate rollback (or call `rollback.sh`). A stronger production setup builds once, stores an immutable artifact/image, and promotes that exact artifact rather than rebuilding during deployment.

**GitHub Environment setup:** create `production` and add deployment secrets. If production approval is required, configure required reviewers in the environment. The `needs: test` gate remains required whether or not approval is configured.

---

## 8. Release, failure, and rollback demonstrations

Demonstrate the two requirements separately, in a test/demo environment:

### A. Failed test blocks deployment

1. Add a controlled defect on a feature branch or test PR.
2. Open/update the PR and show `test.yml` fails.
3. Merge is blocked by required status checks.
4. For a production-gate demonstration, use a controlled test commit in a safe demo branch/environment and show that a failed `test` job causes `deploy` to be skipped because it needs `test`.
5. Fix the defect and show passing checks.

### B. Failed health check restores the previous release

1. Deploy a known-good version to the test environment and record its release ID.
2. Deploy a controlled faulty version that causes the health check to fail.
3. Show the deployment failing and `current` being switched back to the previous release.
4. Re-run the health check and show service recovery.
5. Never demonstrate this by intentionally breaking production.

### Version labels

Use Git tags for releases, for example `v1.0.0` and `v1.1.0`, after the corresponding `main` deployment and health check succeed. A merge to `main` alone is not proof of a successful release; record the commit/tag and successful health check.

---

## 9. Ordered project checklist

### Foundation
- [ ] Kamil creates and pushes `develop` from `main`.
- [ ] Agree application runtime, app path, test command, start command, and health endpoint with Ishwa/Nisha/Mano.
- [ ] Add workflows and Terraform/deployment directories.
- [ ] Confirm the first CI run; then enable required branch checks and reviews.

### Parallel implementation
- [ ] Ishwa develops registration/search/dashboard on feature branches.
- [ ] Nisha develops allocation/return/status logic on feature branches.
- [ ] Abinaya develops Terraform and gets the plan reviewed.
- [ ] Mano prepares repeatable server/deploy/rollback configuration.
- [ ] Kamil integrates meaningful test cases and checks the workflow results.

### Test environment and release
- [ ] Abinaya provisions the approved test VM/infrastructure.
- [ ] Mano configures the VM after receiving secure access.
- [ ] Merge reviewed application PRs into `develop`; integrated tests pass.
- [ ] Validate deployment, health-check, and rollback in the test environment.
- [ ] Open `develop` → `main` PR; review and merge.
- [ ] On `main`, tests pass before deploy; infrastructure applies only if Terraform changed; application deploy and health check complete.
- [ ] Tag successful releases and retain the prior known-good release.
- [ ] Capture separate evidence for failed tests/deployment blocking and health-check rollback.

---

## 10. Presentation summary

> Our team uses short-lived feature branches and two protected long-lived branches, `develop` and `main`. Ishwa and Nisha build the application while Abinaya works on Terraform and Mano prepares the server and release process. These workstreams run in parallel. Every PR is checked and reviewed; application tests run before integration and again before production deployment. Merging to `main` starts the release pipeline, but deployment cannot run unless tests pass. Terraform runs only when infrastructure code changes. Mano's deployment keeps the previous release, checks application health, and restores the previous version if the new version is unhealthy. We demonstrate test failure and rollback independently in a safe test environment.

---

## 11. Important implementation caveats

- This repository was empty when this guide was prepared. The Node/npm commands and app-at-root assumption are templates and must be reconciled with M1/M2's actual application.
- Do not enable required status checks until the corresponding workflow has run and GitHub displays the check name.
- Do not commit credentials, private SSH keys, Terraform state, or environment files containing secrets.
- The Terraform starter requires valid Azure configuration, reviewed permissions, budget checks, and remote state before team use.
- Restrict SSH. Use HTTPS/TLS and managed secrets for any real internet-facing service.
- Pin third-party GitHub Actions to reviewed commit SHAs for a hardened production pipeline; the readable version tags above are introductory examples.
- Use production environment approvals and an infrastructure approval gate where required by the organization's risk policy.
