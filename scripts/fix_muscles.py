#!/usr/bin/env python3
"""12.150.0 : corrige les muscles de EXOS (exos.js) par famille de mouvement. Relançable : un 2e passage ne change rien.
Usage : python3 scripts/fix_muscles.py [--ecrire]   (sans option : montre seulement les différences)"""
import json, re, sys
src = open('exos.js', encoding='utf-8').read()
i = src.index('[['); j = src.index(']];', i) + 2
EX = json.loads(src[i:j])
P, S = 2, 3
ONE = {  # cas particuliers : nom -> (principal, secondaires)
 'Farmers Walk': ('forearms', 'traps,abs'), 'Potty Squat': ('quads', 'glutes,adductors'), 'Lunge With Twist': ('quads', 'glutes,hamstrings,abs'),
 'Gorilla Chin': ('lats', 'biceps,abs'), 'Assisted Prone Rectus Femoris Stretch': ('quads', ''), 'Ski Ergometer': ('lats', 'triceps,abs'),
 'Modified Push Up To Lower Arms': ('triceps', 'pectorals,delts'), 'Band Straight Leg Deadlift': ('hamstrings', 'glutes,spine'),
 'Chin-Ups (Narrow Parallel Grip)': ('lats', 'biceps,upper back,forearms'), 'Dumbbell Straight Leg Deadlift': ('hamstrings', 'glutes,spine'),
 'Kettlebell Pistol Squat': ('quads', 'glutes,adductors'), 'Single Leg Squat (Pistol) Male': ('quads', 'glutes,adductors'),
 'Sled 45° Leg Wide Press': ('glutes', 'quads,adductors'), 'Smith Sumo Squat': ('glutes', 'quads,adductors'),
 'Kettlebell Alternating Hang Clean': ('hamstrings', 'glutes,traps,forearms'), 'Kettlebell Double Alternating Hang Clean': ('hamstrings', 'glutes,traps,forearms'),
 'Kettlebell Hang Clean': ('hamstrings', 'glutes,traps,forearms'), 'Power Clean': ('hamstrings', 'glutes,quads,traps'), 'Dumbbell Clean': ('glutes', 'hamstrings,quads,traps'),
 'Snatch Pull': ('hamstrings', 'glutes,quads,traps'), 'Squat Jerk': ('quads', 'glutes,delts,triceps'), 'Barbell Clean And Press': ('quads', 'glutes,delts,triceps,traps'),
 'Barbell Pin Presses': ('triceps', 'pectorals,delts'), 'Landmine 180': ('abs', 'delts'), 'Band Squat Row': ('quads', 'glutes,upper back'),
 'Barbell Overhead Squat': ('quads', 'glutes,adductors,delts'), 'Sissy Squat': ('quads', ''), 'Weighted Sissy Squat': ('quads', ''),
 'Front Lever': ('abs', 'lats,forearms'), 'Front Lever Reps': ('lats', 'upper back,abs'), 'Back Lever': ('lats', 'biceps,abs,delts'), 'Skin The Cat': ('lats', 'delts,abs'),
 'Medicine Ball Overhead Slam': ('lats', 'abs,triceps'), 'One Arm Slam (With Medicine Ball)': ('abs', 'lats'), 'Rope Climb': ('lats', 'biceps,forearms,upper back'),
 'Dumbbell Lunge With Bicep Curl': ('biceps', 'quads,glutes,forearms'), 'Dumbbell Step Up Single Leg Balance With Bicep Curl': ('biceps', 'quads,glutes,forearms'),
 'Dumbbell Bicep Curl Lunge With Bowling Motion': ('biceps', 'quads,glutes,forearms'), 'Dumbbell Biceps Curl Squat': ('biceps', 'quads,glutes,forearms'),
 'Dumbbell Seated Biceps Curl To Shoulder Press': ('biceps', 'delts,triceps,forearms'), 'Dumbbell Standing Alternate Hammer Curl And Press': ('biceps', 'delts,triceps,forearms'),
 'Dumbbell Forward Lunge Triceps Extension': ('triceps', 'quads,glutes'), 'Cable Pulldown Bicep Curl': ('biceps', 'forearms,lats'),
 'Biceps Pull-Up': ('biceps', 'lats,upper back,forearms'), 'Biceps Narrow Pull-Ups': ('biceps', 'lats,upper back,forearms'),
 'Outside Leg Kick Push-Up': ('pectorals', 'triceps,delts,abs'), 'Push-Up Inside Leg Kick': ('pectorals', 'triceps,delts,abs'), 'Spider Crawl Push Up': ('pectorals', 'triceps,delts,abs'),
 'Superman Push-Up': ('pectorals', 'triceps,delts,abs'), 'Shoulder Tap Push-Up': ('pectorals', 'triceps,delts,abs'), 'Cable One Arm Lateral Bent-Over': ('pectorals', 'delts'),
 'Isometric Chest Squeeze': ('pectorals', 'delts'), 'Dumbbell Iron Cross': ('delts', 'traps'), 'Dumbbell Standing Around World': ('delts', 'pectorals'), 'Weighted Round Arm': ('delts', ''),
 'Dumbbell Standing Alternate Raise': ('delts', 'traps'), 'Dumbbell Raise': ('delts', 'traps'), 'Dumbbell Incline Y-Raise': ('delts', 'traps,upper back'), 'Barbell Decline Close Grip To Skull Press': ('triceps', 'pectorals,delts'), 'Band Y-Raise': ('delts', 'traps,upper back'),
 'Scapular Pull-Up': ('traps', 'lats,upper back'), 'Scapula Dips': ('traps', 'pectorals'), 'Scapula Push-Up': ('serratus anterior', ''), 'Incline Scapula Push Up': ('serratus anterior', ''),
 'Barbell Clean-Grip Front Squat': ('quads', 'glutes,adductors,spine'), 'Smith Front Squat (Clean Grip)': ('quads', 'glutes,adductors'), 'Dumbbell Lying Rear Delt Row': ('delts', 'upper back,traps,biceps'),
 'Elevator': ('spine', 'glutes,hamstrings'), 'Kick Out Sit': ('quads', 'abs'), 'Kettlebell Bottoms Up Clean From The Hang Position': ('hamstrings', 'glutes,forearms,delts'),
 'Glute-Ham Raise': ('hamstrings', 'glutes,spine'), 'Curtsey Squat': ('quads', 'glutes,adductors'), 'Barbell Front Raise And Pullover': ('pectorals', 'delts,lats'),
}
def fix(n, p, s):
    if n in ONE: return ONE[n]
    l = n.lower().replace('-', ' '); h = lambda r: re.search(r, l)
    if h(r'stretch|yoga|pose\b|roller (?!body|reverse)|circles|toe touch|cobra'): return p, s
    if h(r'wrist curl|finger curl|pronation|supination|wrist roll|hand squeeze|gripper|one arm rotate'): return 'forearms', ''
    if p == 'pectorals':
        if h(r'pullover'): return p, 'lats,triceps'
        if h(r'\bfly|flyes|crossover|cross over|breeding|svend'): return p, 'delts'
    if p == 'lats':
        if h(r'muscle up'): return p, 'biceps,triceps,pectorals,upper back'
        if h(r'pullover to press'): return p, 'triceps,pectorals,delts'
        if h(r'pullover'): return p, 'pectorals,triceps'
        if h(r'straight arm|pushdown'): return p, 'triceps,upper back'
        if h(r'\brow\b'): return p, 'upper back,biceps,delts,forearms'
        if h(r'pull ?up|chin|pulldown|twisting pull'): return p, 'biceps,upper back,forearms' + (',abs' if h(r'^l pull') else '')
    if p == 'upper back' and h(r'\brow\b') and not h(r'rear delt|renegade'): return p, 'lats,biceps,delts,forearms'
    if p == 'upper back' and h(r'renegade'): return p, 'lats,biceps,abs'
    if p == 'delts':
        if h(r'external'): return p, ''
        if h(r'internal rotation'): return p, 'pectorals'
        if h(r'thruster'): return p, 'triceps,quads,glutes'
        if h(r'push press|jerk'): return p, 'triceps,quads'
        if h(r'press'): return p, 'triceps'
        if h(r'rear delt row'): return p, 'upper back,traps,biceps'
        if h(r'rear|revers|\bt raise|side lying'): return p, 'upper back,traps'
        if h(r'lateral to front|front lateral'): return p, 'traps'
        if h(r'lateral'): return p, 'traps'
        if h(r'(front|forward|incline|shoulder).*raise'): return p, 'pectorals'
        if h(r'alternate shoulder'): return p, 'triceps'
    if p == 'triceps':
        if h(r'push ?up|dip|press(?!down)|chest throw') and not h(r'french|tate|triceps press|stalder|handstand|side push'): return p, 'pectorals,delts'
        if h(r'extension|kickback|pushdown|skull|french|tate|rear drive'): return p, ''
    if p == 'biceps' and h(r'curl'): return p, 'forearms'
    if p == 'traps' and h(r'shrug'): return p, ''
    if p == 'serratus anterior': return p, 'delts'
    if p == 'quads':
        if h(r'leg extension'): return p, ''
        if h(r'jump|plyo|quick|balance|clean|farmer'): return p, s
        if h(r'lunge|split squat|split squats|step up'): return p, 'glutes,hamstrings'
        if h(r'squat|leg press'):
            back = h(r'^(barbell|smith (full|low|squat))') and not h(r'hack|knees')
            return p, 'glutes,adductors' + (',spine' if back and h(r'^barbell') else '')
    if p == 'glutes' and h(r'deadlift|rack pull'):
        return p, 'hamstrings' + (',quads' if h(r'sumo|trap bar|lever|cable|smith|side') else '') + (',adductors' if h(r'sumo') else '') + ',spine' + ('' if h(r'single leg') else ',traps')
    if p == 'hamstrings':
        if h(r'good morning|deadlift'): return p, 'glutes,spine'
        if h(r'leg curl|femoral|single leg curl'): return p, ''
    if p == 'calves' and h(r'calf raise|calf press|calves|rotary|toe raise|reverse calf'): return p, ''
    if p == 'abs': return p, ','.join(m for m in s.split(',') if m and m != 'spine')
    if p == 'adductors': return p, 'abs' if h(r'plank') else ''
    if p == 'abductors': return p, 'glutes'
    return p, s
n = 0
for e in EX:
    q, t = fix(e[1], e[P], e[S])
    a = sorted(x for x in e[S].split(',') if x); b = sorted(x for x in t.split(',') if x); assert q not in b, e
    if q != e[P] or a != b:
        n += 1
        if '--ecrire' not in sys.argv: print(f'{e[1]} : {e[P]} <{e[S]}>  ->  {q} <{t}>')
        e[P], e[S] = q, t
print(n, 'fiches corrigées sur', len(EX))
if '--ecrire' in sys.argv: open('exos.js', 'w', encoding='utf-8').write(src[:i] + json.dumps(EX, ensure_ascii=False, separators=(',', ':')) + src[j:])
