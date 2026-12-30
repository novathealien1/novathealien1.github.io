# NLV-GOLD — Performance & Financial Allocation Engine 0.1.0

**Status: EXPERIMENT — UNSEALED · SIMULATION ONLY · do not merge automatically**
Founder: Christopher Leigh Mann | PRANKSTER ⚽ · Protected master #1507 (unchanged)
Copyright © 2026 Christopher Leigh Mann. New proprietary components reserved; existing third-party license obligations preserved.

Standard-library Python. No network, no secrets, no Google dependencies, no trackers,
no live banking, no cryptocurrency, no cash redemption, no payroll deductions.

## Three ledgers
| Ledger | Unit | Notes |
|---|---|---|
| PERFORMANCE | points | weighted score; never money |
| FUN_COINS | whole CLM Fun Coins | virtual rewards, savings, Fun Coin treasury pool |
| TREASURY | simulated Decimal cash | tax reserve, operating reserve, training allocation |

Any virtual-to-real call (`redeem_for_cash`, `transfer_to_bank`, `transfer_to_crypto`) and `deduct_wages` always raise.

## Recovered equipment reused (not rebuilt)
| Source | Reused as |
|---|---|
| Founder order §004 prototype | `allocate()` reproduced verbatim |
| #1492 Master Receipt Printer | MEMBRANE receipt fields + SHA-256 (extended to a hash chain) |
| #1494 / #1497 Gold Coin Register | withholding first, whole coins, contributor savings 10–25 %, founder 0–100 % |
| #1783 Avatar Academy Reward Engine | fund pool before rewards, one reward per assignment |
| #1324 Spider Reserve Engine | separate ledgers, taxes first, no unauthorized wage deductions |
| `nlv-compliance/` (PR #1797) | `compliance_gate()` imports `engine.resolve()` |

## Rules implemented
- Taxes and operating reserve come off first; tax input must carry `validated: True` and a `source`.
- Training allocation default 25 %; NOVA/STACKS 10–25 %; founder 0–100 %. Every change goes to MEMBRANE; refusals are recorded too.
- Score weights (configurable, must total 100): quality 40, accuracy 25, validation 20, efficiency 10, integrity 5. `quantity` is refused.
- No self-approval, no duplicate reward, no reward without validation evidence (`passed`, `run_id`, `source`). Failed work is kept for learning with 0 reward.
- Rewards go through the State Compliance Engine: BLOCK or REVIEW holds the reward. CLEAR still needs founder approval for anything real.
- GOLD refuses to treat missing facts as CLEAR (guards CodeRabbit's major finding on PR #1797).
- MEMBRANE is append-only and hash-chained; one lock makes multi-ledger postings atomic.

Role strings are sandbox inputs only. Production must use verified server-side identity and permissions.

## Run
```
cd nlv-gold && python3 test_gold.py
```
