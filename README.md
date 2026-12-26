# Cellio Business — Retail & Repair Business Operating System

Independent, role-based, responsive business management web application built for mobile phone retailers, electronics shops, repair technicians, and combined retail + repair businesses.

> **Important Prototype Status:** This repository is a complete, interactive frontend application running client-side with clearly labelled **Demo Data** stored in `localStorage`. Real multi-user authentication, server-side RBAC enforcement, live marketplace stock locking, payment gateways, SMS/WhatsApp messaging, and encrypted KYC verification require a production backend API (see `docs/ARCHITECTURE.md` and `docs/SECURITY_AND_PRIVACY.md`).

The customer-facing Cellio marketplace (`https://jayeshpariharr.github.io/local-electronics-prototype/`) remains **completely separate and unmodified**.

## Key Capabilities
- **Adaptive 3-Mode Business OS:** Switch cleanly between **Mode A (Mobile & Electronics Shop)**, **Mode B (Repair & Technician)** (including a simplified **Solo Technician** preset without payroll/attendance clutter), and **Mode C (Retail + Repair)** sharing customers, finance, staff, and branches.
- **Separate Business Type & RBAC Roles:** Business mode selects enabled modules; user role (`owner`, `store_manager`, `workshop_manager`, `sales_exec`, `cashier`, `inventory_mgr`, `technician`, `senior_tech`, `receptionist`, `accountant`, `marketing_mgr`, `brand_promoter`, `custom`) enforces access to purchase costs, margins, financials, and payroll.
- **8-Step Onboarding Flow:** Account → Business Type → Size → Business Info → Modules → Setup Method → Verification placeholder → Launch.
- **3-Level Retail Inventory:** Product Model → Variant → Individual IMEI-serialized units (with duplicate IMEI validation) + quantity-based stock for non-serialized accessories. Includes CSV import/export, branch transfers, ageing/dead stock, and one-click `List on Cellio`.
- **Counter POS & Billing:** IMEI/barcode search, split/partial/EMI/credit/exchange payments, configurable GST toggle, printable **A4 & 80mm thermal** invoices/quotations, and sales return reversals with credit notes.
- **Dedicated Repair Suite:** Kanban & Table repair lifecycle (10 workflow stages + exception states), intake receipt printing, 18-point diagnosis checklist (honest `Not Tested` tracking), estimate builder & approval, single-deduct spare parts (`Consume` deducts once; billing never double-deducts), repair warranties & claims, workshop tools (separate from spare parts), and privacy-safe outsourced repair custody tracking.
- **Service Catalogue & Cellio Repair Leads:** Publish public service listings without exposing internal costs/margins; respond to repair leads with masked contact protection until accepted, and convert leads to repair jobs in one click.
- **Shared CRM & Udhari, Purchases & Suppliers, RePick & Exchange, Staff/Attendance/Payroll (no forced GPS/biometrics), Operational Finance & Daily Cash Closing, Brand Schemes, Cellio Ads (10-option campaign wizard synced to `cellio_ad_campaigns_v1`), Reports, and Multi-language UI (English, Hindi, Gujarati).**

## Local Development
```bash
npm install
npm run dev
```

## Production Build & GitHub Pages Deployment
```bash
npm run build
```
A GitHub Actions workflow is included at `.github/workflows/deploy.yml` to build and deploy `./dist` to GitHub Pages automatically on push to `main`.

## Documentation
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- [docs/INTEGRATION_CONTRACT.md](docs/INTEGRATION_CONTRACT.md)
- [docs/SECURITY_AND_PRIVACY.md](docs/SECURITY_AND_PRIVACY.md)
