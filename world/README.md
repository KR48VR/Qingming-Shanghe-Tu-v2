# River Atlas in 3D: the rules every builder follows

A 3D world made from the whole scroll, where a visitor can walk, fly or soar, where every person is a moving
figure, and where every part says how sure it is. It is a reconstruction and is always labelled as one.
The flat atlas (`src/`, `content/`, `site/`) stays as it is and remains the place where the evidence is kept.

Several builders work on this at once, each in its own session, each on one job. These rules are what makes
their work fit together as one world. If a rule here stops you doing your job well, say so in your report
and do not quietly break it.

## The rule of the 3D world

Everything new is built from the best evidence and marked. The painter drew one side of things, from one
high place, at one moment. Backs, insides, undersides, what happens next, the lifelike surfaces and the night
are all additions. An addition is allowed only if it carries its mark and its source or stated reason.

## Marks

The same five marks as the flat atlas, used for every object and for each part of an object:

| mark | meaning |
|---|---|
| `seen` | Visible in the painting. Give the place in the painting. |
| `documented` | A source of the time, or a study of it, says so. Give the source and where in it. |
| `reading` | An interpretation: ours or a scholar's. Give whose, and what it rests on. |
| `uncertain` | Nothing speaks. The plainest form that fits the rest. Say why this form. |
| `disagree` | Scholars disagree. Keep both versions and name both. |

Marks are per part. The front of a shop may be `seen`, its back wall a `reading`, its inside `uncertain`.
Sources are named by their id in `content/sources.json`. Only Claude, who directs, adds sources and
writes the rule books in `world/data/rules/`. If you need evidence that is not there, ask in your report; do
not make it up, and do not cite anything you have not been given.

## One world

- **Painting dots.** `[x, y]` on the whole scroll at full size, 36,824 by 1,757 dots, x from the left edge,
  y from the top. The whole scroll at full size, already joined and in these dots, is in `site/tiles/painting/0/`,
  cut to 512-dot tiles named `<column>_<row>.jpg`: join the tiles you need. (`picture/` holds the five parts as
  they were downloaded, in their own dots; do not measure from those.) The six stretches are in `content/scroll.json`; in dots: opening 28600 to 36824,
  river 19846 to 28600, bridge 15926 to 19846, street 8520 to 15926, gate 5040 to 8520, city 0 to 5040.
  The flat atlas writes places as shares `[along, down]`, where `along = 1 - x / 36824` and `down = y / 1757`.
- **World.** Metres. X runs along the scroll and grows with painting x. Y is up. Z comes toward the painter:
  what is lower in the painting is nearer and has larger Z.
- **The painter's view.** `world/src/painter.js` is the only way between painting dots and the world, in
  both directions: `toGround(x, y)` gives the point on the ground that a painting dot shows, and
  `toPainting(X, Y, Z)` gives where a world point falls in the painting. Nothing else converts. The painter
  does not look through a tilted camera: he draws uprights at their full height, as if seen from the side, and
  lays the ground back behind them at a fraction of its true depth. That fraction, the scale, and the
  measurements they rest on are recorded in `world/data/painter.json`.
