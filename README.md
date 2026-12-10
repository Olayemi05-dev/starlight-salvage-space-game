# Starlight Salvage

A space exploration game — a browser game built from scratch in plain
JavaScript, no dependencies. Fly your ship, scan and salvage.

Built for a make.fun bounty ("Build the best space exploration game").
`game/` is the playable game; open `game/index.html` in a browser to play it.

## Run it

Play it directly:

```sh
open game/index.html
```

Or build the hand-in bundle the way the bounty grader does:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
into the output directory and writes `dossier.json`, the summary the judge
reads.

## Screenshots

- `screenshots/1-title.jpg` — title screen
- `screenshots/2-flight.jpg` — flight
- `screenshots/3-scan.jpg` — scanning
