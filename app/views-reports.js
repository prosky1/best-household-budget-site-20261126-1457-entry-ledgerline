// Reports view: the monthly report — cash flow by category, the six-month
// trend, and October vs November side by side. All charts are hand-drawn SVG
// from svg-charts.js; every figure comes from the store.

import { HOUSEHOLD, categoryLabel } from "./ledger-data.js";
import { formatMoney, formatPercent } from "./money-format.js";
import {
  budgetRows,
  categorySpend,
  dailySpend,
  monthOverMonth,
  monthTotals,
  sixMonthTrend,
} from "./store.js";
import { categoryBarsChart, categoryDonutChart, dailySpendingChart, incomeVsSpendingChart, miniCompareBar, netTrendChart } from "./svg-charts.js";

function esc(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function renderReports(root) {
  const month = HOUSEHOLD.currentMonth;
  const totals = monthTotals(month);
  const spend = categorySpend(month);
  const budgets = budgetRows(month);
  const trend = sixMonthTrend();
  const mom = monthOverMonth();

  const cashFlowRows = budgets
    .map((b) => ({ label: b.label, value: spend[b.id] || 0, budget: b.budget }))
    .sort((a, b) => b.value - a.value);
  const totalSpend = cashFlowRows.reduce((s, r) => s + r.value, 0);

  const bestMonth = [...trend].sort((a, b) => b.net - a.net)[0];
  const worstMonth = [...trend].sort((a, b) => a.net - b.net)[0];
  const avgNet = trend.reduce((s, m) => s + m.net, 0) / trend.length;

  root.innerHTML = `
    <div class="page-head">
      <h1>Reports</h1>
      <p class="lede">The ${esc(HOUSEHOLD.currentMonthLabel)} report: where the money went, how the half-year is trending, and what changed since October.</p>
      <div class="head-side"><button class="btn quiet" type="button" id="print-report">Print this report</button></div>
    </div>

    <div class="kpi-strip" role="group" aria-label="Report summary">
      <div class="kpi">
        <p class="kpi-label">November net</p>
        <p class="kpi-value ${totals.net >= 0 ? "pos" : "neg"}">${formatMoney(totals.net)}</p>
        <p class="kpi-note">Income ${formatMoney(totals.income)} − spending ${formatMoney(totals.expenses)}</p>
      </div>
      <div class="kpi">
        <p class="kpi-label">6-month average net</p>
        <p class="kpi-value">${formatMoney(avgNet)}</p>
        <p class="kpi-note">Per month, Jun–Nov 2026</p>
      </div>
      <div class="kpi">
        <p class="kpi-label">Best month</p>
        <p class="kpi-value">${formatMoney(bestMonth.net)}</p>
        <p class="kpi-note">${esc(bestMonth.label)}</p>
      </div>
      <div class="kpi">
        <p class="kpi-label">Tightest month</p>
        <p class="kpi-value">${formatMoney(worstMonth.net)}</p>
        <p class="kpi-note">${esc(worstMonth.label)} — summer trip</p>
      </div>
    </div>

    <section class="block" aria-labelledby="rep-cashflow">
      <h2 class="section-title" id="rep-cashflow">Cash flow by category — November <span class="section-note">Blue tick = budget</span></h2>
      <div class="grid-main-side">
        <div>
          ${categoryBarsChart(cashFlowRows, "Horizontal bars of November spending by category, with budget ticks")}
          <p class="chart-caption">Housing is the fixed anchor of the month. Red bars ran past their budget tick — groceries, transport, utilities, travel and subscriptions.</p>
        </div>
        <div class="table-scroll">
        <table class="ledger">
          <thead><tr><th scope="col">Category</th><th scope="col" class="num">Spent</th><th scope="col" class="num">Share</th></tr></thead>
          <tbody>
            ${cashFlowRows.map((r) => `<tr><td>${esc(r.label)}</td><td class="num">${formatMoney(r.value)}</td><td class="num">${formatPercent(totalSpend > 0 ? (r.value / totalSpend) * 100 : 0)}</td></tr>`).join("")}
            <tr class="total-row"><td>Total spending</td><td class="num">${formatMoney(totalSpend)}</td><td class="num">100.0%</td></tr>
            <tr><td>Income</td><td class="num pos">${formatMoney(totals.income)}</td><td></td></tr>
            <tr class="subtotal-row"><td>Net</td><td class="num">${formatMoney(totals.net)}</td><td></td></tr>
          </tbody>
        </table>
        </div>
      </div>
    </section>

    <div class="grid-2">
      <section class="block" aria-labelledby="rep-donut">
        <h2 class="section-title" id="rep-donut">Spending share — November</h2>
        ${categoryDonutChart(cashFlowRows, "Donut chart of November spending share by category", formatMoney(totalSpend))}
        <p class="chart-caption">The same figures as the table above, as shares. Housing alone is ${formatPercent(totalSpend > 0 ? ((spend.housing || 0) / totalSpend) * 100 : 0)} of the month.</p>
      </section>
      <section class="block" aria-labelledby="rep-daily">
        <h2 class="section-title" id="rep-daily">Spending by day — November</h2>
        ${dailySpendingChart(dailySpend(month), "Bar chart of spending on each day of November 2026")}
        <p class="chart-caption">The 1st is the mortgage; the 10th carries the $500 emergency-fund transfer; the 24th is the Thanksgiving shop. Weekends run heavier than weekdays.</p>
      </section>
    </div>

    <div class="grid-2">
      <section class="block" aria-labelledby="rep-trend">
        <h2 class="section-title" id="rep-trend">Six-month trend — net kept</h2>
        ${netTrendChart(trend, "Line chart of monthly net savings, June to November 2026")}
        <p class="chart-caption">Every month of the half-year finished in surplus. August dipped with the summer trip; September recovered as school-term routines returned.</p>
      </section>
      <section class="block" aria-labelledby="rep-bars">
        <h2 class="section-title" id="rep-bars">Income vs spending</h2>
        ${incomeVsSpendingChart(trend, "Grouped bars of income and spending by month")}
        <p class="chart-caption">Income is steady (two salaries); the freelance invoice in August and November lifts those months. Spending moves more than income — that is where the budget does its work.</p>
      </section>
    </div>

    <section class="block" aria-labelledby="rep-mom">
      <h2 class="section-title" id="rep-mom">Month over month — October vs November <span class="section-note">Grey bar = October, black = November</span></h2>
      <div class="table-scroll">
      <table class="ledger">
        <thead>
          <tr>
            <th scope="col">Category</th>
            <th scope="col" class="num">October</th>
            <th scope="col" class="num">November</th>
            <th scope="col" class="num">Change</th>
            <th scope="col" class="num">Change %</th>
            <th scope="col">Compare</th>
          </tr>
        </thead>
        <tbody>
          ${mom.map((r) => `
          <tr>
            <td>${esc(categoryLabel(r.id))}</td>
            <td class="num">${formatMoney(r.october)}</td>
            <td class="num">${formatMoney(r.november)}</td>
            <td class="num ${r.change > 0 ? "neg" : "pos"}">${formatMoney(r.change)}</td>
            <td class="num ${r.change > 0 ? "neg" : "pos"}">${r.change >= 0 ? "+" : ""}${formatPercent(r.changePct)}</td>
            <td style="min-width:110px">${miniCompareBar(r.october, r.november)}</td>
          </tr>`).join("")}
          <tr class="total-row">
            <td>All spending</td>
            <td class="num">${formatMoney(mom.reduce((s, r) => s + r.october, 0))}</td>
            <td class="num">${formatMoney(mom.reduce((s, r) => s + r.november, 0))}</td>
            <td class="num">${formatMoney(mom.reduce((s, r) => s + r.change, 0))}</td>
            <td></td><td></td>
          </tr>
        </tbody>
      </table>
      </div>
      <p class="small muted">Travel is up because the Portland weekend was booked in November; groceries carries the Thanksgiving shop. Savings transfers held at $900 in both months — the habit the household most wants to protect.</p>
    </section>`;

  root.querySelector("#print-report").addEventListener("click", () => window.print());
}
