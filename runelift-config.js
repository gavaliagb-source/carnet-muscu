const APP_DISPLAY_VERSION = 'v10.5-beta';
/* Révision croissante du client, indépendante de la version affichée. */
const APP_VERSION = '10.5.46';
const RAID_RULES_V10_1 = 'v10_1_beta';
const RAID_RULES_V10_2 = 'v10_2_beta';
const CURRENT_RAID_RULES_VERSION = RAID_RULES_V10_2;
const RAID_BETA_START_WEEK = '2026-12-07';
const RAID_EARLY_WINDOW = Object.freeze({week: '2026-12-02', end: '2026-12-07'});
const TIER_HP_CONFIG = Object.freeze([3000, 2500, 3000, 3500]);
const RAID_RULES_V10_0 = 'v10_0_beta';

if (typeof module !== 'undefined') {
  module.exports = {APP_DISPLAY_VERSION, APP_VERSION, CURRENT_RAID_RULES_VERSION, RAID_BETA_START_WEEK,
    RAID_EARLY_WINDOW, TIER_HP_CONFIG, RAID_RULES_V10_0, RAID_RULES_V10_1, RAID_RULES_V10_2};
}
