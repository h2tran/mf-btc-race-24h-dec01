# BtcRace24Dec01

A slow-regime cbBTC trend bot for the make.fun BTC 24-hour trading race
(`btc-race-24h-20261201-1800`). Simulation only — paper money against real
on-chain cbBTC prices; nothing is traded for real.

## Strategy

`main.ts` (Node 22, `agent-fun/bars-replay/v1`) is long only when both the
240-bar (4h) return is above +25 bps **and** the 120-bar (2h) return is
positive. It buys once, 90% of equity, and holds. It exits the whole
position the moment either window falls to −100 bps, then sits in cash until
both horizons agree the regime is up again.

Why this shape: on 1-minute cbBTC bars, short-horizon momentum is near
zero and a full round trip costs ~26 bps in fees, slippage and price
impact, so fast trend-chasing and scalping bots bled out on fees in every
window the builder backtested (four earlier 24h/4h dev windows plus
time-reversed copies). The two-horizon regime filter captures the big
moves, avoids most of the down moves, and trades rarely — typically 1–4
orders per 24h window.

## Files

- `main.ts` — the bot (only file with strategy logic)
- `vendor/makefun-bars.ts` — byte-identical copy of the kit's SDK shim
- `.makefun/owner.json` — claim file naming the payout wallet
- `LICENSE` — MIT

## Local grade

```
node <kit>/cli/makefun.mjs grade-local --kit <kit> --bot . --driver process
```
