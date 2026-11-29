// Hand-drawn SVG charts for Ledgerline: grouped bars (income vs spending),
// a six-month net line, and horizontal category bars. No library, no images.
// Colours follow the site palette: ink black, one ultramarine accent, grey.

const INK = "#111111";
const ACCENT = "#0b3dcc";
const GREY = "#8a8a8a";
const HAIRLINE = "#d8d8d8";
const BAD = "#b00020";

function esc(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function shortMoney(value) {
  if (Math.abs(value) >= 1000) return "$" + (value / 1000).toFixed(1).replace(/\.0$/, "") + "k";
  return "$" + Math.round(value);
}

// Grouped vertical bars: one group per month, income (accent) beside
// spending (ink). `months` is [{label, income, expenses}].
export function incomeVsSpendingChart(months, title) {
  const width = 640;
  const height = 300;
  const padL = 52;
  const padR = 10;
  const padT = 26;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const max = Math.max(...months.flatMap((m) => [m.income, m.expenses])) * 1.12;
  const groupW = plotW / months.length;
  const barW = Math.min(26, groupW / 3.2);
  const y = (v) => padT + plotH - (v / max) * plotH;

  let out = `<svg class="chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}">`;
  out += `<text x="${padL}" y="14" font-size="11" fill="${INK}"><tspan fill="${ACCENT}">■</tspan> Income&#160;&#160;<tspan fill="${INK}">■</tspan> Spending</text>`;
  for (let i = 0; i <= 4; i++) {
    const v = (max / 4) * i;
    const yy = y(v);
    out += `<line x1="${padL}" y1="${yy}" x2="${width - padR}" y2="${yy}" stroke="${i === 0 ? INK : HAIRLINE}" stroke-width="1"/>`;
    out += `<text x="${padL - 6}" y="${yy + 4}" font-size="10" text-anchor="end" fill="${INK}">${esc(shortMoney(v))}</text>`;
  }
  months.forEach((m, i) => {
    const cx = padL + groupW * i + groupW / 2;
    const incX = cx - barW - 2;
    const expX = cx + 2;
    out += `<rect x="${incX}" y="${y(m.income)}" width="${barW}" height="${padT + plotH - y(m.income)}" fill="${ACCENT}"><title>${esc(m.label)} income ${esc(shortMoney(m.income))}</title></rect>`;
    out += `<rect x="${expX}" y="${y(m.expenses)}" width="${barW}" height="${padT + plotH - y(m.expenses)}" fill="${INK}"><title>${esc(m.label)} spending ${esc(shortMoney(m.expenses))}</title></rect>`;
    out += `<text x="${cx}" y="${height - 12}" font-size="10.5" text-anchor="middle" fill="${INK}">${esc(m.label.replace(" 2026", ""))}</text>`;
  });
  out += "</svg>";
  return out;
}

// Net (income minus spending) as a line with a zero rule. `months` needs net.
export function netTrendChart(months, title) {
  const width = 640;
  const height = 240;
  const padL = 52;
  const padR = 14;
  const padT = 18;
  const padB = 32;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const values = months.map((m) => m.net);
  const max = Math.max(...values, 0) * 1.15;
  const min = Math.min(...values, 0) * 1.15;
  const range = max - min || 1;
  const x = (i) => padL + (months.length === 1 ? plotW / 2 : (i / (months.length - 1)) * plotW);
  const y = (v) => padT + ((max - v) / range) * plotH;

  let out = `<svg class="chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}">`;
  out += `<line x1="${padL}" y1="${y(0)}" x2="${width - padR}" y2="${y(0)}" stroke="${INK}" stroke-width="1.5"/>`;
  out += `<text x="${padL - 6}" y="${y(0) + 4}" font-size="10" text-anchor="end" fill="${INK}">$0</text>`;
  out += `<text x="${padL - 6}" y="${y(max) + 4}" font-size="10" text-anchor="end" fill="${INK}">${esc(shortMoney(max))}</text>`;
  const points = months.map((m, i) => x(i).toFixed(1) + "," + y(m.net).toFixed(1)).join(" ");
  out += `<polyline points="${points}" fill="none" stroke="${ACCENT}" stroke-width="2.5"/>`;
  months.forEach((m, i) => {
    out += `<circle cx="${x(i)}" cy="${y(m.net)}" r="4" fill="${m.net >= 0 ? ACCENT : BAD}"><title>${esc(m.label)} net ${esc(shortMoney(m.net))}</title></circle>`;
    out += `<text x="${x(i)}" y="${y(m.net) - 10}" font-size="10.5" font-weight="bold" text-anchor="middle" fill="${INK}">${esc(shortMoney(m.net))}</text>`;
    out += `<text x="${x(i)}" y="${height - 10}" font-size="10.5" text-anchor="middle" fill="${INK}">${esc(m.label.replace(" 2026", ""))}</text>`;
  });
  out += "</svg>";
  return out;
}

// Horizontal bars for one month's spending by category, largest first.
// `rows` is [{label, value, budget}] — a tick marks the budget where given.
export function categoryBarsChart(rows, title) {
  const sorted = [...rows].filter((r) => r.value > 0).sort((a, b) => b.value - a.value);
  const rowH = 26;
  const width = 640;
  const height = Math.max(60, sorted.length * rowH + 14);
  const labelW = 150;
  const valueW = 86;
  const plotW = width - labelW - valueW;
  const max = Math.max(...sorted.map((r) => Math.max(r.value, r.budget || 0)), 1) * 1.05;

  let out = `<svg class="chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}">`;
  sorted.forEach((r, i) => {
    const yTop = 8 + i * rowH;
    const w = (r.value / max) * plotW;
    const over = r.budget && r.value > r.budget;
    out += `<text x="${labelW - 8}" y="${yTop + 13}" font-size="11" text-anchor="end" fill="${INK}">${esc(r.label)}</text>`;
    out += `<rect x="${labelW}" y="${yTop + 2}" width="${plotW}" height="13" fill="#f4f4f2" stroke="${HAIRLINE}"/>`;
    out += `<rect x="${labelW}" y="${yTop + 2}" width="${w.toFixed(1)}" height="13" fill="${over ? BAD : INK}"><title>${esc(r.label)} ${esc(shortMoney(r.value))}</title></rect>`;
    if (r.budget) {
      const bx = labelW + (r.budget / max) * plotW;
      out += `<line x1="${bx}" y1="${yTop}" x2="${bx}" y2="${yTop + 17}" stroke="${ACCENT}" stroke-width="2.5"><title>Budget ${esc(shortMoney(r.budget))}</title></line>`;
    }
    out += `<text x="${labelW + plotW + 8}" y="${yTop + 13}" font-size="11" fill="${INK}">${esc(shortMoney(r.value))}</text>`;
  });
  out += "</svg>";
  return out;
}

// Donut of one month's spending share by category. `rows` is
// [{label, value}] largest first; the centre carries the total.
export function categoryDonutChart(rows, title, totalText) {
  const data = [...rows].filter((r) => r.value > 0).sort((a, b) => b.value - a.value);
  const total = data.reduce((s, r) => s + r.value, 0) || 1;
  const shades = ["#111111", "#0b3dcc", "#4d4d4d", "#7aa2ff", "#8a8a8a", "#3d5a99", "#b9b9b9", "#20304d", "#d8d8d8", "#5b7fc4", "#2e2e2e", "#9db9f2"];
  const cx = 150;
  const cy = 150;
  const rOuter = 128;
  const rInner = 78;
  let angle = -Math.PI / 2;
  let out = `<svg class="chart donut" viewBox="0 0 520 300" role="img" aria-label="${esc(title)}">`;
  data.forEach((r, i) => {
    const sweep = (r.value / total) * Math.PI * 2;
    const a0 = angle;
    const a1 = angle + sweep;
    angle = a1;
    const large = sweep > Math.PI ? 1 : 0;
    const p = (rad, a) => (cx + rad * Math.cos(a)).toFixed(1) + "," + (cy + rad * Math.sin(a)).toFixed(1);
    if (data.length === 1) {
      out += `<circle cx="${cx}" cy="${cy}" r="${(rOuter + rInner) / 2}" fill="none" stroke="${shades[0]}" stroke-width="${rOuter - rInner}"/>`;
      return;
    }
    out += `<path d="M ${p(rOuter, a0)} A ${rOuter} ${rOuter} 0 ${large} 1 ${p(rOuter, a1)} L ${p(rInner, a1)} A ${rInner} ${rInner} 0 ${large} 0 ${p(rInner, a0)} Z" fill="${shades[i % shades.length]}" stroke="#ffffff" stroke-width="1.5"><title>${esc(r.label)} ${esc(shortMoney(r.value))} (${((r.value / total) * 100).toFixed(1)}%)</title></path>`;
  });
  out += `<text x="${cx}" y="${cy - 6}" font-size="15" font-weight="bold" text-anchor="middle" fill="${INK}">${esc(totalText)}</text>`;
  out += `<text x="${cx}" y="${cy + 14}" font-size="10" text-anchor="middle" fill="${INK}">total spending</text>`;
  data.slice(0, 8).forEach((r, i) => {
    const yTop = 34 + i * 32;
    out += `<rect x="310" y="${yTop}" width="12" height="12" fill="${shades[i % shades.length]}"/>`;
    out += `<text x="330" y="${yTop + 11}" font-size="11.5" fill="${INK}">${esc(r.label)} — ${esc(shortMoney(r.value))} (${((r.value / total) * 100).toFixed(1)}%)</text>`;
  });
  out += "</svg>";
  return out;
}

// Daily spending bars for one month: `days` is [{day, total}] in date order.
export function dailySpendingChart(days, title) {
  const width = 640;
  const height = 220;
  const padL = 52;
  const padR = 10;
  const padT = 16;
  const padB = 30;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const max = Math.max(...days.map((d) => d.total), 1) * 1.12;
  const slotW = plotW / days.length;
  const barW = Math.max(4, slotW * 0.68);
  const y = (v) => padT + plotH - (v / max) * plotH;
  let out = `<svg class="chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}">`;
  for (let i = 0; i <= 3; i++) {
    const v = (max / 3) * i;
    const yy = y(v);
    out += `<line x1="${padL}" y1="${yy}" x2="${width - padR}" y2="${yy}" stroke="${i === 0 ? INK : HAIRLINE}" stroke-width="1"/>`;
    out += `<text x="${padL - 6}" y="${yy + 4}" font-size="10" text-anchor="end" fill="${INK}">${esc(shortMoney(v))}</text>`;
  }
  days.forEach((d, i) => {
    const x = padL + slotW * i + (slotW - barW) / 2;
    out += `<rect x="${x.toFixed(1)}" y="${y(d.total)}" width="${barW.toFixed(1)}" height="${(padT + plotH - y(d.total)).toFixed(1)}" fill="${d.total >= max / 1.12 * 0.85 ? BAD : INK}"><title>${esc(d.label)} spending ${esc(shortMoney(d.total))}</title></rect>`;
    if (i % 2 === 0 || i === days.length - 1) {
      out += `<text x="${(x + barW / 2).toFixed(1)}" y="${height - 10}" font-size="9.5" text-anchor="middle" fill="${INK}">${d.day}</text>`;
    }
  });
  out += "</svg>";
  return out;
}

// Small two-bar comparison for one category: previous month (grey) vs current.
export function miniCompareBar(previous, current) {
  const max = Math.max(previous, current, 1);
  const wPrev = Math.round((previous / max) * 100);
  const wCur = Math.round((current / max) * 100);
  return (
    `<span class="mini-compare" aria-hidden="true">` +
    `<span style="display:block;height:5px;background:${GREY};width:${wPrev}%"></span>` +
    `<span style="display:block;height:5px;background:${INK};width:${wCur}%;margin-top:2px"></span>` +
    `</span>`
  );
}
