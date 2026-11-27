# Local performance test report

Test date: 27 November 2026. No publishing or deployment was performed.

## Decision

**Ready for assessment-scale deployment, subject to a short hosted smoke/performance check after deployment.** All local profiles completed with a 0% HTTP and business-error rate. The application sustained a controlled 75-tenant-VU stress ramp plus two platform VUs at 424 RPS, and a ten-minute mixed soak completed 32,950 requests without latency degradation or an accumulating memory trend.

These are local loopback measurements, not a promise of hosted capacity. Managed database distance, instance size and provider connection limits will change the result.

## Test environment and safety

- Windows local workstation, 12th Gen Intel Core i5-12450H, 12 logical processors.
- Node.js 24.18.0, PostgreSQL 17.10, k6 2.3.0.
- API and load generator ran on the same machine; API PostgreSQL pool maximum was 10.
- Five dedicated performance workspaces shared a dedicated all-feature plan.
- Each workspace had two users, 200 projects, 200 tasks, 200 notes, 50 milestones and 50 bookmarks.
- Load profiles were read-only after fixture setup. They never changed Atlas, Birch or demo plan settings.
- Failure guards aborted a profile if HTTP or business errors exceeded 1%.
- The fixture scripts reject non-loopback database hosts and require `PERF_ALLOW_LOCAL=1`.
- Dedicated fixtures and credentials were removed after testing; the local database again contains only Atlas and Birch.

## Scenarios and results

| Profile | Workload | Requests | RPS | Average | p95 | p99 | Error rate |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Baseline | One tenant VU, then one platform VU, then five logins | 216 | 3.96 | 15.46 ms | 146.16 ms | 155.98 ms | 0% |
| Realistic, final | Ramp 1–25 tenant VUs, one platform VU, one login per five seconds | 6,104 | 63.28 | 5.14 ms | 7.10 ms | 20.35 ms | 0% |
| Stress, before fix | Ramp to 75 tenant VUs plus two platform VUs | 30,665 | 333.34 | 37.07 ms | 124.65 ms | 233.11 ms | 0% |
| Stress, after fix | Same controlled stress profile | 39,049 | 424.25 | 15.40 ms | 51.06 ms | 83.64 ms | 0% |
| Soak | Ten tenant VUs, one platform VU and one login/minute for 10 minutes | 32,950 | 54.65 | 4.88 ms | 10.07 ms | 21.03 ms | 0% |

The baseline's overall tail is dominated by measured scrypt login operations. Its dashboard p95 was 17.56 ms and login p95 was 179.01 ms.

## Critical endpoint latency

Final realistic profile:

| Endpoint group | Average | p95 | p99 |
| --- | ---: | ---: | ---: |
| Login | 283.49 ms | 547.20 ms | 553.85 ms |
| Authenticated session | 3.19 ms | 5.27 ms | 10.05 ms |
| Tenant dashboard | 4.86 ms | 9.24 ms | 23.78 ms |
| Activity | 3.40 ms | 7.07 ms | 13.64 ms |
| Projects | 3.30 ms | 7.72 ms | 11.38 ms |
| Tasks | 2.87 ms | 6.27 ms | 10.39 ms |
| Notes | 3.38 ms | 7.60 ms | 11.10 ms |
| Members | 2.96 ms | 6.43 ms | 10.23 ms |
| Milestones | 3.01 ms | 6.37 ms | 10.85 ms |
| Bookmarks | 3.17 ms | 6.49 ms | 15.49 ms |
| Super Admin session | 5.12 ms | 5.99 ms | 33.34 ms |
| Plans | 6.38 ms | 7.74 ms | 36.52 ms |
| Workspaces | 3.28 ms | 6.76 ms | 9.25 ms |

Login is intentionally slower because password verification uses memory-hard scrypt. It remained below the 1.2-second acceptance threshold during concurrent traffic. Reducing its cost would weaken password security, so no change was made.

## Resource observations

CPU percentages are normalized across 12 logical processors. PostgreSQL memory is the combined working set of the local PostgreSQL processes.

| Profile | API CPU avg/peak | API memory peak | PostgreSQL CPU peak | PostgreSQL memory peak |
| --- | ---: | ---: | ---: | ---: |
| Baseline | 0.42% / 7.03% | 92.07 MB | 1.69% | 361.54 MB |
| Realistic, final | 1.55% / 8.59% | 167.45 MB | 2.08% | 370.99 MB |
| Stress, after fix | 4.26% / 8.20% | 133.57 MB | 9.90% | 415.96 MB |
| Ten-minute soak | 0.83% / 8.46% | 167.16 MB | 2.86% | 413.41 MB |

During the soak, API memory averaged 133.31 MB in the first steady minute and 135.22 MB in the last steady minute. The 167 MB peak was transient and is consistent with scrypt/V8 allocation; throughput did not decay. PostgreSQL steady-minute averages changed from 332.31 MB to 337.90 MB, consistent with buffer/cache fluctuation rather than an application leak.

## Bottleneck found and fixed

The original Tenant Admin dashboard requested up to seven independent count queries plus recent activity after the authentication query. Concurrent dashboard traffic could therefore consume most of the ten-connection pool with only a few requests.

The fix consolidates all enabled-module counters into one parameterized `UNION ALL` query and retrieves recent activity in parallel. It preserves the response shape and plan filtering while reducing dashboard database round trips from as many as seven to two.

At identical 75-VU stress:

- Throughput improved 27.3%, from 333.34 to 424.25 RPS.
- Overall p95 improved 59.0%, from 124.65 to 51.06 ms.
- Overall p99 improved 64.1%, from 233.11 to 83.64 ms.
- Dashboard p95 improved 60.3%, from 146.09 to 57.97 ms.
- Maximum request latency improved from 629.85 to 185.40 ms.
- Both runs had zero errors.

The full 12-test PostgreSQL integration suite passed after the optimization.

## Database plans and remaining limits

`EXPLAIN (ANALYZE, BUFFERS)` showed:

- Project lists use `projects_tenant_created` and execute in roughly 0.03 ms in the fixture.
- Activity lists use `activity_workspace` and execute in roughly 0.12 ms.
- Consolidated dashboard counters execute in roughly 0.45 ms.
- Login and auth-context lookups execute below 0.1 ms. PostgreSQL selects sequential scans for the tiny users table and primary-key indexes for tenant/plan joins; this is a cost-based choice.

Known future scaling limits, none of which blocks this assessment deployment:

- `/plans` and `/tenants` are intentionally unpaginated platform lists. Add bounded pagination before supporting thousands of tenants.
- Current dashboard counts are exact. At millions of rows per tenant, maintain counters or cache reports after measuring hosted query plans.
- Authentication reads current role, tenant and entitlements on every request. This makes toggles immediately effective but adds a database lookup. Cache only with explicit cross-instance invalidation.
- The login limiter is process-local. Multiple API replicas require a shared limiter.
- Pool size 10 is safe for this local single process; tune it against the hosted database connection budget and replica count.
- Write throughput was not load-tested because the requested suite avoids destructive operations. Functional write and isolation behavior remains covered by the integration suite.

## Reproduction

See [the k6 suite](../backend/perf/README.md). The sequence is:

```powershell
$env:PERF_ALLOW_LOCAL = "1"
npm run perf:setup
npm run perf:explain
npm run perf:baseline
npm run perf:realistic
npm run perf:stress
npm run perf:soak
npm run perf:cleanup
```

Raw JSON/CSV results and generated credentials are deliberately Git-ignored. This report records the observed results intended for review.
