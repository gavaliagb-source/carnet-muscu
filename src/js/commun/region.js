/* ===================== Région approximative (2026-12-23) =====================
   Devinée par le fuseau horaire du téléphone (pas d'adresse IP, rien n'est envoyé). Sert à deux choses :
   - Europe (EEE), Royaume-Uni, Suisse : l'IA partagée de Google sur palier sans frais y est interdite (conditions de l'API Gemini) ;
   - numéros d'aide du coach : 9-8-8 en Amérique du Nord, sinon numéro d'urgence local et findahelpline.com.
   En cas de doute on prend la règle la plus prudente (un voyageur en Europe y est traité comme en Europe). */
const RG_NOT_EEA = /^Europe\/(Moscow|Minsk|Kyiv|Kiev|Istanbul|Belgrade|Sarajevo|Skopje|Podgorica|Tirane|Chisinau|Simferopol|Volgograd|Samara|Ulyanovsk|Astrakhan|Saratov|Kirov|Kaliningrad)$/;
const RG_EEA_X = /^(Atlantic\/(Canary|Madeira|Azores|Reykjavik|Faroe)|Africa\/Ceuta|Arctic\/Longyearbyen|America\/(Guadeloupe|Martinique|Cayenne|St_Barthelemy|Marigot)|Indian\/(Reunion|Mayotte))$/;
const RG_NA = /^(America\/(Toronto|Montreal|Nipigon|Thunder_Bay|Vancouver|Edmonton|Winnipeg|Regina|Swift_Current|Halifax|Glace_Bay|Moncton|Goose_Bay|St_Johns|Whitehorse|Dawson|Yellowknife|Iqaluit|Rankin_Inlet|Resolute|Cambridge_Bay|Inuvik|Creston|Fort_Nelson|Dawson_Creek|Atikokan|Blanc-Sablon|Rainy_River|Pangnirtung|New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Juneau|Sitka|Nome|Yakutat|Metlakatla|Adak|Boise|Detroit|Menominee|Indiana\/.+|Kentucky\/.+|North_Dakota\/.+)|Pacific\/Honolulu|US\/.+|Canada\/.+)$/;
const rgTz = () => { try { return (window.rgTzTest || Intl.DateTimeFormat().resolvedOptions().timeZone || ''); } catch (e) { return ''; } };
const rgEU = () => { const z = rgTz(); return (/^Europe\//.test(z) && !RG_NOT_EEA.test(z)) || RG_EEA_X.test(z); };
const rgNA = () => RG_NA.test(rgTz());
const rgCA = () => /^(America\/(Toronto|Montreal|Nipigon|Thunder_Bay|Vancouver|Edmonton|Winnipeg|Regina|Swift_Current|Halifax|Glace_Bay|Moncton|Goose_Bay|St_Johns|Whitehorse|Dawson|Yellowknife|Iqaluit|Rankin_Inlet|Resolute|Cambridge_Bay|Inuvik|Creston|Fort_Nelson|Dawson_Creek|Atikokan|Blanc-Sablon|Rainy_River|Pangnirtung)|Canada\/.+)$/.test(rgTz());
