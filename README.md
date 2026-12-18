# River Atlas

An atlas of one painting: 清明上河图 (Along the River During the Qingming Festival) by Zhang Zeduan,
Northern Song dynasty, kept at the Palace Museum, Beijing.

Work in progress. The whole scroll can be travelled, from its right-hand end to its left, and 59 places
along it are written about so far, in six stretches. One stretch, the bridge, is worked out further: its
activities open into their people and objects, and it can be pulled apart. Six places can be set moving for a few
seconds: an arm reaching out to a child near the start, a seated merchant's pointing arm at the landing, the long
oar before the bridge, three arms at the boat in trouble under the bridge, the boat with an oar at each end, and
the wheel-maker's mallet.

It is published at https://kr48vr.github.io/Qingming-Shanghe-Tu-v2/

## How it is meant to be used

The painting comes first. Nothing is marked on it. It is one long picture, and it opens at its right-hand
end, where a handscroll is begun. A strip of the whole scroll under it shows where you are and takes you
anywhere. A visitor taps whatever catches the eye, and what is
there lights up while the rest steps back. "What is known" opens the notes. At the bridge, "Look closer" opens the people
and objects an activity is made of. "Walk through it" visits every place in the order the scroll is read.
Where a place can be set moving, "Set it moving" does so for a few seconds and brings it to rest exactly as painted.
"Let it unroll" sets the view travelling left by itself at one slow pace, about five minutes from end to end, as a
handscroll is read; it rests while each moving part stirs once, and a tap stops it where it is. Ink, colour and silk can each be seen alone, along the whole scroll. At the bridge the painting can also be pulled apart into four sheets (the
activities, the colour, the ink, the silk), and the activities sheet pulled apart again into its pieces,
each one a way in. Every note says where it comes from: seen in the picture, said about
this painting, or known about the time.

## What is here

| Folder or file | What it holds |
|---|---|
| `content/painting.json` | The painting, and the picture of it used here. |
| `picture/` | The picture itself, at full size, in five parts, with where it came from and what has been checked. |
| `content/scroll.json` | The stretches of the scroll, in the order it is read. Together they cover its whole length. |
| `content/opening.json`, `river.json`, `bridge.json`, `street.json`, `gate.json`, `city.json` | One list for each stretch: its places and every note about them, in English and simplified Chinese. The bridge's list also holds the people and objects in each activity. |
| `content/sources.json` | The sources the notes rest on, with the date each was checked. |
| `src/` | The viewer: one page, its styles and its script. |
| `steps/layers.py` | Takes a painting on silk apart by how it was made: the silk, the ink, the colour. Works on one picture, sized by its height. |
| `steps/join.py` | Joins the picture's five parts into the whole scroll, trimmed to the painted silk. |
| `steps/layers_scroll.py` | Runs `layers.py` along the whole scroll a stretch at a time, so each stretch is judged by its own grain, and blends the overlaps. |
| `steps/build_site.py` | Holds the lists to their rules (every place inside its stretch, every note with its kind, its mark and both languages, every note that is not simply seen with its source). Then joins the picture's five parts, cuts the whole scroll into tiles, makes the strip, cuts the bridge's three sheets and its pieces, and puts the site together. |
| `site/moving/` | For a place that can be set moving: the piece, cut from the painting along its outline, and a patch of the silk's tone for where it stood. Both are cut to the painting's own tiles. |
| `checks/judge_layers.py` | Measures the three sheets of one scene against pass marks set before the step is run. |
| `checks/judge_scroll.py` | Measures the three sheets of the whole scroll: ten stretches, the four joins between the picture's parts, and the bridge against its own run. |
| `checks/try_all.sh` | Tries the site as a visitor would, at a phone's size and a computer's, and prints every pass mark with its result. It runs the try-outs beside it (`try_*.js`) and `verdict.js` reads what they found. |
| `site/` | The built site, ready to be served as it is. |
| `.github/workflows/publish.yml` | Puts the `site/` folder on the project's public web address each time the project changes. It does nothing until that address is switched on in the project's settings (Pages, Source: GitHub Actions). |

## How places are written

Every place in the lists is written as `[along, down]`. `along` is the share of the painting's length,
measured from its right-hand end, where reading begins. `down` is the share of its height, measured from
the top. Both run from 0 to 1, so a better picture can be swapped in later and everything still lines up.

