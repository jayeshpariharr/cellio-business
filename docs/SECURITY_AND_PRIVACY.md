# Security, Privacy & Transparency Notes

## Prototype Scope
- All accounts, invoices, leads, GST numbers, and financial figures are **demo data** stored locally in your browser.
- Do **not** enter real passwords, Aadhaar/PAN, bank credentials, or sensitive customer personal data in this static frontend prototype.

## Privacy & Ethical UX Safeguards Built In
- **No continuous GPS tracking or biometric collection** in Staff & Attendance.
- **No fake originality claims** on spare parts — unverified replacements default to `Compatible replacement`.
- **No false "fully tested" claims** — incomplete diagnosis checklists visibly warn how many checks remain `Not Tested`.
- **No IMEI-alone ownership claims** — RePick tracks invoices/declarations separately from IMEI.
- **Customer consent flags** tracked for payment and repair status reminders.
- **Outsourced repair custody** masks customer phone/address from external workshops.
- **Operational finance disclaimer** distinguishes operational cash tracking from statutory double-entry accounting.

## Required Production Security Controls
1. Server-side authentication (OTP/OAuth/MFA) with hashed credentials and HttpOnly secure sessions.
2. Backend-enforced RBAC middleware & tenant isolation (`business_id`, `branch_id`) on every API route and DB query.
3. Field-level projection so purchase prices, margins, payroll, and private contacts are never sent to unauthorized roles.
4. Strict CSP headers, rate limiting, audit immutability, encrypted backups, and DPDP-aligned retention/deletion policies.
