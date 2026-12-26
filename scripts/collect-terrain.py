"""Build six attributed map patches from public imagery and elevation tiles (Pillow)."""
import io
import json
import math
import pathlib
import subprocess
from concurrent.futures import ThreadPoolExecutor
from functools import lru_cache
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[1] / "public/terrain"
# Demo centres near each village. These are deliberately arbitrary survey locations.
CENTRES = dict(omalur=(11.746, 78.034), thondamuthur=(10.985, 76.808),
               melur=(10.046, 78.316), lalgudi=(10.878, 78.820),
               perundurai=(11.280, 77.576), orathanadu=(10.624, 79.249))
SIZE = 512
ZOOM = 14
WORLD = 256 * 2**ZOOM

@lru_cache(maxsize=128)
def tile(url):
    data = subprocess.check_output(["curl","-fsSL","--retry","3","--max-time","90",url])
    img = Image.open(io.BytesIO(data)).convert("RGB")
    assert img.size == (256,256)
    return img

def build(item):
    name, (lat, lon) = item
    cx = WORLD * (lon+180)/360
    cy = WORLD * (1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2
    left, top = round(cx-SIZE/2), round(cy-SIZE/2)
    mosaic = Image.new("RGB", (SIZE,SIZE))
    for y in range(top//256, (top+SIZE-1)//256+1):
        for x in range(left//256, (left+SIZE-1)//256+1):
            url=f"https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2020_3857/default/g/{ZOOM}/{y}/{x}.jpg"
            mosaic.paste(tile(url),(x*256-left,y*256-top))
    mosaic.save(ROOT / (name+".jpg"), quality=94)
    heights=[]
    for j in range(65):
        for i in range(65):
            x,y=int((left+i*SIZE/64)/4),int((top+j*SIZE/64)/4)
            r,g,b=tile(f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/12/{x//256}/{y//256}.png").getpixel((x%256,y%256))
            heights.append(round(r*256+g+b/256-32768,1))
    (ROOT / (name+".json")).write_text(json.dumps(dict(grid=65,heights=heights,zoom=ZOOM,left=left,top=top,size=SIZE,latitude=lat),separators=(',',':')))
    print(name, min(heights),max(heights),flush=True)

if __name__ == "__main__":
    ROOT.mkdir(exist_ok=True)
    with ThreadPoolExecutor(max_workers=6) as pool:
        list(pool.map(build,CENTRES.items()))
