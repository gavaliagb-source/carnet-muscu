"""Envoie une notification Runelift à un sujet FCM (marchand du lundi, fin de raid).
Utilisé par .github/workflows/push.yml. Le compte de service vient du secret FCM_SA_JSON (jamais dans le dépôt)."""
import json, os, sys, urllib.request
from google.oauth2 import service_account
from google.auth.transport.requests import Request

MSG = {
    'shop': {'go': 'shop',
             'fr': ("Barnabé est de retour", "Nouveau stock : potions, coffre et 2 cadres de la semaine."),
             'en': ("Barnaby is back", "New stock: potions, a chest and 2 frames of the week.")},
    'raid': {'go': 'guild',
             'fr': ("Le raid se termine demain soir", "Utilise ton énergie avant dimanche minuit pour ta part des récompenses."),
             'en': ("The raid ends tomorrow night", "Use your energy before Sunday midnight to earn your share of the rewards.")},
}

def main(kind):
    raw = os.environ.get('FCM_SA_JSON', '').strip()
    if not raw:
        print('Pas de secret FCM_SA_JSON : rien envoyé.'); return
    sa = json.loads(raw)
    cred = service_account.Credentials.from_service_account_info(sa, scopes=['https://www.googleapis.com/auth/firebase.messaging'])
    cred.refresh(Request())
    url = f"https://fcm.googleapis.com/v1/projects/{sa['project_id']}/messages:send"
    m = MSG[kind]
    for lang in ('fr', 'en'):
        title, body = m[lang]
        msg = {'message': {'topic': f'{kind}_{lang}', 'notification': {'title': title, 'body': body},
                           'data': {'go': m['go']},
                           'android': {'priority': 'NORMAL', 'notification': {'icon': 'ic_stat_rl', 'color': '#c8f55a'}}}}
        req = urllib.request.Request(url, data=json.dumps(msg).encode(), method='POST',
                                     headers={'Authorization': 'Bearer ' + cred.token, 'Content-Type': 'application/json'})
        with urllib.request.urlopen(req) as r:
            print(kind, lang, r.status)

if __name__ == '__main__':
    main(sys.argv[1])
