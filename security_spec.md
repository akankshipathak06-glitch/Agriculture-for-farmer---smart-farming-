# Security Specification — Agriculture Fertilizer – Smart Farming

## 1. Data Invariants
1. **Default-Deny Catch-All**: Any path not explicitly matched is denied (`allow read, write: if false;`).
2. **Verified Auth & Bootstrapped Admin**: All standard authenticated writes require `request.auth != null && (request.auth.token.email_verified == true || request.auth.token.phone_number != null)`. Admin access is granted strictly to verified bootstrapped admin email (`aabhishekkumarpathak@gmail.com` with `email_verified == true`) or existence of `/admins/$(request.auth.uid)`.
3. **PII Isolation**: `/farmers/{uid}`, `/subscriptions/{paymentId}`, `/orders/{orderId}`, `/complaints/{complaintId}`, `/diagnoses/{diagnosisId}`, and `/profitCalculations/{calcId}` contain personal farmer data (mobile, address, coordinates, financial/farm data) and are strictly readable only by the owning `uid` (`resource.data.uid == request.auth.uid`) or `isAdmin()`.
4. **Immutable Ownership & Timestamps**: `uid`, `id`, and `createdAt` cannot be modified after creation (`incoming().uid == existing().uid && incoming().createdAt == existing().createdAt`). `createdAt == request.time` on create; `updatedAt == request.time` on update.
5. **Action-Based Updates & Terminal State Locking**: Orders cannot transition back from terminal states (`delivered`, `cancelled`) by non-admins; non-admins can only cancel a `placed` order. Farmers cannot create fake `paid` products or alter store prices/catalogs (`/products`, `/guides`, `/schemes`, `/notifications` write restricted to `isAdmin()`). All external scheme URLs (`officialUrl`, `applyUrl`, `statusCheckUrl`) must enforce `https://`.
6. **Path Variable Hardening & Strict Field Bounds**: All document IDs match `^[a-zA-Z0-9_\\-]+$` with length `<= 128`. Every string and bounded array has explicit `.size()` constraints; `hasAll` + `hasOnly` prevents shadow fields.

## 2. The "Dirty Dozen" Payloads (Adversarial Tests)
1. **Shadow Field Injection on Farmer Profile**: Create `/farmers/{uid}` with extra field `isAdmin: true` -> **REJECTED** (`hasOnly` check).
2. **Identity Spoofing on Diagnosis**: Create `/diagnoses/d1` with `uid: "other_user"` -> **REJECTED** (`incoming().uid == request.auth.uid`).
3. **Unverified Email Admin Spoof**: Read `/farmers/other` with unverified email token matching admin email -> **REJECTED** (`email_verified == true` required).
4. **PII Blanket List Scraping**: Query `/farmers` as a non-admin user -> **REJECTED** (`allow list: if isAdmin()`).
5. **ID Poisoning Attack**: Create `/diagnoses/<1500-char-junk-id>` -> **REJECTED** (`isValidId` length `<= 128` and regex).
6. **Unauthorized Product Creation**: Non-admin attempts `create` on `/products/p1` -> **REJECTED** (`isAdmin()` required).
7. **Price Manipulation on Order**: Order `itemsSummary` > 20 items or invalid `orderStatus: "delivered"` on create -> **REJECTED** (`orderStatus == 'placed'`, bounded array).
8. **Order Terminal State Tampering**: Farmer updates an already `delivered` order back to `cancelled` -> **REJECTED** (terminal state lock + `existing().orderStatus == 'placed'`).
9. **Timestamp Backdating**: Create `/diagnoses/d2` with client-forged past `createdAt` -> **REJECTED** (`incoming().createdAt == request.time`).
10. **Complaint Admin Response Tampering**: Farmer sets `adminResponse` or `status: 'resolved'` on complaint creation -> **REJECTED** (`status == 'open' && adminResponse == ''`).
11. **Unbounded Array Exhaustion**: Farmer profile `mainCrops` array with 500 entries -> **REJECTED** (`mainCrops.size() <= 10`).
12. **Cross-User Order Read**: User B attempts `get` on `/orders/order_of_user_A` -> **REJECTED** (`resource.data.uid == request.auth.uid`).