- **The world is a place.** (This replaces an earlier rule, "the painter's sizes are kept", which made the bridge a
  wedge and the far people half-sized, and looked wrong from everywhere but the painter's side.) The painter draws
  near things large and far things small. The world undoes that: every person, animal and thing is built at its
  true size, whatever size it is painted. A standing adult is about 1.6 m anywhere; a bridge is the same width from
  end to end; a walker's eye stays at one height. `P.localSize(x, g)` still says how large the painter draws things
  at a place, and is used to undo his sizing, never to shrink the world.
- **Where things stand.** Each thing keeps the place the painter gave it, by its anchor (a person's foot, a
  building's footing). Built at true size, far things need more room than he gave them, so some must move apart.
  They move as little as possible, keep their order and their neighbours, and stay on what they stand on. Every
  move is recorded in `world/data/sections/<stretch>/place.json`, with how far and why. Nothing moves silently.
- **The cost, stated.** The world no longer lines up exactly with the painting from the painter's side. The
  painter's view stays, to compare the two, and each thing can say how far it stands from its painted place.
- **The painter's brushwork belongs to his side.** A surface shows the painting's own pixels only when it is seen
  from near the painter's direction. From elsewhere it is drawn plainly, in the same hand: line, wash, the pattern
  of tile, plank and thatch. Paint seen from the wrong side is worse than no paint.
- **Look from where nobody has looked.** Every job is checked from above, from behind and from the far end, with
  time running, as well as from the painter's side. The awkward views are kept as links and pictures.
- **One clock.** Time `t` is seconds since the painted moment, and `t = 0` is the painting: everything stands
  exactly where and how the painter put it. The world steps in fixed steps from `t = 0`, with numbered random
  draws from a fixed seed. No `Math.random`, no wall-clock time in what happens. The same start always gives the
  same events. "Back to the painted moment" sets `t = 0`.
- **One river, one road.** Ground, water, roads and banks are continuous across the six stretches. A boat or a
  walker can cross from one stretch to the next.

## Looks and light

Shape and facts are shared; a look is a swappable skin over them.

- **Painted look** (first): ink lines and pale washes on silk tone, so that the world belongs to the painting.
  Where a surface is `seen`, it carries the painting's own brushwork, taken from the painting through the
  painter's view.
- **Lifelike look** (second): the same shapes with lifelike surfaces and light. Every surface, colour and
  shadow in it is an addition and is labelled so.
- **Light.** Day, as painted. Night is an option, labelled as added wherever it shows.
- **Shade.** A faint ink shade lies under every person, animal and thing, so that they sit on the ground.
  The painter casts no shadows. The shade is ours, and a tap on it says so. It is never dark.
- **Heads are natural size.** The painter draws heads large: the middle head in the bridge stretch is 1.3
  times a natural one. A place at true size has people with natural heads. His measure stays in the data
  as his way of drawing, and is not built.

Keep looks in `world/src/looks/`. Nothing about shape, place or behaviour may depend on which look is on.

## Honesty on screen

- Any object can be tapped: it says what it is, its mark, its source, and shows the painting's own detail of it.
- An evidence view tints everything by mark and gives, for what is on screen, the share under each mark.
- The page opens on the painted moment, held still. Time runs when the visitor asks for it.
- The painter's view shows the painting itself, alone, with one clear switch between the painting and the
  world from his side. The two are never blended into one picture: the world is a place at true size and no
  longer lines up with his drawing. Time is held at the painted moment in that view.
- In the evidence view each mark has its own pattern as well as its own colour.
- Wherever a translation is shown, the page says who made it. Until a Chinese reader has checked the Chinese,
  it says that an AI assistant made the translation and that no Chinese reader has yet checked it.
- A scholarly dispute is told on the card of the thing it concerns, and that thing carries the mark `disagree`.
  A thing set against the painting by one study only is a `reading`.
- Nothing on the site speaks of anyone behind the project: no person, no role, no "we were asked to".
  A reading is "our reading".
- Every screen says this is a reconstruction, in English and simplified Chinese, with the way back to the painting.

## Files

| Place | What it holds | Who writes it |
|---|---|---|
| `world/README.md` | These rules. | Claude |
| `world/data/rules/` | The rule books: what the evidence says about each kind of thing. | Claude |
| `world/data/painter.json` | The painter's view: tilt, scale, and the measurements behind them. | Ground builder |
| `world/data/ground.json` | The ground of the whole scroll: water, banks, roads, footprints. | Ground builder |
| `world/data/sections/<stretch>/census.json` | The count: every person, animal, boat, cart and building in a stretch. | Count builder |
| `world/src/` | The world's code. | The builder whose brief names the file |
| `world/vendor/` | Other people's code, pinned, each with its licence. | Ground builder |
| `world/checks/` | Try-outs that print each pass mark with its result. | Each builder, for its own job |
| `world/shots/` | A few small pictures of results, for checking. | Each builder |
| `steps/build_world.py` | Copies and prepares `world/` into `site/world/`. | Ground builder |
| `site/world/` | The built world, served as it is. | Built, not written by hand |

Do not change `src/`, `content/`, `steps/build_site.py`, `checks/`, `picture/` or anything in `site/` outside
`site/world/`. They belong to the flat atlas.

## How it is made

- Plain files that a browser reads directly: no accounts, no trackers, nothing fetched from another site when
  the page runs. three.js is the one library, kept in `world/vendor/` at a pinned version with its licence.
- It must work on a phone: by touch, at a phone's size, at 30 pictures a second or better in the bridge stretch.
  Draw many like things in one go, and show less when far away.
- It must work by keyboard as well as by touch. A device that asks for less movement gets a still world to
  step through, not a moving one.
- Every word a visitor reads is in English and simplified Chinese, in plain language.
- The page keeps `noindex` and is not linked from the atlas until Claude says so.

## Working in this repository

- Work only on the branch `claude/exciting-rubin-i67vyb`. Before every push:
  `git fetch origin claude/exciting-rubin-i67vyb && git merge --no-edit FETCH_HEAD`. Never force-push.
  Do not open a pull request. Every push publishes the site.
- Touch only the files your brief names.
- Do not fetch anything from Wikipedia or Wikimedia. The picture is already here.
- Write nothing about any person involved in the project into the repository.
- Set your pass marks before you run a step, and do not change a mark after seeing a result. If a mark fails,
  report the failure.
- Check your work in a real browser page, at a phone's size and a computer's, not only by reading the code.
- Report what failed, what is not solved, and your own mistakes, as plainly as what worked.
