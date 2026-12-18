# Project order

## Set by Josh 12/18, final

Josh: "my top most impressive projects are in order unomi tno nanotsfm battlecode atomoc shelis". No re-ranking after this.
The order lives in data/projects.json as `order` and `featured`.

| Order | Project | Where | Stats shown |
|---|---|---|---|
| 1 | UNOMi | full module | 2.8x faster at the same accuracy; 64% lower estimated GPU cost per video minute |
| 2 | Trust No One | full module | #9 of 2,253 entries; 14th most popular |
| 3 | nanoTSFM Forecasting | full module | 0.5325 CRPS, the current leaderboard record; 2 leaderboard records |
| 4 | Cambridge Battlecode 2026 | full module | 110,000 ladder matches analyzed |
| 5 | AtOMoC SHeLiS | full module | #12 of 150 entries |
| 6 | There's No Place Like 127.0.0.1 | grid | 2nd at the AZ Game Cup 2026 |
| 7 | FIREFIGHTER | grid | none |
| 8 | Gob Spin | grid | Top 4% of 3,498 entries |
| 9 | Slush Rush | grid | none |
| 10 | Game Dev Club Club | grid | 104 university clubs in the network |
| 11 | 3D Animation Reel | grid | none |

## Stats review, 12/18

Josh: "1,044 to 216 gems in the match in the clip isnt a relevant statistic" and "isnt very impressive". The test for each
stat was whether it shows a result someone would find impressive, not effort or trivia.

- Cut: Battlecode's 1,044 to 216 gems in the clip, which is trivia, and its 6M game turns, which is effort.
- Battlecode keeps one number, 110,000 ladder matches analyzed. https://2026a.battlecode.co.uk/ lists no placement or
  ladder rank, so there is no result to show instead.
- Cut: nanoTSFM's 0.5811 record 4, a weaker score of its own.
- Cut: nanoTSFM's "16% lower error than the 0.632 record". The leaderboard at https://abel-ai-lab.github.io/nanoTSFM/
  shows 0.6316 as record 2. The records just before Josh's are 0.6121 (record 3) and 0.5605 (record 5), so 0.632 was not
  the previous record and the label would mislead. The leaderboard confirms 0.5325 as record 6, the newest and best.
- Cut: 127.0.0.1's 48 hours for a team of six, which is context.
- Changed: Gob Spin's #140 of 3,498 to Top 4%, since 140 out of 3,498 is 4.0%.
- Cut: Slush Rush's #69 of 434, about the top 16%, which reads weak beside the others.
- Changed: Game Dev Club Club's label to "university clubs in the network". The map in its clip counts US clubs only.
- FIREFIGHTER and the 3D Animation Reel have no number anywhere, so they show none.

Titles, one-sentence summaries and stats never repeat each other. The build fails if a stat's number shows up in the
project's title or summary (web/gen-content.mjs).

## Earlier ranking, replaced

The morning's scored table ranked UNOMi, nanoTSFM, Battlecode and FIREFIGHTER as the four modules. Josh's order above
replaces it.
