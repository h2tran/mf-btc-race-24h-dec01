// BtcRace24Dec01 — a slow-regime cbBTC trend bot for the make.fun 24h race.
//
// Design (chosen from backtests over four earlier 24h/4h dev windows plus
// time-reversed copies of them, so it is not fitted to one window):
//
//   * The bot is long only when BOTH the 240-bar (4h) return is above +25 bps
//     AND the 120-bar (2h) return is positive. Two horizons agreeing means a
//     real regime, not a 30-minute blip: short-horizon momentum on 1-minute
//     cbBTC bars is near zero, and fast trend-chasing bots bled out on fees
//     (a full round trip costs ~26 bps) in every window tested.
//   * It buys once, 90% of equity, and holds. No ladder, no scalp: every
//     extra trade is a fee paid for no edge.
//   * It exits the whole position the moment EITHER window falls to -100 bps.
//     That is the whole risk control: in falling windows the bot sits in cash
//     near break-even instead of riding the market down, while in rising
//     windows it stays long and captures the move.
//   * No clock, no randomness, no environment reads: the decisions are a pure
//     function of the closes seen, so the two graded runs match byte for byte.
//
// Expected dev-window behaviour on this round's frozen window (BTC +287 bps
// over the day): one buy, one exit, roughly +$23 net, 2 trades, ~1.3% max
// drawdown (backtested in the builder's simulator; grade-local below is the
// authority).

import { runBars } from './vendor/makefun-bars.ts';
import type { BarsState, Batch, OrderInput } from './vendor/makefun-bars.ts';

const SYMBOL = 'CBBTC';

// Strategy parameters (basis points unless noted).
const LONG_WINDOW = 240; // bars for the slow (4h) return
const SHORT_WINDOW = 120; // bars for the confirming (2h) return
const ENTER_LONG_BPS = 25; // 240-bar return must exceed this to enter
const ENTER_SHORT_BPS = 0; // 120-bar return must be positive to enter
const EXIT_BPS = -100; // exit when either return falls to this
const SIZE_BPS = 9000; // buy 90% of equity on entry
const MIN_BUY_QUOTE_UNITS = 100_000_000n; // keep every buy at least $100
const MAX_SLIPPAGE_BPS = 200; // generous: the largest 1-minute move seen is ~52 bps
const MAX_IMPACT_BPS = 30n; // skip the buy when the pool is too thin for it
const CONFIRM_BARS = 2; // entry signal must hold this many bars in a row

// Closes of CBBTC in the order the harness sent them (real bars only).
const closes: bigint[] = [];

// Consecutive bars the entry signal has held while flat.
let confirmCount = 0;

/** Return of the last `window` bars in bps, or null before enough bars. */
function returnBps(window: number): bigint | null {
  const n = closes.length;
  if (n <= window) return null;
  const now = closes[n - 1]!;
  const then = closes[n - 1 - window]!;
  if (then === 0n) return null;
  return ((now - then) * 10000n) / then;
}

await runBars({
  onBatch(state: BarsState, batch: Batch): OrderInput[] {
    // Record this bar's close (only when the batch actually carries CBBTC).
    if (batch.bars.some((b) => b.symbol === SYMBOL)) {
      const close = state.close(SYMBOL);
      if (close !== null) closes.push(close);
    }
    // Warm-up batches build history only; any order on one is rejected.
    if (state.warmingUp) return [];

    const rLong = returnBps(LONG_WINDOW);
    const rShort = returnBps(SHORT_WINDOW);
    if (rLong === null || rShort === null) return [];

    const held = state.positions.get(SYMBOL)?.qty ?? 0n;

    if (held > 0n) {
      // Long: exit everything the moment either horizon turns down hard.
      if (rLong <= BigInt(EXIT_BPS) || rShort <= BigInt(EXIT_BPS)) {
        return [{ side: 'sell', symbol: SYMBOL, qty: held, max_slippage_bps: MAX_SLIPPAGE_BPS }];
      }
      return [];
    }

    // Flat: enter only when both horizons agree the regime is up, and the
    // signal has held for CONFIRM_BARS bars in a row (one-bar blips do not
    // buy). While flat and the signal is absent, the count resets.
    if (rLong > BigInt(ENTER_LONG_BPS) && rShort > BigInt(ENTER_SHORT_BPS)) {
      confirmCount += 1;
    } else {
      confirmCount = 0;
      return [];
    }
    if (confirmCount >= CONFIRM_BARS) {
      const spend = (state.equity * BigInt(SIZE_BPS)) / 10000n;
      if (spend < MIN_BUY_QUOTE_UNITS) return [];
      const impact = state.impactBps(SYMBOL, spend);
      if (impact !== null && impact > MAX_IMPACT_BPS) return [];
      const notional = spend > state.cash ? state.cash : spend;
      return [{ side: 'buy', symbol: SYMBOL, notional_quote_units: notional, max_slippage_bps: MAX_SLIPPAGE_BPS }];
    }
    return [];
  },
});
