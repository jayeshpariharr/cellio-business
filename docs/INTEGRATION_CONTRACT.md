# Integration Contract — Cellio Business ↔ Customer Marketplace

Cellio Business is strictly decoupled from the existing customer-facing Cellio prototype (`local-electronics-prototype`). The customer platform is **not modified** by this repository.

## Shared Demo LocalStorage Keys
- `cellio_ad_campaigns_v1`: Active/Scheduled campaigns created in Cellio Business (`CMP-B*`) are mirrored cleanly into this shared key using the exact placement IDs (`HOME-HERO-01`, `CAT-HEADER-01`, `HOME-MID-01`, `SEARCH-CTX-01`, `LOCAL-AREA-01`, `FESTIVE-PKG-01`), areas (`gunjan`, `chala`, `gidc`, `vapi`, `daman`, `silvassa`, `valsad`), and categories supported by `ads-engine.js`.

## Public Data Projection (What Leaves Cellio Business)
When publishing a **Retail Product**, **RePick Unit**, or **Repair Service**, only public fields are projected:
- Product title, brand, model, variant label, category, public price, available quantity, condition grade (`Pristine`/`Excellent`/`Everyday`), warranty summary, media.
- **Strictly excluded (never transmitted):** purchase prices, internal labour costs, profit margins, full IMEI/serial numbers, supplier names/ledgers, employee info, private customer PII, internal accounts.

## Repair Lead Privacy & Anti-Bypass
- Incoming Cellio repair leads display approximate area and a masked contact number (`+91 ••••• ••419`).
- Contact unlocking requires authorized acceptance conditions (and in production, server-enforced relay calling/messaging tokens).

## Production Synchronization Model
- Inventory add/sale/reservation/release triggers idempotent webhook/event updates (`stock.updated`, `listing.paused`, `reservation.confirmed`, `reservation.released`).
- Offline operations queue locally and mark guaranteed online availability as paused until reconnected and reconciled by the server.
