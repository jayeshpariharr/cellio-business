# Cellio Business — Electronics Business Operating System (v2.0)

Independent, capability-driven, role-based, responsive business operating system for electronics retailers, used-device dealers, recommerce buyers, wholesale traders, and repair workshops.

> **Important Prototype Status:** Interactive client-side React + Vite application storing demo or clean workspace records in `localStorage` (`cellio_business_state_v2`). Real multi-user authentication, server-side RBAC enforcement, transactional stock locking, payment gateways, IVR relay/WhatsApp APIs, and encrypted KYB verification require a backend API (see `docs/ARCHITECTURE.md` and `docs/SECURITY_AND_PRIVACY.md`).

The existing consumer-facing Cellio platform ([local-electronics-prototype](https://jayeshpariharr.github.io/local-electronics-prototype/)) remains **strictly read-only and unmodified**.

## Key Architecture (v2.0)
Four strictly separated controls:
1. **13 Composable Business Capabilities** (`src/constants/config.js`) — determine relevant workflows (`sell_new`, `sell_used`, `sell_accessories`, `buy_used_c2b`, `accept_exchanges`, `repair_services`, `device_inspections`, `source_spare_parts`, `buy_wholesale`, `sell_wholesale`, `build_custom_pcs`, `multi_branch`, `partner_outlet`).
2. **15 RBAC User Roles** — determine authorized actions & visibility of purchase costs, margins, finance, and payroll.
3. **Commercial Entitlements** (`src/pages/Entitlements.jsx`) — optional pilot plans (Core Business OS ₹0 always included; proposed ₹999/10 listings, ₹499–₹599/mo zero-commission repair plan, 1d–1m local ads).
4. **KYB Verification Tier** — independently gates public marketplace publishing & C2B acquisition bidding.

## Modules (22 Routed Pages + Auth/Onboarding)
- **Overview:** Action-First Home (`Needs Attention Today` queue, real derived charts, `dateFilter`-wired KPIs, dismissible setup checklist).
- **Sell:** Extensible 16-category Product Catalogue & Inventory (separate `imei` / `serial` / `none` tracking, category specs, Stock FSM guards, RFC-4180 CSV import, stock confirmation), Marketplace Listings & `VM-XXXX` Holds, Customer Inquiries & `REQ-XXXX` Quotes (anti-bypass contact-leak check), POS Billing (split-payment remainder fix, configurable GST, A4/80mm thermal print, split-mode reversals).
- **Acquire Devices:** C2B Sell Requests & Blind Bidding (`VM-S*` → verified handover → RePick), RePick & Exchange Inventory (photo & ready-for-sale publish gates, `isSampleVideo` flag, duplicate-IMEI checks across stock & RePick).
- **Buy for Business:** B2B Wholesale Discovery, Multi-Supplier RFQs & Quote Comparison → one-click Purchase Orders, Purchases & Suppliers.
- **Repair & Services:** `RPR-XXXX` Repair Leads (masked IVR relay model), Repair Jobs (Kanban & table, technician role scoping, 18-point diagnosis + post-repair QC checklist, water-damage warranty default `0`, single-deduct spare parts, double-invoice guard, auto-linked customer Udhari), Spare Parts Inventory, Service Catalogue, Workshop Tools & Outsourced Repairs.
- **Manage Business:** Customers & Udhari, Operational Finance & Daily Cash Closing, Staff / Attendance / Payroll (hidden by default for solo techs), Reports & Audit Log, Settings (Business Profile editor, Capabilities, Modules, Admin Review Simulator, Tax rules, EN/HI/GU, backup/reset).
- **Grow:** Brand Schemes, Cellio Ads (lowercase `cellio_ad_campaigns_v1` contract + category-specific placement IDs + `festive` theme + separated Admin Review Simulator), Plans & Verification Entitlements.

## Local Development & Build
```bash
npm install
npm run dev
npm run build
```

## Documentation
- [docs/GOVERNANCE_AND_AUDIT.md](docs/GOVERNANCE_AND_AUDIT.md) — Independent audit findings, cross-department conflicts, resolutions & remaining backlog.
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- [docs/INTEGRATION_CONTRACT.md](docs/INTEGRATION_CONTRACT.md)
- [docs/SECURITY_AND_PRIVACY.md](docs/SECURITY_AND_PRIVACY.md)
