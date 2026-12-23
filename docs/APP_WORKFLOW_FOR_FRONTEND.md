# MIV Mission App — Workflow & Screen Guide for Frontend Design

> Source of truth: the NestJS API in this repo. Everything below is derived from the
> controllers, services, entities, and permission catalog. Use it to plan screens, roles,
> and user flows.

---

## 1. What the app is

A mission-support platform with **three kinds of users**:

| Role                                                                              | Who they are      | What they do                                                                                                |
| --------------------------------------------------------------------------------- | ----------------- | ----------------------------------------------------------------------------------------------------------- |
| **Admin** (Super administrator, Mission field manager, Verifier, Finance manager) | Back-office staff | Manage mission fields, verify records, assign missionaries, manage users/roles, view donations & reports    |
| **Missionary**                                                                    | Field worker      | Self-registers, waits for a mission-field assignment, then submits needs, family records, and newsletters   |
| **Supporter** (public / donor)                                                    | Visitor / donor   | No account. Browses verified mission fields & needs, donates via Stripe/Paystack, subscribes to newsletters |

**Auth model**

- JWT login (`POST /auth/login`) returns `accessToken` + `user { id, email, name, roles[{name}], missionaryId }`.
- The frontend should read the user's **roles** and **permissions** to show/hide menus.
  (Permissions are returned via the role/permission endpoints; the JWT identifies the user.)
- Public (no JWT): login, forgot/reset password, missionary signup, donation checkout, donation status by reference, newsletter subscribe/unsubscribe.
- Everything else requires a JWT.

---

## 2. Global navigation by role

```
Public (no login)
├── Home / Landing
├── Browse Mission Fields (verified only)
│   ├── Mission Field detail
│   │   ├── Needs list (verified only)
│   │   ├── Missionary history (posting timeline)
│   │   ├── Donate (Stripe / Paystack)
│   │   └── Subscribe to updates (newsletter)
│   └── Donate to a specific need
├── Donation result / status page (by reference)
├── Missionary Sign Up
├── Login
└── Forgot / Reset Password

Authenticated — Missionary
├── Dashboard
├── My Profile (bio, phone, photo, status)
├── My Mission Field (read-only; assigned by admin)
├── My Needs (submit new need, view status: pending/verified/rejected)
├── My Family (add/edit/delete family members)
├── Newsletter (compose & send to field subscribers)
└── Logout

Authenticated — Admin (menu items gated by permission)
├── Dashboard
├── Users (list/create/edit/deactivate)
├── Roles & Permissions (create role, assign permissions)
├── Mission Fields
│   ├── Admin list (all statuses)
│   ├── Create / Edit
│   ├── Verify / Reject (with note)
│   └── Detail (needs, missionaries, history, donors)
├── Needs
│   ├── Admin list per field
│   ├── Edit / Delete
│   └── Verify / Reject (with note)
├── Missionaries
│   ├── List / Detail / Edit / Delete
│   └── Assign Mission Field (with assigned date)
├── Family Members (create/edit/delete for a missionary)
├── Donations (list with filters: field, status, date range)
├── Reports
│   ├── Overview (totals, top fields, by country, top needs)
│   ├── Mission Field Summary
│   └── Mission Field Trends (monthly series)
├── Newsletter Subscribers (per field)
└── Logout
```

---

## 3. Core entities (for data-heavy screens)

**User** — `id, email, name, isActive, roles[], missionaryId?, familyMemberId?`

**Role** — `id, name, permissions[]` (system roles: Super administrator, Mission field manager, Verifier, Finance manager, Missionary, Family member; plus custom roles)

**MissionField** — `id, name, country, region, city, population, denomination, foundedAt, status (planned|planted|active), description, photoUrls[], verificationStatus (pending|verified|rejected), verificationNote, contactEmail`
→ relates to `needs[]`, `missionaries[]`, `missionaryPostings[]`, `donations[]`

**MissionFieldNeed** — `id, missionFieldId, type (building|water|medical|education|food|transport|equipment|other), description, targetAmount, amountRaised, priority (1–5, default 3), status (open|fulfilled), verificationStatus, verificationNote`
→ `amountRaised` auto-increments on successful donation; status auto-becomes `fulfilled` when raised ≥ target.

