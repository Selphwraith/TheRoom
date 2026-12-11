# Gold

Gold is the shop currency. It is kept small on purpose so every purchase is a choice.

- **Piles on the floor and in the vault:** `goldAmount(vault)` picks one of 20 fixed amounts, 5 to 150 (it was 10 to 500). Most piles are small; vault piles skew richer. A map holds about 6 or 7 piles, so about 210 gold a map on average (it was about 700).
- **Winning a map pays points (score), not gold.** The only gold tied to winning is the Merchant Contract payouts: flat contracts pay Bomb Disposal 60, Tomb Raider 80, Loud 50 (were 120, 150, 100). Multiplier contracts scale the gold earned that run, so they shrank with the piles.
- **Not changed:** shop prices, sell values, the Gold Magnet perk, points for escaping (`SCORE_WIN`; the Hunter unlock ladder and leaderboard run on points).
- Tests: `tests/core_unit.test.js` (the amount steps), `tests/contracts_test.js` (payouts).
