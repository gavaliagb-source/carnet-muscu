#!/usr/bin/env python3
"""Voix guidées de la Méditation (12.18.0).

Génère les 15 segments (dont 3 courts pour les phases de respiration de 5 s ou moins) en français (fr-FR-DeniseNeural) et en anglais (en-US-JennyNeural), voix féminine, vitesse -15 %,
dans assets/meditation/fr/ et assets/meditation/en/ (mêmes noms de fichiers dans les deux langues).
L'appli lit ces fichiers ; s'il en manque un, elle prend la voix du téléphone, puis se tait sans erreur.

Sur GitHub : onglet Actions → « Générer les voix de méditation » → Run workflow (le fichier .github/workflows/generate-meditation-voices.yml
lance ce script et pousse les mp3). Usage local, depuis la racine du dépôt :
    pip install edge-tts
    python3 scripts/generate-meditation-audio.py          # crée seulement les fichiers manquants
    python3 scripts/generate-meditation-audio.py --force  # refait tout
"""
import asyncio, os, sys

import edge_tts

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'meditation')
RATE = '-15%'
VOICES = {'fr': 'fr-FR-DeniseNeural', 'en': 'en-US-JennyNeural'}
LINES = {
    'intro': ("Installe-toi confortablement. Relâche les épaules et ferme doucement les yeux.", "Get comfortable. Relax your shoulders and gently close your eyes."),
    'inspire': ("Inspire lentement par le nez.", "Breathe in slowly through your nose."),
    'retiens': ("Retiens doucement ta respiration.", "Gently hold your breath."),
    'inspire_court': ("Inspire.", "Breathe in."),
    'retiens_court': ("Retiens.", "Hold."),
    'expire_court': ("Expire.", "Breathe out."),
    'expire': ("Expire longuement par la bouche et laisse partir la tension.", "Exhale slowly through your mouth and let the tension go."),
    'scan_tete': ("Desserre la mâchoire, relâche le front et les yeux.", "Unclench your jaw, and soften your forehead and eyes."),
    'scan_epaules': ("Laisse tes épaules tomber lourdement, loin de tes oreilles.", "Let your shoulders drop heavily, away from your ears."),
    'scan_dos': ("Relâche le haut du dos, les lombaires et le ventre.", "Release your upper back, lower back, and belly."),
    'scan_jambes': ("Sens tes jambes devenir lourdes et complètement détendues.", "Feel your legs grow heavy and completely relaxed."),
    'focus_avant': ("Visualise ta séance. Calme, précis, présent sur chaque répétition.", "Picture your workout. Calm, focused, present on every single rep."),
    'recup_apres': ("Ton corps a bien travaillé. Laisse ton rythme cardiaque redescendre tranquillement.", "Your body worked hard. Let your heart rate slow down naturally."),
    'pensee': ("Si une pensée passe, observe-la sans la suivre et reviens simplement à ton souffle.", "If a thought drifts by, notice it without following it, and simply return to your breath."),
    'fin': ("Prends une dernière grande inspiration. Quand tu es prêt, rouvre doucement les yeux.", "Take one last deep breath. Whenever you're ready, gently open your eyes."),
}


async def make(text, voice, path, tries=5):
    """Le service ferme parfois la connexion sans raison (erreur passagère) : on réessaie en attendant un peu plus à chaque fois."""
    for n in range(1, tries + 1):
        try:
            await edge_tts.Communicate(text, voice, rate=RATE).save(path)
            if os.path.getsize(path) > 1000:
                return True
            raise RuntimeError('fichier vide')
        except Exception as e:
            if os.path.exists(path):
                os.remove(path)
            print(f'  essai {n}/{tries} raté : {type(e).__name__}', flush=True)
            await asyncio.sleep(3 * n)
    return False


async def main(force):
    made, failed = 0, []
    for i, (lang, voice) in enumerate(VOICES.items()):
        out = os.path.join(ROOT, lang)
        os.makedirs(out, exist_ok=True)
        for key, texts in LINES.items():
            path = os.path.join(out, key + '.mp3')
            if os.path.exists(path) and not force:
                continue
            if await make(texts[i], voice, path):
                made += 1
                print(f'{lang}/{key}.mp3', flush=True)
            else:
                failed.append(f'{lang}/{key}')
            await asyncio.sleep(1)
    print(f'{made} fichier(s) créé(s) dans {os.path.normpath(ROOT)}')
    if failed:
        print('Raté(s), à relancer : ' + ', '.join(failed))
        sys.exit(1)


if __name__ == '__main__':
    asyncio.run(main('--force' in sys.argv))
