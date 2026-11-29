// Sample data and small SVG chart helpers shared by the mockups.
// Figures follow the sample data plan in docs/spec.md, with "today" = 29 Nov 2026.

const TODAY = '2026-11-29';

const MONTHS = ['Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'];
const REVENUE_WON = [38000, 52000, 41000, 67000, 58000, 84000, 72000, 96000, 88000, 112000, 104000, 128000];
const DEALS_WON = [1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 1, 2];
const DEALS_LOST = [0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 1];

const STAGES = [
  { key: 'New',         p: 10,  fill: 'var(--sea-green)', text: 'var(--sea-green-text)', soft: 'var(--sea-green-soft)', hex: '#06D6A0', open: true },
  { key: 'Qualified',   p: 25,  fill: 'var(--marigold)',  text: 'var(--marigold-text)',  soft: 'var(--marigold-soft)',  hex: '#FFC145', open: true },
  { key: 'Proposal',    p: 50,  fill: 'var(--coral)',     text: 'var(--coral-text)',     soft: 'var(--coral-soft)',     hex: '#F78C6B', open: true },
  { key: 'Negotiation', p: 75,  fill: 'var(--cerulean)',  text: 'var(--cerulean-text)',  soft: 'var(--cerulean-soft)',  hex: '#118AB2', open: true },
  { key: 'Won',         p: 100, fill: 'var(--ink)',       text: 'var(--ink)',            soft: '#E1E9EB',               hex: '#073B4C', open: false },
  { key: 'Lost',        p: 0,   fill: 'var(--neutral)',   text: 'rgba(7,59,76,.65)',     soft: '#EDF1F2',               hex: '#8FA3AA', open: false },
];
const STAGE = Object.fromEntries(STAGES.map(s => [s.key, s]));

