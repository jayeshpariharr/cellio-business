# Integration Contract — Cellio Business ↔ Consumer Prototype

Cellio Business remains decoupled from `local-electronics-prototype` (read-only).

## 1. Shared LocalStorage Demo Keys
| Key | Direction | Contract Notes |
|---|---|---|
| `cellio_ad_campaigns_v1` | Business → Consumer | **Fixed in v2.0:** Strict **lowercase** statuses (`active`, `pending`, `paused`, `rejected`, `expired`), category-specific `placementId` (`CAT-NEW-01`, `CAT-REPICK-01`, `CAT-SELL-01`, `CAT-ACC-01`, `CAT-AUDIO-01`, `CAT-LAPTOP-01`, `CAT-TABLET-01`, `CAT-REPAIR-01`), `img`/`img2`/`mobileImg`, `freqCap`, and `history: [{ at, status, note }]`. Never wipes consumer `SEED_CAMPAIGNS` when business has no active ads. |
| `vapi_market_demo_v1` | Consumer → Business (Read-Only Pull) | Manual `"Pull Consumer Holds / Requests"` reads `VM-XXXX` holds, `REQ-XXXX` price-on-request quotes, and `RPR-XXXX` repair requests without modifying consumer state. |
| `cellio_business_state_v2` | Business Internal | Isolated v2 workspace state (never leaks internal costs/margins/IMEIs). |
| `cellio_onboarding_draft_v1` | Business Internal | Persists 8-step onboarding wizard progress across refreshes; cleared on launch. |

## 2. Public Projection Rules
Only public fields may leave Cellio Business for consumer listings/services: title, brand, model, variant label, category, public specs (excluding IMEI/serial), public price, available quantity, honest cosmetic grade (`Pristine` / `Excellent` / `Everyday`), `isSampleVideo` vs actual video flag, and warranty summary.

Never exposed publicly: purchase cost, profit margins, full IMEI/serial numbers, supplier names/ledgers, employee info, internal cashbook, or private customer contact data.

## 3. Anti-Price-War & Anti-Bypass Alignment
- Consumer holds (`VM-XXXX`) list the shop's fair-rotation listed price (`₹0` charged online — no haggling/lowest-price race on new phones).
- Unpriced models (`price <= 0`) route strictly to `REQ-XXXX` price-on-request inquiries.
- `hasContactLeak()` blocks phone numbers, emails, and WhatsApp/Telegram handles inside inquiry quotes (allowing pure 15-digit IMEIs).
- Repair leads (`RPR-XXXX`) use masked IVR relay format (`+91 80-4710-XXXX`) and C2B sell requests (`VM-S*`) keep seller contact & IMEI hidden until offer acceptance.
