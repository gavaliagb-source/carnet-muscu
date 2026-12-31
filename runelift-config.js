const APP_DISPLAY_VERSION = 'v12.396-beta';
/* Révision croissante du client, indépendante de la version affichée. */
const APP_VERSION = '12.396.0';
/* Raid : une seule version de règles depuis Runelift 2.0 (phase 1). La valeur reste celle des raids déjà enregistrés. */
const CURRENT_RAID_RULES_VERSION = 'v10_2_beta';
const TIER_HP_CONFIG = Object.freeze([3000, 2500, 3000, 3500]);

/* Donjon : vitesse des combats. ×1 par défaut, ×2 quand le réglage rogueFast est coché (bouton en combat et Réglages). */
const ROGUE_SPEEDS = [1, 2];
const rogueSpeed = settings => settings && settings.rogueFast === true ? 2 : 1;
/* Une durée d'animation ou d'attente de combat, à la vitesse choisie */
const rogueMs = (ms, settings) => Math.max(0, Math.round(ms / rogueSpeed(settings)));
/* Serveur de notifications entre amis (serveur/notifications/, publié par GitHub Actions). Vide = pas de notification appli fermée sur le web. */
const PUSH_URL = 'https://runelift-notifs.runelift-e636cf.workers.dev';
if (typeof module !== 'undefined') {
  module.exports = {ROGUE_SPEEDS, rogueSpeed, rogueMs, APP_DISPLAY_VERSION, APP_VERSION, CURRENT_RAID_RULES_VERSION, TIER_HP_CONFIG};
}
