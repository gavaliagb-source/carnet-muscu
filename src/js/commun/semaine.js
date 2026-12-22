/* ---------- Raid de guilde : déplacé dans guild.js (12.34.0) ; la semaine calendaire reste ici (utilisée partout) ---------- */
const calendarWeekKey = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return dkey(x); }; // toujours lundi
const wkKey = calendarWeekKey;