**Missionary** — `id, fullName, bio, photoUrl, email, phone, status (active|furlough|retired), assignedAt, missionFieldId?`
→ `familyMembers[]`, `postings[]`

**MissionaryPosting** — `id, missionaryId, missionaryName, missionFieldId, startedAt, endedAt, isCurrent`
→ History timeline; only one active (un-ended) posting per missionary.

**FamilyMember** — `id, fullName, relationship (spouse|child|other), dateOfBirth, photoUrl, missionaryId`

**Donation** — `id, reference (MIV-XXXXXXXX), donorName, donorEmail, amount, currency, missionFieldId, missionFieldNeedId?, provider (stripe|paystack), providerReference, status (pending|successful|failed|refunded)`

**NewsletterSubscription** — `id, email, missionFieldId, isActive, consentedAt, unsubscribedAt`

**MissionFieldNewsletter** — `id, missionFieldId, missionaryId, title, content, recipientCount, sentCount, failedCount, sentAt`

---

## 4. Detailed workflows

### 4.1 Login & password recovery

1. **Login** — email + password → `accessToken`, `user` (with roles).
2. **Forgot password** — enter email → always same message (don't reveal account existence). Email contains single-use link valid **30 minutes**.
3. **Reset password** — link lands on reset page with token → new password (`min 8 chars`).
4. On success, redirect to login.

### 4.2 Missionary self-registration (`POST /missionaries`, public)

1. Screen: **Missionary Sign Up** — full name, email, password, optional phone, bio.
2. On submit → creates both profile + login account, returns `accessToken` + `user`.
3. **Post-signup state:** profile has **no mission field** (`missionFieldId = null`).
   - Show an onboarding banner: _"Your profile is pending mission-field assignment."_
   - Missionary **cannot submit needs** until assigned.
4. Welcome email is sent (failure doesn't block signup).

### 4.3 Admin assigns a mission field to a missionary

1. Admin opens **Missionary detail**.
2. Action **Assign Mission Field** → choose mission field + optional assignment date (defaults today).
3. On save:
   - If missionary was previously on a field, that posting is **ended** at the new date.
   - New **posting** created (open-ended).
   - Assignment email sent to missionary.
4. Missionary's **My Mission Field** now shows the field, and needs submission unlocks.

> Reassignment date cannot be before the current posting start date.

### 4.4 Mission field lifecycle

1. **Create** (Mission field manager / admin) — name, country, region, city, population, denomination, foundedAt, status, description, photoUrls[], contactEmail.
   - Created as `verificationStatus = pending`.
2. Photos uploaded via `POST /uploads/image` (multipart, field name `file`; jpg/png/webp, ≤5 MB) → returns `{ url }`, then saved into `photoUrls`.
3. **Verify / Reject** (Verifier or Super admin) — choose `verified` or `rejected`, optional note.
   - Only **verified** fields appear in public browse, accept donations, and accept newsletter subscriptions.
4. Admin can **edit** any field, **delete** (blocked if missionary posting history exists).

### 4.5 Need lifecycle

1. **Submit** (Missionary only, assigned field only) — `missionFieldId` (must match active posting), `type`, `description`, `targetAmount`, optional `priority` (1–5).
   - Created as `verificationStatus = pending`.
2. **Verify / Reject** (Verifier) — status + optional note.
3. **Edit** (Mission field manager/admin) — description, target, priority, etc.
4. Public browse shows only **verified** needs, sorted by priority ascending.
5. On successful donation → `amountRaised` increases; if ≥ target → `status = fulfilled`.

### 4.6 Family members

- **Missionary** can add family members **only to their own profile** (`missionaryId` must equal token's missionaryId). Fields: fullName, relationship, dateOfBirth, photoUrl.
- **Admin** (Mission field manager with `family_members.create/update/delete`) can create/edit/delete for any missionary.
- Read: any logged-in user can view a missionary's family list.

### 4.7 Donation flow (public, no account)

1. Supporter opens a **verified** mission field (or a **verified** need).
2. **Donate** form: donorName, donorEmail, amount (major units, min 1), currency (3 letters), provider (`stripe` | `paystack`), optional missionFieldNeedId.
   - Stripe example currency `USD`; Paystack e.g. `GHS` (must be enabled on the account).
3. Submit → API returns `{ reference, checkoutUrl, status: "pending" }`.
4. **Redirect** donor to `checkoutUrl` (hosted checkout).
5. After payment, provider webhook updates donation status and sends **receipt** (success) or **failure notice** (failed). Large donations trigger an admin alert email.
6. Frontend **polls** `GET /donations/:reference` (public) to show final status: pending → successful / failed.
   > The redirect URL is NOT authoritative; always confirm via the reference status endpoint.
7. Admin **Finance** sees donations in **Donations list** (filters: missionFieldId, status, from/to, pagination).

**Screen states to design:** processing, success (show reference + receipt note), failed (retry option), pending (auto-refresh/poll).

### 4.8 Newsletter subscription (public)

1. On a **verified** mission field page → **Subscribe** form: email + consent checkbox.
2. Submit → returns `subscriptionId`. Re-subscribing same email+field reactivates it.
3. **Unsubscribe** → `DELETE /newsletter-subscriptions/:subscriptionId` (also reachable from email footer link).
4. Admin (with `newsletter_subscriptions.read`) can view **active subscribers** for a field (paginated).

### 4.9 Newsletter publishing

1. **Missionary** (assigned to a field) or **Super admin** opens **Compose Newsletter**.
2. Fields: title (≤200), content (markdown/plain text, ≤50000).
3. Submit → API emails every active subscriber of that field.
4. Response shows `recipientCount`, `sentCount`, `failedCount`, `sentAt`.
   - Show a result summary; failed deliveries are not auto-retried (flag for follow-up).

### 4.10 Users & roles (Super admin)

- **Users:** list, create (email, name, password, roleNames[], optional missionaryId/familyMemberId to link a profile), update, deactivate (soft — `isActive=false`). Welcome email on create.
  - Guardrail: cannot remove the last active Super administrator.
- **Roles:** list (with permissions), create custom role, update name, assign permissions, delete custom role.
- **Permissions:** read-only catalog of route permissions (`GET /permissions`). Roles are assigned permission codes (e.g. `mission_fields.verify`, `donations.read`).

### 4.11 Reports (Finance manager / Super admin)

- **Overview** — total raised, donation count, top 10 mission fields, totals by country, top 10 needs. Optional `from`/`to` date filter.
- **Mission Field Summary** — for one field: total raised, donation count, needs with target vs raised vs status.
- **Mission Field Trends** — monthly series `{ month: "YYYY-MM", total }` for charting.
- Only **successful** donations are counted.

---

## 5. Permission → screen mapping

| Permission code                                                   | Screen / action                    |
| ----------------------------------------------------------------- | ---------------------------------- |
| `users.read/create/update/deactivate`                             | Users management                   |
| `roles.read/create/update/assign_permissions/delete`              | Roles & permissions                |
| `permissions.read`                                                | Permission catalog                 |
| `mission_fields.list_admin/view_admin`                            | Admin mission-field list/detail    |
| `mission_fields.create/update/delete`                             | Mission-field CRUD                 |
| `mission_fields.verify`                                           | Verify/reject mission field        |
| `mission_field_needs.read_admin`                                  | Admin needs list                   |
| `mission_field_needs.create`                                      | Missionary submit need             |
| `mission_field_needs.update/delete`                               | Edit/delete need                   |
| `mission_field_needs.verify`                                      | Verify/reject need                 |
| `missionaries.update/delete`                                      | Edit/delete missionary             |
| `missionaries.assign_field`                                       | Assign mission field (Super admin) |
| `family_members.create/update/delete`                             | Family member CRUD                 |
| `uploads.create`                                                  | Image upload                       |
| `donations.read`                                                  | Donations list                     |
| `newsletter_subscriptions.read`                                   | Subscriber list                    |
| `mission_field_newsletters.create`                                | Publish newsletter                 |
| `reports.overview / mission_field_summary / mission_field_trends` | Reports screens                    |

Default role → permissions are defined in `src/common/permissions/permission-catalog.ts`
(`DEFAULT_ROLE_PERMISSIONS`). Use that to seed a frontend permission map.

---

## 6. Suggested screen inventory (for designers)

**Public**

1. Landing / Home
2. Mission Fields browse (cards: photo, name, country, status, short desc; filters: country)
3. Mission Field detail (gallery, about, needs list with progress bars, missionary history timeline, donate CTA, subscribe box)
4. Need detail / donate to need
5. Donate checkout form (provider choice)
6. Donation result (pending/success/failed)
7. Missionary sign-up
8. Login
9. Forgot password + Reset password (token from email)
10. Unsubscribe confirmation

**Missionary portal** 11. Dashboard (assignment status banner, quick stats) 12. My profile 13. My mission field (read-only + history) 14. My needs (list + status badges + "Submit need" form) 15. My family (list + add/edit modal) 16. Newsletter composer + send result

**Admin portal** 17. Admin dashboard 18. Users list + create/edit drawer 19. Roles & permissions matrix 20. Mission fields admin list (status + verification badges, filters) 21. Mission field create/edit form (with image uploader) 22. Mission field detail (needs, missionaries, history, donations) 23. Verify/reject modal (note field) — reusable for fields & needs 24. Needs admin list + edit 25. Missionaries list + detail + edit 26. Assign mission field modal (field picker + date) 27. Family members management 28. Donations list (filters + status badges + reference search) 29. Reports overview (KPI cards + charts) 30. Mission field summary + trends (charts)

---

## 7. Status badge vocabulary (keep consistent in UI)

- **Verification:** `pending` (amber), `verified` (green), `rejected` (red)
- **Mission field status:** `planned`, `planted`, `active`
- **Need status:** `open`, `fulfilled`; priority 1–5
- **Missionary status:** `active`, `furlough`, `retired`
- **Donation status:** `pending`, `successful`, `failed`, `refunded`
- **Family relationship:** `spouse`, `child`, `other`
- **Need type:** `building`, `water`, `medical`, `education`, `food`, `transport`, `equipment`, `other`
- **Payment provider:** `stripe`, `paystack`

---

## 8. Key API endpoints (quick reference)

**Auth:** `POST /auth/login`, `POST /auth/forgot-password`, `POST /auth/reset-password`

**Missionaries:** `GET /missionaries`, `GET /missionaries/:id`, `POST /missionaries` (public signup), `PATCH /missionaries/:id`, `PATCH /missionaries/:id/assign`, `DELETE /missionaries/:id`

**Mission fields:** `GET /mission-fields` (verified, JWT), `GET /mission-fields/:id`, `GET /mission-fields/:id/missionary-history`, `GET /mission-fields/admin/all`, `GET /mission-fields/admin/:id`, `POST /mission-fields`, `PATCH /mission-fields/:id`, `PATCH /mission-fields/:id/verify`, `DELETE /mission-fields/:id`

**Needs:** `GET /mission-fields/:missionFieldId/needs` (verified), `GET /mission-fields/:missionFieldId/needs/admin`, `GET /mission-field-needs/:id`, `POST /mission-field-needs`, `PATCH /mission-field-needs/:id`, `PATCH /mission-field-needs/:id/verify`, `DELETE /mission-field-needs/:id`

**Family:** `GET /missionaries/:missionaryId/family`, `POST /family-members`, `PATCH /family-members/:id`, `DELETE /family-members/:id`

**Donations:** `POST /donations` (public), `GET /donations/:reference` (public), `GET /donations` (admin)

**Newsletter:** `POST /newsletter-subscriptions` (public), `DELETE /newsletter-subscriptions/:subscriptionId` (public), `GET /newsletter-subscriptions/mission-fields/:missionFieldId` (admin), `POST /missionaries/:missionaryId/newsletters`

**Admin:** `/users`, `/roles`, `/permissions`, `/uploads/image`, `/reports/overview`, `/reports/mission-fields/:id/summary`, `/reports/mission-fields/:id/trends`

---

## 9. Notes / open threads for the frontend

- **Supporter accounts do not exist yet.** "Supporter" in this API = anonymous donor/subscriber. If the design brief expects supporter logins or "choose a mission field I'm willing to support", that is **not implemented** in the backend and needs a separate feature/API.
- **Permissions are data-driven:** render menus from the user's permission list (via role), not hard-coded role names, so custom roles work.
- **Pagination** is `?page=&limit=` returning `{ data, total, page, limit }` on list endpoints.
- **Image uploads** return a relative `/uploads/<file>` URL — prefix with API base URL when rendering.
- **Donation currency/provider** pairing matters (Stripe USD, Paystack GHS etc.); show provider-specific currency hints.
- **Verification gates:** only verified fields/needs are publicly visible and donatable — design "pending review" empty/blocked states.
