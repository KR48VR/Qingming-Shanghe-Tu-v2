# River Atlas

An atlas of one painting: 清明上河图 (Along the River During the Qingming Festival) by Zhang Zeduan,
Northern Song dynasty, kept at the Palace Museum, Beijing.

Work in progress. One scene, the bridge, is built as a first version.

It is published at https://kr48vr.github.io/Qingming-Shanghe-Tu-v2/

## How it is meant to be used

The painting comes first. Nothing is marked on it. A visitor taps whatever catches the eye, and what is
there lights up while the rest steps back. "What is known" opens the notes. "Look closer" opens the people
and objects an activity is made of. The painting can also be pulled apart into four sheets (the
activities, the colour, the ink, the silk), and the activities sheet pulled apart again into its pieces,
each one a way in. Every note says where it comes from: seen in the picture, said about
this painting, or known about the time.

## What is here

| Folder or file | What it holds |
|---|---|
| `content/painting.json` | The painting, and the picture of it used here. |
| `picture/` | The picture itself, at full size, in five parts, with where it came from and what has been checked. |
| `content/bridge.json` | The bridge scene: its activities, the people and objects in each, and every note. English and simplified Chinese. |
| `content/sources.json` | The sources the notes rest on, with the date each was checked. |
| `src/` | The viewer: one page, its styles and its script. |
| `steps/layers.py` | Takes a painting on silk apart by how it was made: the silk, the ink, the colour. |
| `steps/build_site.py` | Cuts the picture and its three sheets into tiles and puts the site together. |
| `checks/judge_layers.py` | Measures the three sheets against pass marks set before the step is run. |
| `checks/try_all.sh` | Tries the site as a visitor would, at a phone's size and a computer's, and prints every pass mark with its result. It runs the try-outs beside it (`try_*.js`) and `verdict.js` reads what they found. |
| `site/` | The built site, ready to be served as it is. |
| `.github/workflows/publish.yml` | Puts the `site/` folder on the project's public web address each time the project changes. It does nothing until that address is switched on in the project's settings (Pages, Source: GitHub Actions). |

## How places are written

Every place in the lists is written as `[along, down]`. `along` is the share of the painting's length,
measured from its right-hand end, where reading begins. `down` is the share of its height, measured from
the top. Both run from 0 to 1, so a better picture can be swapped in later and everything still lines up.

Name-tags, such as `boat-in-trouble`, do not change once given.

## The picture

The work so far uses the Wikimedia Commons file "Alongtheriver QingMing.jpg", a photograph of the
original. Who took the photograph is not recorded there. It is marked public domain there. Only the part
that shows the bridge is stored here, as tiles in `site/tiles/`.

## What is rough in this first version

- The lit areas were placed by hand and are rough. Each says so in the lists (`outline_from`).
- The ink, colour and silk sheets are made at half the picture's sharpness. The silk sheet is an estimate,
  carried across from the bare places.
- The Chinese text has not yet been checked by a Chinese reader.

## Building it

Python with Pillow and numpy. Run Python with `-I`, and keep downloaded pictures in a folder of their own,
apart from these scripts.

```bash
python3 -I steps/layers.py picture/section3.jpg sheets 1360 24 5280 1768 1960
python3 -I checks/judge_layers.py sheets
python3 -I steps/build_site.py picture/section3.jpg 1360 24 5280 1768 sheets site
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