const d = (org, title, value, stage, close, contact) => ({ org, title, value, stage, close, contact });
const DEALS = [
  d('Larkspur Retail', 'Store ops suite', 64000, 'New', '2027-03-20', 'Marcus Lee'),
  d('Redwick Haulage', 'Driver app', 35000, 'New', '2027-04-08', 'Owen Pryce'),
  d('Juniper Credit Union', 'Member CRM', 35000, 'New', '2027-03-31', 'Hana Okafor'),
  d('Solano Tools', 'Inventory sync', 22000, 'New', '2027-02-26', 'Luis Ortega'),
  d('Kestrel Logistics', 'Route planning pilot', 18000, 'New', '2027-02-12', 'Priya Raman'),
  d('Pinecrest Academy', 'Staff scheduling', 12000, 'New', '2027-03-03', null),

  d('Ostrander Manufacturing', 'MES integration', 78000, 'Qualified', '2027-01-30', 'Greta Holm'),
  d('Tidewell Health', 'Patient intake', 41000, 'Qualified', '2027-01-15', 'Dana Whitfield'),
  d('Bluefin Capital', 'Compliance reporting', 40000, 'Qualified', '2027-01-22', 'Arjun Mehta'),
  d('Copperfield Foods', 'Supplier portal', 29000, 'Qualified', '2026-11-20', 'Ruth Calloway'),
  d('Ashgrove Partners', 'Matter tracking', 26000, 'Qualified', '2027-02-05', 'Tom Ashby'),

  d('Halcyon Freight', 'Fleet tracking rollout', 96000, 'Proposal', '2026-12-18', 'Sofia Brandt'),
  d('Larkspur Retail', 'Loyalty analytics', 63000, 'Proposal', '2026-12-22', 'Marcus Lee'),
  d('Meridian Legal', 'Document workflow', 54000, 'Proposal', '2026-12-11', 'Claire Dunmore'),
  d('Ironbridge Construction', 'Site reporting', 47000, 'Proposal', '2026-11-14', 'Ben Okoro'),
  d('Brightwater Clinics', 'Scheduling upgrade', 38000, 'Proposal', '2027-01-09', 'Nadia Farouk'),

  d('Bluefin Capital', 'Risk dashboard', 120000, 'Negotiation', '2026-12-15', 'Arjun Mehta'),
  d('Tidewell Health', 'Telehealth add-on', 58000, 'Negotiation', '2026-11-25', 'Dana Whitfield'),
  d('Ostrander Manufacturing', 'Quality module', 44000, 'Negotiation', '2026-12-05', 'Greta Holm'),
  d('Juniper Credit Union', 'Loan origination', 40000, 'Negotiation', '2026-11-27', 'Hana Okafor'),

  d('Kestrel Logistics', 'Dispatch console', 72000, 'Won', '2026-11-24', 'Priya Raman'),
  d('Meridian Legal', 'Billing sync', 56000, 'Won', '2026-11-10', 'Claire Dunmore'),
  d('Halcyon Freight', 'Yard management', 104000, 'Won', '2026-10-28', 'Sofia Brandt'),
  d('Brightwater Clinics', 'Records migration', 80000, 'Won', '2026-09-19', 'Nadia Farouk'),
  d('Solano Tools', 'Field service', 32000, 'Won', '2026-09-03', 'Luis Ortega'),
  d('Tidewell Health', 'Referral tracking', 88000, 'Won', '2026-08-21', 'Dana Whitfield'),
  d('Larkspur Retail', 'Workforce planning', 96000, 'Won', '2026-07-30', 'Marcus Lee'),
  d('Juniper Credit Union', 'Service desk', 72000, 'Won', '2026-06-17', 'Hana Okafor'),
  d('Bluefin Capital', 'Client onboarding', 84000, 'Won', '2026-05-29', 'Arjun Mehta'),
  d('Solano Tools', 'Dealer portal', 58000, 'Won', '2026-04-14', 'Luis Ortega'),
  d('Ironbridge Construction', 'Bid management', 67000, 'Won', '2026-03-25', 'Ben Okoro'),
  d('Pinecrest Academy', 'Enrolment portal', 41000, 'Won', '2026-02-19', 'Elena Voss'),
  d('Copperfield Foods', 'Warehouse scanning', 52000, 'Won', '2026-01-28', 'Ruth Calloway'),
  d('Ashgrove Partners', 'Time capture', 38000, 'Won', '2025-12-16', 'Tom Ashby'),

  d('Redwick Haulage', 'Telematics', 85000, 'Lost', '2026-11-06', 'Owen Pryce'),
  d('Copperfield Foods', 'ERP connector', 24000, 'Lost', '2026-10-02', 'Ruth Calloway'),
  d('Pinecrest Academy', 'Library system', 9000, 'Lost', '2026-08-12', 'Elena Voss'),
  d('Ostrander Manufacturing', 'Maintenance app', 46000, 'Lost', '2026-06-09', 'Greta Holm'),
  d('Meridian Legal', 'E-discovery', 31000, 'Lost', '2026-03-18', 'Claire Dunmore'),
  d('Kestrel Logistics', 'Customs filing', 15000, 'Lost', '2026-01-07', 'Priya Raman'),
];
DEALS.forEach(x => {
  x.p = STAGE[x.stage].p;
  x.expected = Math.round(x.value * x.p / 100);
  x.late = STAGE[x.stage].open && x.close < TODAY;
});

// Value that reached each stage (spec concern 5).
const FUNNEL = [
  { key: 'New', value: 2110000 },
  { key: 'Qualified', value: 1894000 },
  { key: 'Proposal', value: 1620000 },
  { key: 'Negotiation', value: 1252000 },
  { key: 'Won', value: 940000 },
];

const FOLLOW_UPS = {
  overdue: [
    { type: 'call', text: 'Call Dana about revised pricing', on: 'Tidewell Health – Telehealth add-on', due: '2026-11-24' },
    { type: 'email', text: 'Send security questionnaire answers', on: 'Meridian Legal – Document workflow', due: '2026-11-25' },
    { type: 'email', text: 'Chase the signed order form', on: 'Juniper Credit Union – Loan origination', due: '2026-11-26' },
    { type: 'call', text: 'Check in after the trial', on: 'Priya Raman, Kestrel Logistics', due: '2026-11-27' },
  ],
  today: [
    { type: 'note', text: 'Finish the proposal deck', on: 'Halcyon Freight – Fleet tracking rollout', due: '2026-11-29' },
    { type: 'email', text: 'Send Marcus the retail case study', on: 'Marcus Lee, Larkspur Retail', due: '2026-11-29' },
  ],
  week: [
    { type: 'call', text: 'Discovery call with plant manager', on: 'Ostrander Manufacturing – MES integration', due: '2026-11-30' },
    { type: 'email', text: 'Confirm demo time', on: 'Arjun Mehta, Bluefin Capital', due: '2026-12-01' },
    { type: 'call', text: 'Walk through the contract redlines', on: 'Bluefin Capital – Risk dashboard', due: '2026-12-02' },
    { type: 'note', text: 'Prepare pricing options', on: 'Brightwater Clinics – Scheduling upgrade', due: '2026-12-03' },
    { type: 'email', text: 'Send onboarding plan', on: 'Kestrel Logistics – Dispatch console', due: '2026-12-04' },
  ],
  later: 3,
};