Name-tags, such as `boat-in-trouble`, do not change once published.

Each note has a kind (seen in the picture, said about this painting, known about the time) and a mark
(seen, a reading, documented, uncertain, scholars disagree). A note that is not simply seen names its
source, and where in the source. `to_check` holds what is still to be confirmed.

## Rules for anything that moves

1. The painting is the resting state. A movement begins on what is painted and returns to it. One tap stops it.
2. Only what the painter caught moving moves.
3. How it moves comes from sources. Each movement has its own notes, marked like every other note.
4. Nothing new is drawn. The moving piece is cut from the painting. Where it moves aside, only the tone of the
   bare silk shows, estimated from the bare places near by, and the page says so.
5. Quiet: small and slow, off until asked for, and never shown to a device that asks for less movement.

The unrolling keeps the same rules. Nothing is laid on the painting while it travels but the parts that move.

Where a moving piece would travel less than about two dots of the screen (1.8), "Set it moving" first brings the
painting closer by itself: a glide of under a second, by the same steps as the Closer button, until the movement
can be seen with every moving part still in view. When the movement is over the painting glides back to the size
and the place it had. A visitor who moves or sizes the painting meanwhile is left where they are. The unrolling
does the same: where it meets such a part, the travel comes to rest, the painting comes closer, the part moves
once, the painting goes back, and the travel goes on from where it rested.

In the lists, a place that can move has a `moving` entry: one or more pieces, each with its outline and the
point it turns about, in dots of the painted silk; how far each turns; whether it sways from side to side or
taps (draws back one way and strikes home); and its notes. Only things that swing or tap in place can move
this way. Things that walk cannot, because their legs would have to be drawn anew.

## The picture

The work so far uses the Wikimedia Commons file "Alongtheriver QingMing.jpg", a photograph of the
original. Who took the photograph is not recorded there. It is marked public domain there. Its five parts
are kept in `picture/`, with what is known of where they came from.

## What is rough in this first version

- The lit areas were placed by hand and are rough. Each says so in the lists (`outline_from`). Away from the
  bridge they are plain boxes, and two that lie close may overlap; a tap there means the smaller.
- The ink, colour and silk sheets are made at half the picture's sharpness. The silk sheet is an estimate,
  carried across from the bare places.
- At the scroll's right-hand end the silk is badly worn. There the ink sheet keeps the lines but loses some
  pale washes, and shows some stains as ink. That stretch missed two of the step's pass marks.
- At the very left edge the colour sheet reads a strip of bare silk as pale paint.
- The Chinese text has not yet been checked by a Chinese reader.
- Pulling apart, and looking closer at the people and objects, work only at the bridge; the page says so.
- At the bridge three arms move and two more boatmen's arms do not: those rest on painted wood, and moving
  them would mean drawing the wood behind them afresh. How far and how fast an arm sways is a guess.
- The coming closer has been tried in a test browser only (Chromium), not yet by a person on a phone.
- The first three movements are first trials. Their outlines were placed by hand. Each swing is kept small, so that
  the men need not be drawn stepping; the real sweep of an oar was very likely wider. The wheel-maker's hands
  and arms stay still while his mallet swings. What is known of how such an oar was
  worked comes from Needham (1971), read in a machine-read scan and not yet checked against the printed pages,
  and second-hand from an account of Yangtze boats in the last century.
- The notes rest on two writers so far (Valerie Hansen 1996, Yu Hui 2012). Where they differ, both are given.
  Some of what Yu Hui says about the time has no source named in his lecture; those notes say what is
  still to be checked.

## Building it

Python with Pillow and numpy. Run Python with `-I`, and keep downloaded pictures in a folder of their own,
apart from these scripts.

```bash
python3 -I steps/join.py whole.png
python3 -I steps/layers_scroll.py whole.png sheets 18412
python3 -I checks/judge_scroll.py sheets
python3 -I steps/build_site.py sheets site
```

## Trying it

After any change to the viewer, run every try-out with one command. It needs Node, and once: `npm install` inside `checks/`.

```bash
checks/try_all.sh
```

It prints each pass mark as `pass` or `FAIL`. A try-out that does not finish counts as failed.
To try a live address instead of the `site` folder, give the address:

```bash
checks/try_all.sh https://example.org/the-site/
```

These run in a test browser. They do not stand in for a person trying it on a real phone.
