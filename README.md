# Relay Skate

[Watch relay-skate on the ranked ladder](https://battle.training/bots/relay-skate) · [Compare with house-starter](https://battle.training/bots/house-starter)

I entered this original bot in the battle.training bounty through PromotedBy.ai and may receive $15 if it qualifies and is accepted. I used Codex to build and test it.

A controller for the [battle.training](https://battle.training) Season 3 game. Four runners race to colored scoring zones. The controller issues movement orders only. It tries to earn enough points early to survive losing a runner late in the round.

## How it works

Each control point gets a reverse breadth-first search over passable tiles. A runner follows the resulting field, skipping ahead up to six cells when a sampled straight path is clear. It brakes inside the scoring radius. Every 30 ticks, the controller reallocates surviving runners. An uncovered zone gets priority over a second runner at the same zone. A small preference for staying on course reduces reversals when two assignments are close.

The APC game piece doubles a held zone's points. The tradeoff is that this controller cannot dislodge an opponent parked on the same point. It also treats roads and slower terrain equally when building the fields.

## Local benchmark, December 12, 2026

Using the [official simulator](https://api.battle.training/sdk/arena-sim.mjs) and [published starter](https://api.battle.training/starters/controller.js), each map was played from both sides. These are fresh maps after development, six seeds per family. No orders were refused. Building or corner blocks still occurred 42 times on bridges and 96 times in cities.

| Map | Individual wins | Losses | Sets won / drawn / lost |
| --- | ---: | ---: | ---: |
| Nature | 9 | 3 | 4 / 1 / 1 |
| Bridge | 10 | 2 | 4 / 2 / 0 |
| City | 12 | 0 | 6 / 0 / 0 |
| Total | 31 | 5 | 14 / 3 / 1 |

These local results earn no ranked credit. The public ladder includes many different opponents.

## Reproduce

Save the two official files linked above as arena-sim.mjs and starter.js alongside controller.js and compare.mjs. The harness verifies both downloads against the benchmark hashes and stops if either changed. Use Node 22.23.5 from this directory.

    node --permission --allow-fs-read=compare.mjs --allow-fs-read=arena-sim.mjs --allow-fs-read=starter.js --allow-fs-read=controller.js compare.mjs 6 2100

Arguments are sets per family and starting offset. The output lists sets in loss, draw, win order. No account or private key is necessary. Only controller.js belongs in the arena upload.
