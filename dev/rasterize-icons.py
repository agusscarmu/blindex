"""Rasteriza los íconos PNG a partir de dev/icon-shapes.json (requiere Pillow)."""
import json, pathlib
from PIL import Image, ImageDraw, ImageColor

ROOT = pathlib.Path(__file__).resolve().parent.parent
data = json.loads((ROOT / 'dev' / 'icon-shapes.json').read_text())
SS = 4  # supersampling para bordes suaves


def color(c):
    if c.startswith('rgba'):
        r, g, b, a = [float(v) for v in c[5:-1].split(',')]
        return (int(r), int(g), int(b), int(a * 255))
    return ImageColor.getrgb(c) + (255,)


def render(shapes, size):
    big = 512 * SS
    img = Image.new('RGBA', (big, big), color(data['bg']))
    for s in shapes:
        layer = Image.new('RGBA', (big, big), (0, 0, 0, 0))
        d = ImageDraw.Draw(layer)
        col = color(s['color'])
        if s['type'] == 'poly':
            pts = [(x * SS, y * SS) for x, y in s['points']]
            w = s['width'] * SS
            d.line(pts, fill=col, width=round(w), joint='curve')
            for x, y in pts:  # puntas redondeadas
                d.ellipse([x - w / 2, y - w / 2, x + w / 2, y + w / 2], fill=col)
        elif s['type'] == 'circle':
            (x, y), r = s['c'], s['r']
            d.ellipse([(x - r) * SS, (y - r) * SS, (x + r) * SS, (y + r) * SS], fill=col)
        else:
            d.polygon([(x * SS, y * SS) for x, y in s['points']], fill=col)
        img = Image.alpha_composite(img, layer)
    return img.resize((size, size), Image.LANCZOS).convert('RGB')


out = ROOT / 'icons'
render(data['any'], 512).save(out / 'icon-512.png')
render(data['any'], 192).save(out / 'icon-192.png')
render(data['any'], 180).save(out / 'apple-touch-icon.png')
render(data['maskable'], 512).save(out / 'icon-maskable-512.png')
print('PNG generados en icons/')
