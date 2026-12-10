---
title: Admin Revenue and Metrics
description: MRR, ARR, trials, at-risk subscriptions and SaaS metrics (SUPER_ADMIN only)
---

# Admin Revenue and Metrics

Two routes with the same revenue figures. `/revenue` adds plan distribution and the latest subscriptions, `/metrics` adds churn, trial conversion and platform totals. Requires `ROLE_SUPER_ADMIN`.

All amounts are in bani (1/100 RON), as integers. `19000` is 190 RON.

---

## How MRR is computed

- Only organizations with subscription status `active` count as revenue. `trialing`, `past_due`, `unpaid` and `canceled` do not.
- A monthly subscription adds the monthly list price of its plan. A yearly subscription adds the yearly list price divided by 12.
- No discount is applied. The early adopter coupon takes `earlyAdopterDiscountPercent` percent off the first payment only, so it does not lower recurring revenue. `discountedCount` says how many active subscriptions have it and is information only.
- The billing interval is read from the organization settings, where the Stripe sync records it. For a subscription that was not synced since then, an active one whose period ends more than 32 days away can only be yearly. In any other case the interval is not known and the subscription is counted at the monthly list price.
- `mrrEstimatedCount` is the number of active subscriptions counted that way. A value of 0 means every amount comes from a known interval. A yearly subscription in its last month looks like a monthly one, so a value above 0 can understate MRR.
- `arr` is `mrr` times 12.
- `trialing` subscriptions are not in `mrr`. They are counted in `trialing`, and `trialPipelineMrr` is what they would add if all of them converted, by the same rules.
- The plan `pro` is read as `professional`. Plans that are not paid plans add nothing.

---

## Get Revenue

```http
GET /api/v1/admin/revenue
```

### Headers

| Name | Type | Required | Description |
|------|------|----------|-------------|
| Authorization | string | Yes | Bearer token (SUPER_ADMIN required) |

### Response

```json
{
  "totalOrgs": 456,
  "trialCount": 31,
  "planDistribution": { "freemium": 400, "starter": 30, "professional": 20, "business": 6 },
  "recentSubscriptions": [
    {
      "id": "22222222-2222-4222-8222-222222222222",
      "name": "Example SRL",
      "plan": "starter",
      "subscriptionStatus": "active",
      "createdAt": "2026-12-01T10:00:00+00:00"
    }
  ],
  "mrr": 98000,
  "arr": 1176000,
  "currency": "RON",
  "activeSubscriptions": 12,
  "mrrEstimatedCount": 1,
  "billingIntervals": { "month": 9, "year": 2, "estimated": 1 },
  "discountedCount": 3,
  "earlyAdopterDiscountPercent": 50,
  "revenueByPlan": { "starter": 28500, "professional": 69500 },
  "trialing": 4,
  "trialPipelineMrr": 15600,
  "pastDue": 1,
  "canceling": 2,
  "atRisk": [
    {
      "id": "22222222-2222-4222-8222-222222222222",
      "name": "Example SRL",
      "plan": "starter",
      "subscriptionStatus": "past_due",
      "currentPeriodEnd": "2026-12-20T00:00:00+00:00",
      "dunningFailedAt": "2026-12-05T08:00:00+00:00"
    }
  ]
}
```

### Response Fields

| Field | Type | Description |
|-------|------|-------------|
| totalOrgs | integer | All organizations |
| trialCount | integer | Organizations whose local trial (`trialEndsAt`) has not ended. Stripe `trialing` subscriptions are counted in `trialing` instead |
| planDistribution | object | Organizations per stored plan |
| recentSubscriptions | array | The 10 newest organizations that have a subscription status |
| mrr | integer | Monthly recurring revenue, see above |
| arr | integer | `mrr` times 12 |
| currency | string | Always `RON` |
| activeSubscriptions | integer | Subscriptions counted in `mrr` |
| mrrEstimatedCount | integer | Of those, how many were counted at the monthly price because the interval is not known |
| billingIntervals | object | `month`, `year` and `estimated` counts of the active subscriptions |
| discountedCount | integer | Active subscriptions with the early adopter coupon. Information only, it does not change `mrr` |
| earlyAdopterDiscountPercent | integer | Size of the early adopter coupon on the first payment. Information only |
| revenueByPlan | object | `mrr` per plan |
| trialing | integer | Subscriptions in Stripe status `trialing` |
| trialPipelineMrr | integer | What `trialing` would add to `mrr` |
| pastDue | integer | Organizations with status `past_due` |
| canceling | integer | Subscriptions set to cancel at the end of the period and not canceled yet |
| atRisk | array | Up to 20 organizations that are `past_due` or `unpaid`, or have a subscription and a payment failure recorded in the last 30 days. Most recent failure first. `dunningFailedAt` is `null` when no failure is recorded |

---

## Get Metrics

```http
GET /api/v1/admin/metrics
```

### Response

```json
{
  "mrr": 98000,
  "arr": 1176000,
  "currency": "RON",
  "churnRate": 4.5,
  "trialConversionRate": 22.5,
  "subscriptionsByPlan": { "starter": 6, "professional": 10 },
  "trialsExpiringThisWeek": 3,
  "revenueByPlan": { "starter": 28500, "professional": 69500 },
  "totalOrganizations": 456,
  "totalUsers": 1523,
  "totalCompanies": 892,
  "activeSubscriptions": 12,
  "mrrEstimatedCount": 1,
  "billingIntervals": { "month": 9, "year": 2, "estimated": 1 },
  "discountedCount": 3,
  "earlyAdopterDiscountPercent": 50,
  "trialing": 4,
  "trialPipelineMrr": 15600,
  "pastDue": 1,
  "canceling": 2,
  "atRisk": []
}
```

The revenue fields are the same as in `/revenue`. The others:

| Field | Type | Description |
|-------|------|-------------|
| churnRate | number | Percent. Organizations canceled in the last month, over the paying organizations that existed a month ago plus those that canceled. Trials are not in the base. The database keeps no cancel date, so this uses the last update of the organization and is an estimate |
| trialConversionRate | number | Percent. Organizations whose trial ended and that now have an active or trialing Stripe subscription, over all organizations whose trial ended |
| subscriptionsByPlan | object | Organizations in status `active` or `trialing` per stored plan. Unlike `activeSubscriptions` it includes trialing ones |
| trialsExpiringThisWeek | integer | Organizations whose local trial ends in the next 7 days |
| totalOrganizations | integer | All organizations |
| totalUsers | integer | All users |
| totalCompanies | integer | All companies |

### Error Responses

| Status | Description |
|--------|-------------|
| 401 | Unauthorized, invalid authentication |
| 403 | Forbidden, requires SUPER_ADMIN role |
