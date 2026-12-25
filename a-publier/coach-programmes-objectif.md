type: nouveau
fr: Programmes du coach vers un objectif daté (course, poids pour une date, force) jusqu’à un an : vraies séances semaine par semaine, page d’aperçu complète avant d’appliquer, et suivi chaque lundi.
en: Coach programs toward a dated goal (race, weight by a date, strength) up to a year ahead: real sessions week by week, a full preview page before you apply, and a check-in every Monday.
fr: Sécurité : un programme dangereux (perte trop rapide, moins de 1 200 calories, marathon préparé trop vite) ne peut pas être appliqué, et le coach explique pourquoi.
en: Safety: a dangerous program (losing weight too fast, under 1,200 calories, a marathon rushed) can’t be applied, and the coach explains why.
fr: Calendrier dans Jour : ta semaine en haut, le mois complet, ce qui est prévu, fait ou manqué, tes pesées et ton objectif.
en: Calendar in Today: your week at the top, the full month, what’s planned, done or missed, your weigh-ins and your goal.
journal: Programmes avec objectif daté : `coach-prog.js` (ProgRules, pur, tests `tests/coach-prog.test.js`), `src/js/coach/programme-objectif.js` (pgCard, pgOpen, pgApply, pgFollow, pgDay, pgWeekPlan, pgToday, pgLite, pgNut), bloc PROGRAMME dans `coachSys`, `S.coachProg` v2. Calendrier de Jour : `src/js/commun/calendrier-jour.js` (jcStrip, jcMonth, jcDay). Hooks : `weekPlan`, `plToday`, `coachWoAdj`, `coachCard`, `coachDo`, `coachMoreCards`, `onClickAct` (pg-, jc-). Test d'écran : `tests/programme-objectif-browser.js`.
