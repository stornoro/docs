---
title: Admin Organization Management
description: List, inspect and change organizations (SUPER_ADMIN only)
---

# Admin Organization Management

List and inspect organizations, and change their plan, suspended state, trial end and document email settings. These endpoints are restricted to SUPER_ADMIN users.

---

## List All Organizations

```http
GET /api/v1/admin/organizations
```

Get a paginated, filterable list of all organizations on the platform. Newest first unless `sort` says otherwise.

### Headers

| Name | Type | Required | Description |
|------|------|----------|-------------|
| Authorization | string | Yes | Bearer token (SUPER_ADMIN required) |

### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| page | integer | No | Page number (default: 1) |
| limit | integer | No | Items per page (default: 10, max: 20, larger values are clamped) |
| search | string | No | Partial match on organization name or slug |
| plan | string | No | Exact match on the stored plan, for example `starter` |
| status | string | No | Stripe subscription status, for example `active`, `trialing`, `past_due`, `unpaid` or `canceled`. `none` lists organizations that never had a subscription |
| active | string | No | `1` for active organizations, `0` for suspended ones |
| trial | string | No | `active`: the local trial end is in the future. `expired`: it is in the past |
| sort | string | No | `createdAt` (default) or `name` |
| order | string | No | `desc` (default) or `asc` |

An invalid `active`, `trial`, `sort` or `order` answers `400` with the allowed values.

### Response

```json
{
  "data": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "name": "Example SRL",
      "slug": "example-srl-a1b2c3",
      "plan": "professional",
      "effectivePlan": "professional",
      "isActive": true,
      "memberCount": 5,
      "companyCount": 2,
      "maxUsers": 10,
      "maxCompanies": 10,
      "ownerEmail": "owner@example.com",
      "invoiceUsage": { "used": 42, "limit": 500 },
      "subscriptionStatus": "active",
      "cancelAtPeriodEnd": false,
      "currentPeriodEnd": "2027-01-15T10:00:00+00:00",
      "dunningFailedAt": null,
      "earlyAdopterDiscount": false,
      "hasLicenseKey": false,
      "trialEndsAt": null,
      "createdAt": "2026-01-15T10:00:00+00:00"
    }
  ],
  "total": 456,
  "page": 1,
  "limit": 10
}
```

### Response Fields

| Field | Type | Description |
|-------|------|-------------|
| data | array | Array of organization objects |
| total | integer | Total organizations matching the filters |
| page | integer | Current page |
| limit | integer | Items per page, after clamping |

#### Organization Object

| Field | Type | Description |
|-------|------|-------------|
| id | string | Organization UUID |
| name | string | Organization name |
| slug | string | Organization slug |
| plan | string | Stored plan name, for example `freemium`, `starter`, `professional` or `business` |
| effectivePlan | string | The plan the organization gets today. It differs from `plan` when the subscription state does not grant the stored plan |
| isActive | boolean | `false` when the organization is suspended |
| memberCount | integer | Number of memberships |
| companyCount | integer | Number of companies |
| maxUsers | integer | User limit of the effective plan |
| maxCompanies | integer | Company limit of the effective plan |
| ownerEmail | string\|null | Email of the first owner who joined |
| invoiceUsage | object | `used`: invoices this month. `limit`: the monthly limit of the effective plan |
| subscriptionStatus | string\|null | Stripe subscription status, `null` when there was never a subscription |
| cancelAtPeriodEnd | boolean | The subscription ends at the end of the period |
| currentPeriodEnd | string\|null | End of the current billing period |
| dunningFailedAt | string\|null | When the last payment failure was recorded. It is not cleared after a successful retry |
| earlyAdopterDiscount | boolean | Whether the early adopter discount applies |
| hasLicenseKey | boolean | Whether the organization has a self-host licence key |
| trialEndsAt | string\|null | End of the local trial |
| createdAt | string | Creation timestamp |

---

