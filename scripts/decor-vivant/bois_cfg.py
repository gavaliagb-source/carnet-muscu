"""Bois d'Ambre : ce qui bouge et où (pixels de l'image 1344 x 756)."""
ID = 'bois'; TAILLE = (1344, 756)
SOURCES = {(s, h): __import__('os').path.join(__import__('os').environ.get('RL_SOURCES', '.'), f'{n:02d}_amber_woods_{s}_{h}.png') for n, (s, h) in enumerate([(s, h) for s in ('summer', 'autumn', 'winter', 'spring') for h in ('day', 'night')], 1)}
LANTERNE = dict(pivot=(267.2, 295.0), poly=[(262.9, 317.9), (271.3, 317.9), (273.8, 321.7), (286.4, 331.0), (286.4, 334.7), (282.2, 336.4), (280.1, 355.3), (281.0, 360.8), (278.0, 362.9), (272.2, 365.0), (269.2, 367.9), (266.3, 365.0), (259.6, 362.9), (256.6, 360.8), (257.5, 355.3), (255.4, 336.4), (251.2, 334.7), (251.2, 331.0), (260.4, 321.7)], chaine=(263.6, 295.0, 270.8, 309.5), anneau=(267.1, 312.9, 4.9))