const ACTIVITY = [
  { type: 'call', text: 'Call with Dana: wants a two-year term at the same rate', on: 'Tidewell Health – Telehealth add-on', when: 'Today 10:42' },
  { type: 'stage', text: 'Moved from Qualified to Proposal', on: 'Brightwater Clinics – Scheduling upgrade', when: 'Today 09:15' },
  { type: 'email', text: 'Sent proposal and pricing sheet', on: 'Larkspur Retail – Loyalty analytics', when: 'Yesterday 16:30' },
  { type: 'note', text: 'Plant visit booked for 7 December', on: 'Greta Holm, Ostrander Manufacturing', when: 'Yesterday 11:05' },
  { type: 'stage', text: 'Moved from Proposal to Negotiation', on: 'Ostrander Manufacturing – Quality module', when: '27 Nov 15:20' },
  { type: 'stage', text: 'Moved from Negotiation to Won', on: 'Kestrel Logistics – Dispatch console', when: '24 Nov 14:02' },
  { type: 'email', text: 'Answered questions on data residency', on: 'Meridian Legal – Document workflow', when: '24 Nov 09:48' },
  { type: 'call', text: 'Intro call, interested in route planning', on: 'Priya Raman, Kestrel Logistics', when: '23 Nov 13:30' },
  { type: 'note', text: 'Budget approved for Q1', on: 'Juniper Credit Union – Member CRM', when: '20 Nov 10:10' },
  { type: 'stage', text: 'Moved from New to Qualified', on: 'Ashgrove Partners – Matter tracking', when: '19 Nov 17:45' },
];

// ---------- formatting ----------
const money = v => '$' + Math.round(v).toLocaleString('en-US');
const short = v => v >= 1e6 ? '$' + (v / 1e6).toFixed(v % 1e6 ? 1 : 0).replace('.0', '') + 'M'
  : v >= 1000 ? '$' + Math.round(v / 1000) + 'k' : '$' + v;
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dayMon = iso => { const [, m, dd] = iso.split('-'); return +dd + ' ' + MON[+m - 1]; };
const dayMonYear = iso => { const [y, m, dd] = iso.split('-'); return +dd + ' ' + MON[+m - 1] + (y === '2026' ? '' : ' ' + y); };
const sum = (arr, f = x => x) => arr.reduce((a, x) => a + f(x), 0);
const dealsIn = stage => DEALS.filter(x => x.stage === stage);
const OPEN = DEALS.filter(x => STAGE[x.stage].open);

// ---------- icons (Lucide paths) ----------
const ICON = {
  dashboard: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
  building: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  deal: '<path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
  kanban: '<path d="M6 5v11M12 5v6M18 5v14"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  call: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
  email: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 5L2 7"/>',
  note: '<path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/>',
  stage: '<path d="M5 12h14M12 5l7 7-7 7"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  up: '<path d="m18 15-6-6-6 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  more: '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  filter: '<path d="M22 3H2l8 9.46V19l4 2v-8.54L22 3z"/>',
};
const icon = (name, size = 16, extra = '') =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${extra}>${ICON[name]}</svg>`;

// ---------- charts ----------
function niceMax(v, ticks = 4) {
  const raw = v / ticks, mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].find(s => s * mag >= raw) * mag;
  return step * ticks;
}

function smoothPath(pts) {
  let p = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    p += `C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return p;
}

