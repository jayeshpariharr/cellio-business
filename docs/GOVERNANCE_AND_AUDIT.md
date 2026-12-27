# Cross-Department Governance, Audit Findings & Resolution Log

> **Honest Method Disclosure:** Reviews below were conducted via **separate AI specialist review agents** inspecting source code (`cellio-business` v1.0 and read-only `local-electronics-prototype`). They are **not** independent human experts, real merchant interviews, or production penetration tests.

## 1. Key Findings Identified in v1.0 Audit (All P0 Fixed in v2.0)

| Priority | Finding | Resolution in v2.0 |
|---|---|---|
| **Critical** | Ad sync wrote Title Case `'Active'` to `cellio_ad_campaigns_v1` while consumer `ads-engine.js` required strict `'active'`, wiping consumer seed ads on mount. | Normalized all ad statuses to lowercase, added category-specific `placementId` mapping + `'festive'` theme + `freqCap`, and prevented overwriting consumer seed campaigns when no business ads are active. |
| **High** | `completeSale` lacked inside-transaction stock/status validation; `RetailInventory` allowed illegal `Sold → Available` manual flip; manual zeroing left `published: true`. | Added `STOCK_STATE_TRANSITIONS` FSM, inside-updater `completeSale` validation (incl. reservation match check), and auto-unpublish at `0` stock. |
| **High** | `invoiceRepairJob` lacked duplicate-invoice guard and overpayment cap; `computeEstimateTotal` mixed reserved + consumed parts; `reservePartOnJob` allowed over-reservation; walk-in/lead repairs could silently drop Udhari when `customerId === ''`. | Added `if (job.invoiced) return`, capped `paidNow <= remainingDue`, reconciled consumed vs reserved parts clearly, guarded `qty - reservedQty`, and auto-created/linked `customerId`. |
| **High** | `Dashboard.jsx` used hardcoded Mon–Sat chart bars, ignored `dateFilter`, mislabeled all-time repair income as `"Today's"`, and omitted `Bank Transfer`. | Replaced with real derived invoice series, wired `dateFilter` & `activeBranchId`, separated accrual retail billed vs cash repair collected, added `Bank Transfer`, and placed **"Needs Attention Today"** action inbox first. |
| **Medium** | `POSBilling` blank split-payment defaulted to full `grandTotal`; `reverseInvoice` didn't restore `publicQty`, split refund modes, or log `stockMovements`; `checkDuplicateIMEI` skipped `imei2`, `repickDevices`, and CSV batches. | Fixed remainder math, split-mode reversals, `stockMovements` logging, cross-entity duplicate identifier check, and RFC-4180 CSV parser with batch `Set` dedup. |
| **Medium** | Empty `technician` job filter in `RepairJobs.jsx`; `App.jsx` skipped `isModuleEnabled`; missing `Business Profile` tab in Settings; `switchDemoPreset` wiped data without confirmation; `TAX_RULES_DEFAULT` duplicated. | Fixed technician scoping, added `isModuleEnabled` guard in `App.jsx`, added Profile editor + confirm dialog, unified `taxRules` source of truth, and wired toggles to POS & Repair billing. |

## 2. Recorded Cross-Department Disagreements & Resolutions
1. **3 Presets vs. 13 Composable Capabilities:** Retail Ops preferred fast 3-button onboarding; B2B Strategist & Principal Architect demanded flexible multi-capability shops. **Resolution:** Retained 4 quick-start templates that populate an editable `capabilities[]` array of 13 composable capabilities.
2. **Merchant Ad Approval vs. Trust & Safety:** Product wanted effortless demo testing; Trust & Safety flagged merchant self-approval as unsafe. **Resolution:** Removed direct merchant approval and gated it behind an explicit, clearly labeled `Platform Admin Review Simulator` toggle in Settings.
3. **Full Double-Entry / Escrow vs. Asset-Light Founding Team (CEO/CTO):** Finance/B2B specialists proposed richer ERP accounting; CEO/CTO enforced asset-light maintainability. **Resolution:** Retained transparent **Operational Finance Tracking** (with CSV exports for CA/Tally) while shipping practical **C2B Acquire Devices / Blind Bidding** and **B2B Wholesale / RFQ → PO** workflows.
4. **Action-First Home vs. Chart-Heavy Overview:** Analytics favored KPI grids; Merchant Advocate demanded daily triage. **Resolution:** Placed **"Needs Attention Today"** and quick actions above derived charts + added a dismissible Setup Checklist for clean-start workspaces.

## 3. Remaining Gaps & Production Requirements (Next Phases)
- Replace client `localStorage` with backend API, tenant isolation, server-enforced RBAC, and transactional stock locking (`SELECT ... FOR UPDATE`).
- Replace external GSMArena hotlinks with managed media storage + real device photo/video uploads for RePick & C2B requests.
- Add automated unit/integration test suite (Vitest) covering FSM transitions, checkout, reversals, repair billing, and ad-sync serialization.
- Conduct real usability interviews with local Vapi / Daman / Silvassa retailers and technicians (English, Hindi, Gujarati).
