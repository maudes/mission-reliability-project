# Reliability Simulation

Moved out of the README. Summary of results is in the README's "Key findings".

## Objective

Validate how device reliability affects customer trust, adoption probability and commercial impact.

## Assumptions

**User behaviour**
- 70% of flagged risks complete the full workflow (verify, respond, log).
- Closure rate stabilizes at 59.5% once operational habits mature.

**Detection time** (fleet distribution, not identical devices)
- Median: 4 minutes
- P90: 8.1 minutes

**Failure risk**
- 8% of devices experience fake-online events annually.
- 25% of those are genuine hardware defects, excluded from the trust calculation.
- Baseline auto-detection rate: 92%.

## Base case results

| Metric | Value |
|---|---:|
| Median detection time | 4.0 min |
| P90 detection time | 8.1 min |
| Cases over 10 min | 4.8% |
| Active phase | Healthy |
| Trust score | 85% |
| Conversion rate | 75% |
| Pilot-year revenue | $5.75M |
| Enterprise-year revenue | $5.625M |

## Sensitivity: detection speed

| Scenario | Impact |
|---|---|
| 4 min median | Healthy |
| 8 min median | Still stable |
| More than 30% slow cases | Warning phase triggered |
| Revenue impact | -27% |

Speed affects operational efficiency, but trust stays stable until fleet behaviour crosses a meaningful threshold.

## Sensitivity: detection accuracy

| Auto-detection rate | Result |
|---|---|
| 90% | Healthy |
| 85% | Critical phase triggered |

A drop from 90% to 85% raises the manual catch rate from 10% to 15%. The result is a trust collapse, lower conversion and revenue down 67%.

## Takeaway

The most dangerous failure mode is humans discovering failures during incidents instead of the system detecting them beforehand. That breaks the product promise: "Failure caught before it mattered."
