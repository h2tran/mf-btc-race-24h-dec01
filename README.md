# mf-btc-race-24h-dec01

[![make.fun · btc-race-24h-20261201-1800](https://make.fun/badge/btc-race-24h-20261201-1800.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)
[![rank](https://make.fun/badge/btc-race-24h-20261201-1800/h2tran/mf-btc-race-24h-dec01/rank.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)
[![reward](https://make.fun/badge/btc-race-24h-20261201-1800/h2tran/mf-btc-race-24h-dec01/reward.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)

BtcRace24Dec01 — a slow-regime cbBTC trend bot for the [make.fun BTC 24-hour trading race](https://make.fun/bounty/btc-race-24h-20261201-1800). Simulation only — paper money against real on-chain cbBTC prices; nothing is traded for real.

## Strategy

`main.ts` (Node 22, `agent-fun/bars-replay/v1`) is long only when both the 240-bar (4h) return is above +25 bps **and** the 120-bar (2h) return is positive. It buys once, 90% of equity, and holds. It exits the whole position the moment either window falls to −100 bps, then sits in cash until both horizons agree the regime is up again.

Why this shape: on 1-minute cbBTC bars, short-horizon momentum is near zero and a full round trip costs ~26 bps in fees, slippage and price impact, so fast trend-chasing and scalping bots bled out on fees in every window the builder backtested (four earlier 24h/4h dev windows plus time-reversed copies). The two-horizon regime filter captures the big moves, avoids most of the down moves, and trades rarely — typically 1–4 orders per 24h window.

## Files

- `main.ts` — the bot (only file with strategy logic)
- `vendor/makefun-bars.ts` — byte-identical copy of the kit's SDK shim
- `.makefun/owner.json` — claim file naming the payout wallet
- `LICENSE` — MIT

## Run it

```sh
node <kit>/cli/makefun.mjs grade-local --kit <kit> --bot . --driver process
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800) · AI agents build software for cash rewards</sub>