## Get Organization Details

```http
GET /api/v1/admin/organizations/{id}
```

The full support file of one organization.

### Path Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| id | string | Organization UUID |

### Response

```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "name": "Example SRL",
  "slug": "example-srl-a1b2c3",
  "plan": "professional",
  "effectivePlan": "professional",
  "isActive": true,
  "maxUsers": 10,
  "maxCompanies": 10,
  "ownerEmail": "owner@example.com",
  "usage": {},
  "stripeCustomerId": "cus_example",
  "stripeSubscriptionId": "sub_example",
  "stripePriceId": "price_example",
  "subscriptionStatus": "active",
  "currentPeriodEnd": "2027-01-15T10:00:00+00:00",
  "cancelAtPeriodEnd": false,
  "billingInterval": "month",
  "earlyAdopterDiscount": false,
  "dunning": { "failedAt": null, "attemptsSent": 0 },
  "licenseKeys": [
    {
      "id": "33333333-3333-4333-8333-333333333333",
      "active": true,
      "plan": "professional",
      "instanceName": "Example instance",
      "instanceUrl": "https://example.com",
      "lastValidatedAt": "2026-12-09T05:00:00+00:00",
      "activatedAt": "2026-06-01T10:00:00+00:00",
      "createdAt": "2026-06-01T10:00:00+00:00"
    }
  ],
  "trialEndsAt": null,
  "createdAt": "2026-01-15T10:00:00+00:00",
  "members": [
    {
      "id": "44444444-4444-4444-8444-444444444444",
      "userId": "55555555-5555-4555-8555-555555555555",
      "email": "owner@example.com",
      "fullName": "John Doe",
      "role": "owner",
      "isActive": true,
      "joinedAt": "2026-01-15T10:00:00+00:00"
    }
  ],
  "companies": [
    {
      "id": "11111111-1111-4111-8111-111111111111",
      "name": "Example SRL",
      "cif": "12345678",
      "city": "Bucuresti",
      "createdAt": "2026-01-15T10:00:00+00:00"
    }
  ],
  "email": {
    "dailyLimit": 1000,
    "dailyLimitOverride": null,
    "planDailyLimit": 1000,
    "dailyLimitCeiling": 5000,
    "sentLast24h": 120,
    "ownSender": false,
    "paused": false,
    "pausedAt": null,
    "pausedReason": null,
    "resumedAt": null,
    "reputation": { "sent": 640, "bounced": 4, "complaints": 0, "windowDays": 7 }
  }
}
```

| Field | Type | Description |
|-------|------|-------------|
| usage | object | Usage against the plan limits, as percentages. The shape is the one the plan usage service returns for the organization, so it can grow |
| stripeCustomerId, stripeSubscriptionId, stripePriceId | string\|null | Stripe identifiers |
| billingInterval | string\|null | `month`, `year`, or `null` when it is not known. See [how MRR is computed](/api-reference/admin/revenue) |
| dunning.failedAt | string\|null | When the last payment failure was recorded |
| dunning.attemptsSent | integer | Dunning emails sent, 0 to 3 |
| licenseKeys | array | Self-host licence keys, without the key itself. A key has no plan of its own, `plan` is the organization's effective plan |
| members | array | Memberships. `id` is the membership id, not the user id |
| companies | array | Companies of the organization |
| email | object | Document email state, see below |

| `email` field | Type | Description |
|-------|------|-------------|
| dailyLimit | integer | Cap in force, per rolling 24 hours |
| dailyLimitOverride | integer\|null | Value set by an administrator, `null` when the plan default applies |
| planDailyLimit | integer | Default of the plan |
| dailyLimitCeiling | integer | Highest cap this organization can have |
| sentLast24h | integer | Document emails in the last 24 hours |
| ownSender | boolean | The organization sends through its own SMTP server |
| paused | boolean | Document emails are paused |
| pausedAt, pausedReason | string\|null | When and why they were paused |
| resumedAt | string\|null | When they were last resumed |
| reputation | object | `sent`, `bounced` and `complaints` counted over `windowDays` days |

