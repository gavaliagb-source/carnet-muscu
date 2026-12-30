# Vérifie la syntaxe du grand script de index.html (lancé par GitHub à chaque push et chaque demande de fusion).
import re, subprocess, sys
s = open('index.html', encoding='utf-8').read()
big = max(re.finditer(r'<script>(.*?)</script>', s, re.S), key=lambda x: len(x.group(1)))
open('/tmp/main.js', 'w', encoding='utf-8').write(big.group(1))
r = subprocess.run(['node', '--check', '/tmp/main.js'], capture_output=True, text=True)
if r.returncode:
    print(r.stderr[:3000]); sys.exit(1)
for f in ['sw.js', 'exos.js', 'exos-plus.js', 'runelift-v2.js', 'coach-prog.js', 'food-score.js', 'coach-suivi.js', 'village.js', 'gear.js', 'interiors.js', 'grimoire.js', 'guild.js', 'i18n-en.js', 'food-import.js', 'restos.js', 'cardio-track.js', 'food.js', 'pose.js', 'gage-cam.js', 'coach.js', 'exos-share.js', 'moderation.js', 'stats.js', 'raid-dice.js', 'rogue-sfx.js', 'rogue-music.js', 'fam-voice.js', 'rogue-ui.js', 'rf-engine.js', 'rf-icons.js', 'rf-fx.js', 'rf-ui.js', 'garde-engine.js', 'garde-arbres.js', 'garde-ui.js']:
    r = subprocess.run(['node', '--check', f], capture_output=True, text=True)
    if r.returncode: print(f, r.stderr[:2000]); sys.exit(1)
print('Syntaxe OK')
