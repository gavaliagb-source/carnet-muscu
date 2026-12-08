const APP_DISPLAY_VERSION = 'v12.15-beta';
/* Révision croissante du client, indépendante de la version affichée. */
const APP_VERSION = '12.15.10';
const RAID_RULES_V10_1 = 'v10_1_beta';
const RAID_RULES_V10_2 = 'v10_2_beta';
const CURRENT_RAID_RULES_VERSION = RAID_RULES_V10_2;
const RAID_BETA_START_WEEK = '2026-12-07';
const RAID_EARLY_WINDOW = Object.freeze({week: '2026-12-02', end: '2026-12-07'});
const TIER_HP_CONFIG = Object.freeze([3000, 2500, 3000, 3500]);
const RAID_RULES_V10_0 = 'v10_0_beta';

/* Donjon : vitesse des combats. ×1 par défaut, ×2 quand le réglage rogueFast est coché (bouton en combat et Réglages). */
const ROGUE_SPEEDS = [1, 2];
const rogueSpeed = settings => settings && settings.rogueFast === true ? 2 : 1;
/* Une durée d'animation ou d'attente de combat, à la vitesse choisie */
const rogueMs = (ms, settings) => Math.max(0, Math.round(ms / rogueSpeed(settings)));
if (typeof module !== 'undefined') {
  module.exports = {ROGUE_SPEEDS, rogueSpeed, rogueMs, APP_DISPLAY_VERSION, APP_VERSION, CURRENT_RAID_RULES_VERSION, RAID_BETA_START_WEEK,
    RAID_EARLY_WINDOW, TIER_HP_CONFIG, RAID_RULES_V10_0, RAID_RULES_V10_1, RAID_RULES_V10_2};
}
