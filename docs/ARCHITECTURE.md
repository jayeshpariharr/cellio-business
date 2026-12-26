# Architecture — Cellio Business

## 1. Design Principles
- **Independent Value First:** Merchants and independent technicians get complete day-to-day operational utility even with zero marketplace enquiries.
- **Single Source of Truth:** Shared customers, suppliers, employees, branches, and finance ledger serve both retail and repair operations without duplicated records.
- **Business Type ≠ User Role:** Business mode controls *which modules are enabled*; RBAC roles control *what actions and sensitive fields a user may access*.
- **Additive Module Evolution:** Enabling or disabling a module in Settings preserves all underlying records.

## 2. Application Structure
- `src/constants/config.js` — Modes, sizes, module registry, RBAC permission matrix, enums, ad placements, tax rule defaults.
- `src/constants/seedData.js` — Realistic demo dataset generators for `retail`, `repair`, `solo_repair`, and `both`.
- `src/i18n/translations.js` — English (`en`), Hindi (`hi`), and Gujarati (`gu`) translation tables.
- `src/context/BusinessContext.jsx` — Unified reactive state store persisted to `localStorage` (`cellio_business_state_v1`) with atomic cross-module operations (`completeSale`, `reverseInvoice`, `consumePartOnJob`, `invoiceRepairJob`, `updateReservationStatus`, `convertLeadToJob`, `receiveUdhariPayment`).
- `src/components/` — Reusable UI primitives, official Cellio logo wrapper, SVG chart components, and adaptive desktop/mobile layout shell.
- `src/pages/` — 18 dedicated feature modules covering Retail, Repair, Shared CRM/Finance/Team, Growth/Marketplace/Ads, Reports, and Settings.

## 3. Atomic Data Integrity Rules
1. **POS Checkout:** Checks stock → prevents duplicate IMEI sale → marks unit `Sold` (or decrements qty) → updates `publicQty` and auto-unpublishes at `0` → posts income ledger entries → updates customer Udhari → appends audit trail.
2. **Repair Spare Parts Single Deduction:** `Reserve` adjusts `reservedQty` only. `Consume` deducts actual stock **exactly once** and flags `consumed: true`. Generating the repair invoice bills consumed parts and flags `billed: true` **without re-deducting inventory**.
3. **Returns & Reversals:** Never silently delete finalized invoices. Sales returns issue a Credit Note (`CN-XXXX`), restore serialized units to `Returned`, post a refund/reversal finance entry, and adjust customer Udhari.

## 4. Production Backend Roadmap
To move from this frontend prototype to production:
- Replace `localStorage` state with PostgreSQL + transactional REST/GraphQL API.
- Enforce RBAC, tenant isolation (`business_id`), and field-level redaction server-side.
- Add idempotency keys, row-level locking (`SELECT ... FOR UPDATE`), and optimistic versioning for stock & reservation sync.
- Integrate encrypted object storage (device intake photos, ownership docs, GST verification) and verified messaging gateways (WhatsApp Business API / SMS).
