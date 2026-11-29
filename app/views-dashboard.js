// Dashboard view: the month at a glance — balance sheet in a compact table,
// income vs spending bars, budget health, next bills and savings progress.

import { HOUSEHOLD } from "./ledger-data.js";
import { formatDate, formatMoney, formatPercent } from "./money-format.js";
import {
  billsDueSoon,
  budgetRows,
  categorySpend,
  currentBalance,
  getState,
  goalsSummary,
  monthPace,
  monthTotals,
  overBudgetAlerts,
  sixMonthTrend,
} from "./store.js";
import { categoryDonutChart, incomeVsSpendingChart } from "./svg-charts.js";

function esc(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function renderDashboard(root) {
  const month = HOUSEHOLD.currentMonth;
  const totals = monthTotals(month);
  const balance = currentBalance();
  const spend = categorySpend(month);
  const budgets = budgetRows(month);
  const trend = sixMonthTrend();
  const due = billsDueSoon();
  const goals = getState().goals;
  const goalSum = goalsSummary();
  const overCount = budgets.filter((b) => b.over).length;
  const alerts = overBudgetAlerts(month);
  const pace = monthPace(month, 26);
  const dueTotal = due.reduce((s, b) => s + b.amount, 0);
  const savingsRate = totals.income > 0 ? (totals.net / totals.income) * 100 : 0;
  const donutRows = Object.entries(spend)
    .filter(([id, v]) => id !== "income" && v > 0)
    .map(([id, v]) => ({ label: id === "savings" ? "Savings transfer" : id[0].toUpperCase() + id.slice(1), value: v }));

  const topSpend = Object.entries(spend)
    .filter(([id, v]) => id !== "income" && v > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);

  const balanceSheetRows = [
    ["Income received", totals.income, ""],
    ["Housing", -(spend.housing || 0), ""],
    ["Groceries & dining", -((spend.groceries || 0) + (spend.dining || 0)), ""],
    ["Transport", -(spend.transport || 0), ""],
    ["Utilities & insurance", -((spend.utilities || 0) + (spend.insurance || 0)), ""],
    ["Health, kids & subscriptions", -((spend.health || 0) + (spend.kids || 0) + (spend.subscriptions || 0)), ""],
    ["Shopping & travel", -((spend.shopping || 0) + (spend.travel || 0)), ""],
    ["Transferred to savings", -(spend.savings || 0), ""],
  ];

  root.innerHTML = `
    <div class="page-head">
      <h1>Dashboard</h1>
      <p class="lede">${esc(HOUSEHOLD.members)} — the books for ${esc(HOUSEHOLD.currentMonthLabel)}, to 26 November.</p>
      <div class="head-side"><a class="btn" href="#/transactions" style="display:inline-block;text-decoration:none">Add a transaction</a></div>
    </div>

    ${alerts.length || due.length ? `
    <div class="alert-banner" role="alert">
      <p class="alert-title">Needs attention before month-end</p>
      <ul>
        ${alerts.map((b) => `<li><a href="#/budgets">${esc(b.label)}</a> is at ${formatPercent(b.usedPct, 0)} of its ${formatMoney(b.budget)} budget${b.over ? ` — over by ${formatMoney(-b.variance)}` : ""}.</li>`).join("")}
        ${due.length ? `<li>${formatMoney(dueTotal)} of bills still due: ${due.map((b) => esc(b.name) + " (" + formatDate(HOUSEHOLD.currentMonth + "-" + String(b.dueDay).padStart(2, "0")) + ")").join("; ")}. See <a href="#/bills">Bills</a>.</li>` : ""}
        <li>At the current pace (${formatMoney(pace.perDay)} a day through the 26th), November spending projects to ${formatMoney(pace.projectedSpend)} and a month net of ${formatMoney(pace.projectedNet)}.</li>
      </ul>
    </div>` : ""}

    <div class="kpi-strip" role="group" aria-label="Key figures for ${esc(HOUSEHOLD.currentMonthLabel)}">
      <div class="kpi">
        <p class="kpi-label">Income</p>
        <p class="kpi-value">${formatMoney(totals.income)}</p>
        <p class="kpi-note">2 salaries + freelance</p>
      </div>
      <div class="kpi">
        <p class="kpi-label">Spending</p>
        <p class="kpi-value">${formatMoney(totals.expenses)}</p>
        <p class="kpi-note">${totals.count} entries in the ledger</p>
      </div>
      <div class="kpi">
        <p class="kpi-label">Net for the month</p>
        <p class="kpi-value ${totals.net >= 0 ? "pos" : "neg"}">${formatMoney(totals.net)}</p>
        <p class="kpi-note">${formatPercent(savingsRate)} of income kept</p>
      </div>
      <div class="kpi">
        <p class="kpi-label">Account balance</p>
        <p class="kpi-value">${formatMoney(balance)}</p>
        <p class="kpi-note">Opened the month at ${formatMoney(HOUSEHOLD.openingBalance)}</p>
      </div>
    </div>

    <div class="grid-main-side">
      <section class="block" aria-labelledby="dash-chart">
        <h2 class="section-title" id="dash-chart">Income vs spending <span class="section-note">Last 6 months</span></h2>
        ${incomeVsSpendingChart(trend, "Bar chart of monthly income against spending, June to November 2026")}
        <p class="chart-caption">August spending rose with the summer trip; November is on track to finish near October. Full detail on the <a href="#/reports">Reports</a> page.</p>
      </section>

      <section class="block" aria-labelledby="dash-balance">
        <h2 class="section-title" id="dash-balance">Month balance sheet</h2>
        <div class="table-scroll">
        <table class="ledger">
          <thead><tr><th scope="col">Line</th><th scope="col" class="num">Amount</th></tr></thead>
          <tbody>
            ${balanceSheetRows.map(([label, v]) => `<tr><td>${esc(label)}</td><td class="num ${v < 0 ? "neg" : ""}">${formatMoney(v)}</td></tr>`).join("")}
            <tr class="total-row"><td>Net for November</td><td class="num">${formatMoney(totals.net)}</td></tr>
            <tr><td class="muted">Balance carried forward</td><td class="num">${formatMoney(balance)}</td></tr>
          </tbody>
        </table>
        </div>
      </section>
    </div>

    <section class="block" aria-labelledby="dash-donut">
      <h2 class="section-title" id="dash-donut">Where November's money went <span class="section-note">Share of ${formatMoney(totals.expenses)} spending</span></h2>
      ${categoryDonutChart(donutRows, "Donut chart of November spending share by category", formatMoney(totals.expenses))}
      <p class="chart-caption">Housing and groceries together take over two-fifths of the month. Category detail, budgets and the October comparison are on the <a href="#/reports">Reports</a> page.</p>
    </section>

    <div class="grid-2">
      <section class="block" aria-labelledby="dash-budgets">
        <h2 class="section-title" id="dash-budgets">Budget health <span class="section-note">${overCount} over budget</span></h2>
        <div class="table-scroll">
        <table class="ledger">
          <thead><tr><th scope="col">Category</th><th scope="col">Used</th><th scope="col" class="num">Left</th></tr></thead>
          <tbody>
            ${budgets.map((b) => `
              <tr>
                <td><a href="#/budgets">${esc(b.label)}</a></td>
                <td><span class="meter ${b.over ? "over" : ""}" role="img" aria-label="${esc(b.label)} ${formatPercent(b.usedPct, 0)} of budget used"><span style="width:${Math.min(100, b.usedPct).toFixed(1)}%"></span></span></td>
                <td class="num ${b.variance < 0 ? "neg" : ""}">${formatMoney(b.variance)}</td>
              </tr>`).join("")}
          </tbody>
        </table>
        </div>
        <p class="small muted">Groceries ran over with the Thanksgiving shop. Edit any budget on the <a href="#/budgets">Budgets</a> page.</p>
      </section>

      <div>
        <section class="block" aria-labelledby="dash-bills">
          <h2 class="section-title" id="dash-bills">Still to pay in November</h2>
          ${due.length ? `
          <div class="table-scroll">
          <table class="ledger">
            <thead><tr><th scope="col">Bill</th><th scope="col">Due</th><th scope="col" class="num">Amount</th></tr></thead>
            <tbody>
              ${due.map((b) => `<tr><td>${esc(b.name)}</td><td>${formatDate(HOUSEHOLD.currentMonth + "-" + String(b.dueDay).padStart(2, "0"))}</td><td class="num">${formatMoney(b.amount)}</td></tr>`).join("")}
              <tr class="subtotal-row"><td>Total still due</td><td></td><td class="num">${formatMoney(due.reduce((s, b) => s + b.amount, 0))}</td></tr>
            </tbody>
          </table>
          </div>` : `<p>Every November bill is paid. See the full list on the <a href="#/bills">Bills</a> page.</p>`}
        </section>

        <section class="block" aria-labelledby="dash-goals">
          <h2 class="section-title" id="dash-goals">Savings goals <span class="section-note">${formatPercent(goalSum.pct, 0)} of ${formatMoney(goalSum.target)}</span></h2>
          ${goals.map((g) => {
            const pct = Math.min(100, (g.saved / g.target) * 100);
            return `
            <p style="margin:0.55rem 0 0.2rem"><a href="#/goals">${esc(g.name)}</a> <span class="muted">— ${formatMoney(g.saved)} of ${formatMoney(g.target)} by ${formatDate(g.targetDate)}</span></p>
            <span class="meter accent" role="img" aria-label="${esc(g.name)} ${formatPercent(pct, 0)} funded"><span style="width:${pct.toFixed(1)}%"></span></span>`;
          }).join("")}
          <p class="small muted" style="margin-top:0.6rem">Largest spending this month: ${topSpend.map(([id, v]) => esc(id === "savings" ? "Savings transfer" : id) + " " + formatMoney(v)).join(" · ")}.</p>
        </section>
      </div>
    </div>`;
}