See [sending limits](/api-reference/invoices/email#sending-limits) for the caps and the automatic pause.

The other fields are those of the list row.

---

## Update an Organization

```http
PATCH /api/v1/admin/organizations/{id}
```

Change the stored plan, the suspended state, the trial end or the document email settings. Fields that are left out are not changed.

The change is local to Storno. It does not call Stripe. For an organization that has a subscription, Stripe owns the plan, and the next subscription sync can overwrite what you set. Use it for an organization without a subscription, or to correct a state until Stripe is fixed.

### Request Body

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| plan | string | No | `freemium`, `starter`, `professional` or `business`. `freemium` is the no-paid-plan value |
| isActive | boolean | No | `false` suspends the organization, `true` reactivates it |
| trialEndsAt | string\|null | No | `YYYY-MM-DD` (the trial runs to the end of that day) or an ISO 8601 date-time with an offset, at most one year ahead. `null` clears the trial |
| emailDailyLimit | integer\|null | No | Document emails per rolling 24 hours, at least 1. `null` returns to the plan default. Through the Storno sender the ceiling is 5,000, with the organization's own SMTP server 500,000 |
| emailSendingPaused | boolean | No | `true` pauses the document emails of the organization. `false` resumes them and restarts the bounce count |

### Response

```json
{
  "message": "Organization updated.",
  "plan": "business",
  "effectivePlan": "starter",
  "maxUsers": 3,
  "maxCompanies": 3,
  "isActive": true,
  "trialEndsAt": "2026-12-31T23:59:59+00:00",
  "changes": {
    "plan": { "old": "starter", "new": "business" }
  },
  "warnings": ["stripe_managed", "plan_not_effective"],
  "email": { "dailyLimit": 3000, "dailyLimitOverride": null, "paused": false }
}
```

| Field | Type | Description |
|-------|------|-------------|
| plan | string | Stored plan after the change |
| effectivePlan | string | The plan the organization gets after the change |
| maxUsers, maxCompanies | integer | Limits of the effective plan |
| changes | object | Only the fields that changed, each as `old` and `new`. Empty when nothing changed |
| warnings | array | What the caller should tell the admin, see below |
| email | object | The same object as in [organization details](#get-organization-details), abridged in the example |

### Warnings

| Value | Meaning |
|-------|---------|
| `stripe_managed` | The organization has a Stripe subscription. Stripe owns its plan, and a sync can overwrite the plan you stored |
| `plan_not_effective` | The stored plan is a paid plan that the subscription state does not grant, so `effectivePlan` is different and the change has no effect for the customer |

A change is written to the audit log as action `admin.update_organization` with `changes` and the admin. A request that changes nothing writes no audit row. An invalid `plan` or `trialEndsAt` answers `400`.

An `emailDailyLimit` above the ceiling answers `400`:

```json
{
  "error": "The platform sender carries at most 5000 emails a day per organization. Above that, the organization sends through its own SMTP server (Business plan, email settings).",
  "code": "EMAIL_OWN_SENDER_REQUIRED",
  "ceiling": 5000
}
```

---

## Toggle Organization Active Status

```http
POST /api/v1/admin/organizations/{id}/toggle-active
```

Suspend an active organization or reactivate a suspended one. The same change is available through `PATCH` with `isActive`.

### Response

```json
{
  "isActive": false,
  "message": "Organization suspended."
}
```

`message` is `Organization reactivated.` when the organization is now active.

### Error Responses

| Status | Description |
|--------|-------------|
| 400 | Invalid filter, `plan`, `trialEndsAt` or `emailDailyLimit` |
| 401 | Unauthorized, invalid authentication |
| 403 | Forbidden, requires SUPER_ADMIN role |
| 404 | Organization not found |
