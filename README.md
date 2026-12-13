[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/sudah-lah/lantern-tide/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/sudah-lah/lantern-tide/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

# LANTERN TIDE — a day of fishing on Lake Moonmere

A complete, original fishing game for make.fun's "Make the best fishing game"
bounty ($100, 50 paid places). You fish one lake from dawn to lantern night:
cast past the reed shadow, set your lure depth for the fish you want, read the
nibbles, strike on the bite, and fight the fish home on a tension line that
punishes both greed and slack. Every catch is counted, priced in shells, and
written into the Moonmere journal; the tackle shop turns shells into gear that
changes the cast, the bite, the night and the price of every fish.

## How to play

- **Mouse / ← →** — aim. The dotted arc is honest; wind bends it.
- **Hold Space / mouse, release** — charge and cast. Farther water, older fish.
- **1 / 2 / 3** — Moonmere Dock, Reed Shallows, The Lantern Hole. Spots matter.
- **W/S or mouse height** — lure depth while waiting. Shallow, mid and deep
  fish are different fish.
- **Space** — twitch the lure (draws it closer, risks a scare); on the **BITE**,
  strike fast or it thinks better of it.
- **Hold to reel, let go when it runs** — keep tension in the green to tire
  the fish; red snaps the line, slack shakes the hook.
- **B** — tackle shop (rod, lure, lantern, creel). **L** — journal and day log.
- **R** reel in empty · **P** pause · **M** mute · **H** help.

Two casts move the sun: dawn, morning, noon, golden hour, dusk, lantern
night. Twelve species keep their own hours and depths — Ember Trout at dawn,
Velvet Eels and Old Bell Catfish in the deep at night, Moonfish only after
dark, and one Gilded rumour. Meet the day's quota of fish and shells before
night ends, then fish a bigger quota tomorrow.

## What matters

- **A complete fishing game** — water, a line, a fish on the end of it, a
  catch that is counted and priced, and a shop plus day log that show what
  the day was worth, all in the screenshots.
- **Fun and depth** — three spots, six times of day, lure depth, wind, twelve
  species with their own preferences, a quota to chase, and gear that changes
  how you fish. A catch needs reading, not mashing.
- **Feel** — nibbles ripple the bobber, the bite lands with a splash and a
  bell, the rod bends with tension, strong fish telegraph and run, and big
  ones leap at the dock. Fully synthesized WebAudio: water bed, plops, reel
  clicks, splashes, fanfares — no audio files.
- **Look** — a painted lake that changes with the hour: sun glitter, light
  rays, reed beds, moored lanterns, fish that look like their species
  (bars, spots, koi patches, sturgeon plates, catfish whiskers).
- **Original** — Moonmere, its species, art, sounds and names are made for
  this game. Zero dependencies, fully offline static files.

## Files

- `game/index.html` — the page; `game/src/` is split by one clear job each:
  `config` (species, spots, times, gear, quotas), `random` (seeded RNG),
  `audio` (synthesized sound), `input` (keyboard and mouse), `world` (cast,
  bite, fight, day, shop, journal), `render` (every frame: sky, water, fish,
  dock, HUD, panels), `shots` (screenshot scenes), `main` (bootstrap, loop).
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to the
  output and writes `dossier.json` with the vendored make.fun library.
- `screenshots/` — four renders of the game itself, taken in headless Chromium.
- `serve.ts` — serves `game/` locally for play-testing.

## Play it

```sh
node serve.ts
# open the printed local address in a desktop browser
```

Screenshot scenes (used only to take the entry's screenshots):
`?shot=cover`, `?shot=reel`, `?shot=caught`, `?shot=shop`.