let _gid = 0;
function lineChart({ series, labels, w = 720, h = 260, pad = { t: 16, r: 20, b: 30, l: 52 },
  grid = 'rgba(7,59,76,.08)', fmt = short, area = true, ticks = 4, max, lastLabel = true, textColor }) {
  const iw = w - pad.l - pad.r, ih = h - pad.t - pad.b;
  const mx = max || niceMax(Math.max(...series.flatMap(s => s.values)), ticks);
  const x = i => pad.l + i * iw / (labels.length - 1);
  const y = v => pad.t + ih - v / mx * ih;
  const tc = textColor ? `style="fill:${textColor}"` : '';
  let s = `<svg class="chart" viewBox="0 0 ${w} ${h}" width="100%" preserveAspectRatio="none" style="display:block;overflow:visible">`;
  for (let k = 0; k <= ticks; k++) {
    const v = mx * k / ticks, yy = y(v);
    s += `<line x1="${pad.l}" x2="${w - pad.r}" y1="${yy}" y2="${yy}" stroke="${grid}"/>`;
    s += `<text x="${pad.l - 10}" y="${yy + 4}" text-anchor="end" ${tc}>${fmt(v)}</text>`;
  }
  labels.forEach((l, i) => { s += `<text x="${x(i)}" y="${h - 8}" text-anchor="middle" ${tc}>${l}</text>`; });
  series.forEach(se => {
    const pts = se.values.map((v, i) => [x(i), y(v)]);
    const path = smoothPath(pts);
    if (area && se.area !== false) {
      const id = 'g' + (++_gid);
      s += `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${se.color}" stop-opacity="${se.areaOpacity ?? .22}"/><stop offset="1" stop-color="${se.color}" stop-opacity="0"/></linearGradient></defs>`;
      s += `<path d="${path} L${x(labels.length - 1)},${pad.t + ih} L${pad.l},${pad.t + ih} Z" fill="url(#${id})"/>`;
    }
    s += `<path d="${path}" fill="none" stroke="${se.color}" stroke-width="${se.width || 2.5}" ${se.dash ? `stroke-dasharray="${se.dash}"` : ''} stroke-linecap="round"/>`;
    if (se.dots) pts.forEach(p => { s += `<circle cx="${p[0]}" cy="${p[1]}" r="3" fill="${se.dotFill || '#fff'}" stroke="${se.color}" stroke-width="2"/>`; });
    if (lastLabel && se.lastLabel !== false) {
      const p = pts[pts.length - 1];
      s += `<circle cx="${p[0]}" cy="${p[1]}" r="5" fill="${se.color}" stroke="${se.ring || '#fff'}" stroke-width="2.5"/>`;
    }
  });
  return s + '</svg>';
}

function barChart({ series, labels, w = 560, h = 240, pad = { t: 16, r: 12, b: 30, l: 32 }, stacked = false,
  grid = 'rgba(7,59,76,.08)', fmt = v => v, ticks = 3, max, barW = 0.62, radius = 4 }) {
  const iw = w - pad.l - pad.r, ih = h - pad.t - pad.b;
  const totals = labels.map((_, i) => stacked ? sum(series, s => s.values[i]) : Math.max(...series.map(s => s.values[i])));
  const mx = max || Math.max(ticks, niceMax(Math.max(...totals), ticks));
  const band = iw / labels.length;
  const y = v => pad.t + ih - v / mx * ih;
  let s = `<svg class="chart" viewBox="0 0 ${w} ${h}" width="100%" style="display:block">`;
  for (let k = 0; k <= ticks; k++) {
    const v = mx * k / ticks, yy = y(v);
    s += `<line x1="${pad.l}" x2="${w - pad.r}" y1="${yy}" y2="${yy}" stroke="${grid}"/>`;
    s += `<text x="${pad.l - 8}" y="${yy + 4}" text-anchor="end">${fmt(v)}</text>`;
  }
  labels.forEach((l, i) => {
    const cx = pad.l + band * i + band / 2;
    s += `<text x="${cx}" y="${h - 8}" text-anchor="middle">${l}</text>`;
    const bw = band * barW;
    if (stacked) {
      let acc = 0;
      series.forEach((se, j) => {
        const v = se.values[i]; if (!v) return;
        const y1 = y(acc + v), y0 = y(acc);
        const top = series.slice(j + 1).every(t => !t.values[i]);
        s += `<rect x="${cx - bw / 2}" y="${y1}" width="${bw}" height="${y0 - y1 - (top ? 0 : 1.5)}" rx="${top ? radius : 1}" fill="${se.color}"/>`;
        acc += v;
      });
    } else {
      const each = bw / series.length;
      series.forEach((se, j) => {
        const v = se.values[i], x0 = cx - bw / 2 + j * each + 1;
        if (!v) { s += `<rect x="${x0}" y="${y(0) - 2}" width="${each - 2}" height="2" rx="1" fill="${grid}"/>`; return; }
        s += `<rect x="${x0}" y="${y(v)}" width="${each - 2}" height="${y(0) - y(v)}" rx="${radius}" fill="${se.color}"/>`;
      });
    }
  });
  return s + '</svg>';
}

const typeIcon = t => ({ call: 'call', email: 'email', note: 'note', stage: 'stage' }[t]);
