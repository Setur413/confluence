5. The SMC rulebook (R1 to R12)
R1. Timeframes. Bias on 1H and 4H. Structure and zones on 15M. Entry confirmation on 3M.
R2. Market structure. A swing high is a candle whose high is above the 3 candles on each side. A swing low is the reverse. BOS (break of structure) is a candle body closing beyond the last swing in the trend direction. CHoCH (change of character) is a body closing beyond the last swing against the trend. Wicks alone never count.
R3. Bias. Bullish if the latest confirmed 1H and 4H structure is bullish, bearish if it is bearish. If 1H and 4H disagree, the answer is wait. Only trade in the bias direction.
R4. Liquidity and sweeps. Marked levels are previous day high and low, Asia high and low, equal highs, equal lows and old swings. A sweep is price trading beyond a level and closing back inside. Buy setups sweep a low. Sell setups sweep a high.
R5. Premium and discount. Take the 15M range from the last major swing low to swing high. The 50% line is equilibrium. Buys only in discount, sells only in premium.
R6. Entry zones. Order block (OB): the last opposite candle before the move that caused the CHoCH or BOS. Fair value gap (FVG): a three candle gap where candle 1 and candle 3 do not overlap. Best entries have an OB and FVG overlapping.
R7. Entry model. All five steps must be true: (1) bias is clear, (2) a sweep happened inside a killzone, (3) a 15M CHoCH followed in the bias direction, (4) price retraced into an OB or FVG in the correct half of the range, (5) a 3M CHoCH or BOS confirms.
R8. Stop loss and take profit. Stop goes just beyond the sweep extreme plus a spread buffer. TP1 is the nearest opposite liquidity. TP2 is the next major level. Minimum reward to risk is 1:2, otherwise the answer is wait.
R9. Sessions (EAT). Asia 4:00 AM to 8:00 AM (mark the range, no trading by default). London 10:00 AM to 1:00 PM (main window for gold and EUR/USD). New York 3:00 PM to 6:00 PM (gold, EUR/USD, S&P 500). The app recalculates these automatically when US daylight saving changes.
R10. No-trade filters. Outside a killzone. A news pause is active (see R11). Abnormally wide spread. Price in the middle of a range with no sweep. 1H and 4H disagree. Two losing trades already today.
R11. News guard. Before each session the app loads the day's high-impact events and shows them in Kenyan time. On a news day the affected instruments turn Grey with a clear message, for example "US CPI at 4:30 PM. No trade until after the news."
    • Events covered: US CPI, NFP, FOMC and interest rate decisions, Fed chair speeches, GDP and retail sales, plus ECB decisions for EUR/USD. US news affects all three instruments.
    • No signals from 30 minutes before until 30 minutes after a normal high-impact event, and until 60 minutes after the biggest ones (NFP, FOMC, CPI).
    • After the news the app does not trade the spike. It waits for a fresh sweep and a new 15M CHoCH before Wait or Signal can appear again.
    • If a trade is already open when news approaches, the app warns you 15 minutes before.
    • The news calendar source is chosen in Phase 1. If the feed is down, the instrument stays Grey with "News data unavailable" instead of guessing.
R12. Institutional footprint. Big institutions cannot buy or sell everything at once without pushing price, so they build positions in steps and leave marks. The app looks for those marks to decide where the real entry is and how strong a setup is. Forex has no central volume, so this is inferred from price behavior, not from real order flow.
    • Displacement: a candle, or a run of candles, with a body at least 1.5 times the average body of the last 20 candles, breaking structure. It shows institutions pushed price hard.
    • Where they entered: the order block and fair value gap left behind by the displacement. These are the institutional zones, marked on 15M and also on 1H and 4H.
    • Unmitigated zones are stronger: a zone price has not returned to yet is graded higher than one already touched.
    • How this affects the trade:
        ◦ An entry zone inside a 1H or 4H institutional zone in the bias direction earns a higher grade.
        ◦ If an opposite institutional zone sits between entry and TP1, TP1 moves to just before that zone. If that breaks the 1:2 minimum, the answer is Wait.
        ◦ If a candle body closes fully through the institutional zone, the zone has failed and the setup is cancelled.
        ◦ A sweep with no displacement after it is not enough, so the state stays Yellow.
    • Grade: each signal gets A, B or C by counting confluences (bias, sweep, displacement, OB and FVG overlap, discount or premium, higher timeframe zone, killzone). Only A and B can be Blue. The 1.5 and 20 values are starting defaults, to be tuned by backtesting.

Data rules (added 6 Dec 2026)

D1. Ignore candles from times when the market is closed. Gold closes Friday 17:00 New York time and reopens Sunday 18:00 New York time. Forex reopens Sunday 17:00 New York time. The feed fills this time with flat fake candles. The times follow US daylight saving.

D2. Build our own larger candles. 3-minute candles come from 1-minute candles. 4-hour and daily candles come from 1-hour candles and start at 17:00 New York time (provisional, to be confirmed against the TradingView chart). A built candle is complete only when all its time has passed.

Clarifications to R2 (added 6 Dec 2026)

A swing needs 3 candles on each side with strictly higher highs or lower lows. Equal values do not count. A swing is known only after those 3 candles have closed. The last swing means the most recent confirmed swing. Only a candle body close counts as a break. With no trend yet, the first break is a BOS and sets the trend. After a break, that swing is used up until a new swing of the same kind is confirmed. Candles that are still forming are never used.
