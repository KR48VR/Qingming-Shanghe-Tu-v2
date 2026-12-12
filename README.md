# River Atlas

An atlas of one painting: 清明上河图 (Along the River During the Qingming Festival) by Zhang Zeduan,
Northern Song dynasty, kept at the Palace Museum, Beijing.

Work in progress. There is no site here yet.

## What is here

| File | What it does |
|---|---|
| `steps/layers.py` | Takes a painting on silk apart by how it was made: the silk, the ink, the colour. |
| `checks/judge_layers.py` | Measures the three sheets against pass marks set before the step is run. |

## The picture

No picture is stored here yet. The work so far uses the Wikimedia Commons file
"Alongtheriver QingMing.jpg", a photograph of the original. Who took the photograph is not recorded there.

## Running the steps

They need Python with Pillow and numpy. Run Python with `-I`, and keep downloaded pictures in a folder
of their own, apart from these scripts.

```bash
python3 -I steps/layers.py picture.jpg out-folder x0 y0 x1 y1 2000
python3 -I checks/judge_layers.py out-folder
```
