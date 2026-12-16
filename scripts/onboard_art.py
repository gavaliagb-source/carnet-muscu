"""Affiches de l'accueil (assets/onboard/) : composées à partir des images du jeu. À relancer si le décor source change (puis augmenter ?v= dans obSlides)."""
from PIL import Image
BOX = {'monument': (290, 62), 'sanctuary': (0, 350), 'runes': (614, 292), 'forge': (0, 848), 'alchemy': (560, 868), 'house': (0, 1270), 'refuge': (582, 1328)}
D, L = 'assets/onboard/', 'assets/village/layers/autumn/day/'
v = Image.open(L + 'base_stage0.webp').convert('RGBA')
for k, p in BOX.items(): v.alpha_composite(Image.open(f'{L}{k}_lvl5.webp').convert('RGBA'), p)
v.crop((0, 40, 1080, 1640)).convert('RGB').resize((864, 1280), Image.LANCZOS).save(D + 'village.webp', quality=76, method=6)
Image.open('assets/dungeon/biome_neant_arena2.webp').convert('RGB').save(D + 'boss.webp', quality=74, method=6)
def part(src, x, w, out, h=1080): Image.open(src).convert('RGB').crop((x, 0, x + w, h)).save(D + out, quality=74, method=6)
part('assets/village/interiors/forge.webp', 620, 820, 'forge.webp')
part('assets/village/interiors/house.webp', 440, 820, 'house.webp')
def cut(src, out, h):
    a = Image.open(src).convert('RGBA'); a = a.crop(a.getchannel('A').point(lambda p: 255 if p > 12 else 0).getbbox())
    if a.height > h: a = a.resize((round(a.width * h / a.height), h), Image.LANCZOS)
    a.save(D + out, quality=82, method=6)
for s, o in [('g-m', 'h1'), ('gs-f', 'h2'), ('mr-f', 'h3')]: cut(f'hero/{s}.webp', o + '.webp', 900)
cut('assets/dungeon/boss_neant_leviathan_c.webp', 'leviathan.webp', 512)
cut('fam/follet-3.webp', 'follet.webp', 560)
