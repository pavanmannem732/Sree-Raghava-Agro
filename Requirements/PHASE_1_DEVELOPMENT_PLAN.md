# Sri Raghava Biotech — Farmer Credit Management App
## Phased Development Roadmap (Web + Android)

**Tech Stack**
- **Frontend (Web + Android):** React + TypeScript + Vite + Tailwind CSS + Capacitor (for native Android APK)
- **Backend API:** Python 3.11 + FastAPI + Pydantic + SQLAlchemy / Psycopg
- **Database:** Supabase PostgreSQL (with SQL migrations & audit logging)
- **Branding:** `sri raghava logo.png` (Deep Blue `#005A9C` & Biotech Teal `#00B884`)

---

## Phase 1 — Essential MVP (Current Focus)
Goal: Enable **Dealers** (Android-first + Web) and **Company Administrators** (Web) to manage farmer profiles, shared credit history, sales, partial/multiple payments, alerts, and basic reports.

### Step-by-Step Execution Plan
1. **Step 1: Project Scaffolding & Supabase Postgres Schema**
   - Folder structure (`Backend/`, `Frontend/`, `Requirements/`).
   - Complete PostgreSQL schema (`001_initial_schema.sql`) with tables for `users`, `dealers`, `products`, `farmers`, `farmer_consents`, `credit_sales`, `credit_sale_items`, `payments`, `credit_adjustments`, `alerts`, and `audit_logs`.
   - Seed data script for Company Admin, sample Dealers, and Product Master.
2. **Step 2: Backend Core, Auth & Master Data**
   - FastAPI app with CORS, config, and Supabase Postgres connection.
   - Mobile + PIN / OTP (dev OTP mode) login, JWT tokens, and Role-Based Access Control (`company_admin`, `dealer_owner`, `dealer_staff`).
   - Admin endpoints: Dealer approval/management, Product Master CRUD, User management.
3. **Step 3: Backend Farmer, Credit Ledger, Payments & Reports**
   - Farmer registration with auto-generated `Farmer ID` (`SRB-F-XXXXX`), mobile number duplicate detection, consent tracking, and authorized mobile update.
   - Credit Sale creation (multi-item bill, due date, auto status).
   - Payment recording (full, partial, multiple installments per bill, Cash/UPI/Bank/Other + reference).
   - Reversal / Credit Note adjustments (no silent deletes) + automatic `audit_logs`.
   - Consolidated Farmer Credit Snapshot & dealer-wise summary.
   - In-app Alerts & Risk Indicators (due soon, overdue, multi-dealer exposure, credit limit warning).
   - Basic Reports (dealer-wise, farmer-wise, overdue list, daily/monthly collections, product-wise sales).
4. **Step 4: Frontend Core, Branding & Role Shell**
   - React + Vite + Tailwind + Capacitor setup (`sri raghava logo.png` integrated).
   - Login screen (Mobile + PIN/OTP), role-based routing (Dealer App vs. Admin Portal).
   - Responsive layout: bottom navigation on mobile/Android, sidebar on Web.
5. **Step 5: Dealer Workflows (Android + Web)**
   - Home Dashboard (sales, collections, overdue, alerts).
   - Search Farmer (by Mobile / Farmer ID) & Add Farmer (with instant duplicate detection & consent capture).
   - Farmer Profile (consolidated balance, dealer-wise summary, risk indicators, ledger).
   - Add Credit Sale & Add Payment (full/partial).
6. **Step 6: Company Admin Web Portal & Reports**
   - Dealer Approval & Management.
   - Product Master Management.
   - Network-level Reports & Audit Log viewer.
7. **Step 7: Verification & Android Sync**
   - Backend API tests (`pytest`).
   - Frontend production build & Capacitor Android project sync (`npx cap sync android`).

---

## Phase 2 — Enhancements (Planned Next)
- SMS / WhatsApp automated alerts
- Farmer Self-Service View (optional farmer login to view balances & raise queries)
- Bill / receipt image upload (Supabase Storage)
- Excel / PDF report export & bulk import
- Configurable credit limits per farmer / network
- Advanced analytics

## Phase 3 — Expansion (Future)
- Accounting / ERP integration
- Telugu + English multi-language UI
- Online payment links (UPI intent / gateway)
- Offline mode with background sync
- Product inventory integration & multi-district expansion
