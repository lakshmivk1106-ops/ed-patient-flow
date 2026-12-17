'use strict';
const EDFlow = (() => {
  const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
  const facilities = ['North', 'Central'];
  const shifts = ['Day', 'Evening', 'Night'];
  const endDate = '2026-01-31';
  function buildVisits(seed = 28557) {
    let state = seed >>> 0;
    const random = () => ((state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296);
    const data = [];
    for (let day = 4; day <= 31; day++) {
      const date = '2026-01-' + String(day).padStart(2, '0');
      const weekend = [0, 6].includes(new Date(date + 'T12:00:00Z').getUTCDay());
      for (const facility of facilities) for (const [i, shift] of shifts.entries()) {
        const base = (facility === 'Central' ? 33 : 22) + [12, 19, -10][i] + (weekend ? 7 : 0);
        const count = Math.round(base * (0.82 + random() * 0.36));
        for (let n = 0; n < count; n++) {
          const wait = Math.round(clamp(8 + (count - 20) * 0.75 + Math.pow(random(), 2.4) * 96 + (i === 1 ? 8 : 0), 6, 240));
          const left = random() < Math.min(0.18, 0.012 + wait / 1150);
          const length = left ? 6 + Math.floor(random() * wait) : wait + 28 + Math.floor(random() * 178);
          data.push({id: 'SIM-' + String(data.length + 1).padStart(5, '0'), date, facility, shift, status: left ? 'Left before seen' : 'Completed', waitMinutes: left ? null : wait, stayMinutes: length});
        }
      }
    }
    return data;
  }
  function percentile(numbers, p) {
    if (!numbers.length) return null;
    const sorted = [...numbers].sort((a, b) => a - b);
    const h = (sorted.length - 1) * p, base = Math.floor(h);
    return sorted[base] + (sorted[Math.ceil(h)] - sorted[base]) * (h - base);
  }
  function filterVisits(data, {facility = 'all', shift = 'all', period = 28} = {}) {
    const minimum = new Date(Date.parse(endDate + 'T00:00:00Z') - (Number(period) - 1) * 86400000).toISOString().slice(0, 10);
    return data.filter(r => r.date >= minimum && r.date <= endDate && (facility === 'all' || facility === r.facility) && (shift === 'all' || shift === r.shift));
  }
  function summarize(rows) {
    const completed = rows.filter(r => r.status === 'Completed').length;
    const left = rows.filter(r => r.status === 'Left before seen').length;
    const waits = rows.map(r => r.waitMinutes).filter(Number.isFinite);
    return {arrivals: rows.length, completed, left, leftRate: rows.length ? left / rows.length : null, median: percentile(waits, .5), p90: percentile(waits, .9)};
  }
  function byDate(rows) {
    const groups = new Map();
    for (const row of rows) {
      if (!groups.has(row.date)) groups.set(row.date, []);
      groups.get(row.date).push(row);
    }
    return [...groups].sort(([a],[b]) => a.localeCompare(b)).map(([date, group]) => ({date, ...summarize(group)}));
  }
  function toCSV(rows) {
    const fields = ['id','date','facility','shift','status','waitMinutes','stayMinutes'];
    const cell = value => '"' + String(value ?? '').replace(/"/g, '""') + '"';
    return [fields, ...rows.map(row => fields.map(k => row[k]))].map(row => row.map(cell).join(',')).join('\r\n');
  }
  return {buildVisits, percentile, filterVisits, summarize, byDate, toCSV};
})();
if (typeof module !== 'undefined') module.exports = EDFlow;
