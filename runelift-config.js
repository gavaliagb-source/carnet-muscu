const APP_DISPLAY_VERSION = 'v10.0-beta';
/* Révision croissante du client, indépendante de la version affichée. */
const APP_VERSION = '10.0.0';
const CURRENT_RAID_RULES_VERSION = 'v10_0_beta';
const RAID_BETA_START_WEEK = '2026-12-07';
const TIER_HP_CONFIG = Object.freeze([3000, 2500, 3000, 3500]);

if (typeof module !== 'undefined') {
  module.exports = {APP_DISPLAY_VERSION, APP_VERSION, CURRENT_RAID_RULES_VERSION, RAID_BETA_START_WEEK, TIER_HP_CONFIG};
}
