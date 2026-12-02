# ExamProfile — Stage 2 Environment Inspection Report

**Generated:** 2026-12-02 21:36 IST  
**Branch:** `stage-2/database-foundation` (checkpoint `5207c72`)  
**Backup:** `d:\pro\backups\ExamProfile_pre_stage2_20261202_213035.zip` (1,973,047 bytes, 154 entries)

---

## 1. Windows & Hardware Summary

| Property | Observed Value |
| :--- | :--- |
| **OS** | Microsoft Windows 11 Home Single Language |
| **Version / Build** | `10.0.26300` / Build `26300` |
| **Architecture** | `64-bit` (`AMD64`) |
| **CPU** | 12th Gen Intel(R) Core(TM) i5-12500H (12 Cores, 16 Logical Processors) |
| **Hypervisor Present** | `True` (`HvHost` Running, `vmcompute` Running; `VirtualizationFirmwareEnabled` reports `False` in root WMI partition because the hypervisor is already active) |
| **Total RAM** | `15.70 GB` |
| **Free RAM (at inspection)** | `2.70 GB` |

---

## 2. Storage Inspection

| Drive | Used (GB) | Free (GB) | Assessment |
| :--- | ---: | ---: | :--- |
| `C:` | 164.15 | **10.02** | **Critically tight** — must avoid storing Docker images, VHDX disks, PostgreSQL volumes, or installers here. |
| `D:` | 35.95 | **114.05** | **Healthy** — primary target for Docker Desktop, WSL data, virtual disk images, and PostgreSQL persistent volume. |
| `E:` | 38.54 | 111.46 | Healthy (unused for this setup). |

---

## 3. WSL 2 Health & Version

| Check | Result |
| :--- | :--- |
| `wsl --version` | WSL `2.4.13.0`, Kernel `5.15.167.4-1`, WSLg `1.0.65`, MSRDC `1.2.5716` |
| `wsl --status` | Default Version: `2` (WSL 1 disabled; Store/MSIX WSL 2 active) |
| `wsl --list --verbose` | `Windows Subsystem for Linux has no installed distributions.` |
| `WSLService` | `Running` (`Automatic`) |
| `vmcompute` | `Running` (`Manual`) |
| `HvHost` | `Running` (`Manual`) |
| `VirtualMachinePlatform` | `InstallState = 1` (Enabled) |
| `HypervisorPlatform` | `InstallState = 2` (Disabled; not required for WSL 2) |
| `Microsoft-Windows-Subsystem-Linux` (legacy) | `InstallState = 2` (Disabled; modern Store WSL 2.4.13.0 is installed instead) |

**Diagnosis of prior `Wsl/Service/E_UNEXPECTED`:** Currently `WSLService` is running cleanly and `wsl --version` / `wsl --status` / `wsl --list --verbose` execute with exit code `0` and no `E_UNEXPECTED` error. WSL version `2.4.13.0` exceeds the minimum `2.1.5` requirement. No destructive WSL reset or unregistration is needed.

---

## 4. Docker & PostgreSQL Status

| Component | Status |
| :--- | :--- |
| `docker` CLI / Docker Desktop | Not installed (`C:\Program Files\Docker`, `C:\ProgramData\Docker`, `%LOCALAPPDATA%\Docker` all `False`) |
| PostgreSQL (native or service) | Not installed (no `*postgres*` services) |
| Target D: directories (`D:\DevTools\DockerDesktop`, `D:\DockerData`, `D:\Temp`) | Do not exist yet (`False`) |

---

## 5. Safety Gate Assessment

- **D: free space (114.05 GB):** Sufficient.
- **Hardware virtualization / Hypervisor:** Active (`HypervisorPresent: True`, `VirtualMachinePlatform = 1`).
- **WSL 2 health:** Healthy (`2.4.13.0`, `WSLService` Running, no distributions to risk).
- **Windows compatibility:** Windows 11 64-bit Build 26300 is supported by Docker Desktop for Windows (WSL 2 backend).
- **RAM constraint (15.70 GB total, 2.70 GB currently free):** Must configure conservative WSL 2 / Docker Desktop memory limits (~4 GB) so the host remains responsive.

**Gate Result:** PASSED — safe to proceed with D: directory creation and official Docker Desktop download/verification.
