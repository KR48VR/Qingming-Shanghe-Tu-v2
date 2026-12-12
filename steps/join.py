"""Joins the picture's five parts into the whole scroll, trimmed to the painted silk, and saves it without loss.
usage: join.py <out.png>
The parts and the edges of the painted silk are read from content/painting.json."""
import sys, os, json
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
about = json.load(open(os.path.join(here, 'content', 'painting.json'), encoding='utf-8'))['picture']
parts = [Image.open(os.path.join(here, f)).convert('RGB') for f in about['parts']['files']]      # part 1 is the left-hand end
row = Image.new('RGB', (sum(p.width for p in parts), parts[0].height)); x = 0
for p in parts: row.paste(p, (x, 0)); x += p.width
silk = about['painted_silk_in_this_picture']; whole = row.crop((silk['left'], silk['top'], silk['right'], silk['bottom']))
whole.save(sys.argv[1], compress_level=3); print('the whole scroll:', whole.size)
