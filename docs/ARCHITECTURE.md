# Architecture — Cellio Business (v2.0)

## 1. Core Principles
- **Independent Operational Value:** Core Business OS (`₹0 / month`) works independently of marketplace lead volume.
- **Single Source of Truth:** Shared customers, suppliers, employees, branches, and operational finance ledger serve retail, recommerce, wholesale, and repair together.
- **4-Way Separation:** Business Capabilities ≠ Staff RBAC Roles ≠ Commercial Entitlements ≠ KYB Verification Tier.
- **Strict Repo Isolation:** `cellio-business` is developed and deployed independently from `local-electronics-prototype` (read-only reference).

## 2. Application Structure
- `src/constants/config.js` — 13 `BUSINESS_CAPABILITIES`, 4 quick-start presets, 15 `ROLES` & `DEFAULT_PERMISSION_MATRIX`, `ENTITLEMENT_PLANS`, `VERIFICATION_TIERS`, 16 `CATEGORY_SCHEMAS`, `STOCK_STATE_TRANSITIONS` FSM, single-source `TAX_RULES_DEFAULT`, consumer-aligned ad/area/placement enums, and `hasContactLeak()`.
- `src/constants/seedData.js` — `createSeedState()` (demo sandbox) and `createCleanState()` (real empty workspace with zero fake sales).
- `src/i18n/translations.js` — English (`en`), Hindi (`hi`), and Gujarati (`gu`) labels.
- `src/context/BusinessContext.jsx` — Unified `localStorage`-persisted store (`cellio_business_state_v2`) with collision-safe monotonic ID counters (`idCounters`), FSM guards, ad-sync contract adapter, read-only consumer bridge (`syncFromConsumerDemo`), and cross-module atomic operations.
- `src/pages/` — 22 routed feature pages + `AuthOnboarding.jsx`.

## 3. Enforced Data Integrity Rules (Client-Side Prototype)
1. **Stock State FSM:** `Sold` units cannot be manually flipped back to `Available` (must use `reverseInvoice` → Credit Note `CN-*`). `Reserved` units cannot be sold unless `fulfillingReservationId` matches. Manual status changes that reduce available stock to `0` automatically pause public listings.
2. **POS Atomic Checkout & Split Refunds:** `completeSale` validates every serialized unit & non-serialized quantity inside the state updater. `POSBilling` resolves blank split-payment rows to `remainingBalance`. `reverseInvoice` restores non-serialized `publicQty`, splits refund entries across original payment modes, and logs `stockMovements`.
3. **Repair Billing & Single-Deduct Parts:** `reservePartOnJob` verifies `qty - reservedQty >= requested`. `consumePartOnJob` deducts stock exactly once. `invoiceRepairJob` blocks duplicate invoicing (`if (job.invoiced)`), caps `paidNow <= remainingDue`, bills only consumed parts, and auto-creates/links a `customerId` whenever `due > 0`.
4. **Duplicate Identifier Guard:** `checkDuplicateIMEI` checks `imei1`, `imei2`, and `serial` across both `products` and `repickDevices`, plus batch-level `Set` deduplication in RFC-4180 CSV imports.

## 4. Production Backend Roadmap
Replace client `localStorage` with PostgreSQL + transactional API enforcing tenant isolation (`business_id`), row-level locking (`SELECT ... FOR UPDATE`), idempotency keys, server-side RBAC field projection, IVR/WhatsApp relay webhooks, encrypted KYB object storage, and platform-admin moderation services.
