# WonderWorld

A fully offline, local-storage-only pixel-art collectible card game. No build step,
no server, no internet connection required to play.

## Running it

Because the game uses ES module `import`s, open it through a local web server
rather than double-clicking `index.html` (some browsers block module imports
from `file://`). From this folder:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000/` in **Chrome or Edge** (desktop).

- In Chrome/Edge, pressing **START** opens a real folder picker (the File
  System Access API) — pick or create a folder on your computer and the game
  will store all card/location photos, its save data, and hourly backup
  `.txt` files there. Nothing ever leaves your machine.
- In a browser without that API (Firefox, Safari, mobile), WonderWorld
  automatically falls back to an in-browser virtual storage area (IndexedDB)
  so the game still fully works — it just can't put files in a folder you
  can see in Finder/Explorer.

## Adding cards & locations (secret menu)

Type **`poiuytrewq`** anywhere in the game to open the card/location editor.
From there you can:
- Load a previous backup `.txt` file (from the dropdown of backups found in
  your connected folder, or by choosing any backup file from disk).
- Upload a batch of photos to create new cards: name each one, tick +25/+50
  boost boxes per stat, and pick one of the 11 pixel-art frame themes.
- Add a location: upload a photo, name it, and tag which stat challenges can
  appear there.

Backups also save automatically every hour, and backups older than two
weeks are deleted automatically (unless fewer than 10 remain).

## Notes on a couple of judgment calls

- All artwork other than the photos you upload (frames, icons, location
  placeholders, player avatars, booster packs) is generated procedurally
  on a `<canvas>` from small hand-authored pixel grids, so the whole game
  ships with zero external image or font files. It's a lightweight, crisp
  pixel style rather than hand-painted sprite art.
- Card "ownership" is shared across the whole catalog: every card any
  player ever adds or draws exists once, globally, and stat changes from
  surveys/supercharging apply to that one global card for everyone, exactly
  as described. Each player just has their own list of which cards they've
  collected, their own coins/energy, and their own unlocked locations.
- The brief's card-stats section trailed off into an unrelated
  "Strength (1–100 slider) / Intelligence" idea that didn't fit the rest of
  the spec (which centers combat entirely on the 8 named stats). I kept the
  8 stats + XP (starts at 100) and skipped that stray sentence — flag it if
  you actually want a 9th/10th stat added.
