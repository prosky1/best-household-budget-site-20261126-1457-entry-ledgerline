// Budgets view: budget vs actual for every spending category, with the
// variance in dollars and percent. Budget cells are editable — type a new
// figure, press Enter or tab away, and the whole site recalculates.

import { HOUSEHOLD } from "./ledger-data.js";
import { formatMoney, formatPercent } from "./money-format.js";
import { budgetRows, setBudget } from "./store.js";

function esc(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

let notice = "";

export function renderBudgets(root) {
  const rows = budgetRows(HOUSEHOLD.currentMonth);
  const totalBudget = rows.reduce((s, r) => s + r.budget, 0);
  const totalActual = rows.reduce((s, r) => s + r.actual, 0);
  const totalVariance = totalBudget - totalActual;

  root.innerHTML = `
    <div class="page-head">
      <h1>Budgets</h1>
      <p class="lede">What the household planned to spend in ${esc(HOUSEHOLD.currentMonthLabel)}, against what it actually spent.</p>
      <div class="head-side muted">Planned ${formatMoney(totalBudget)} · spent ${formatMoney(totalActual)}</div>
    </div>

    ${notice ? `<div class="notice" role="status"><p>${esc(notice)}</p></div>` : ""}

    <section class="block" aria-labelledby="budget-table">
      <h2 class="section-title" id="budget-table">Budget vs actual <span class="section-note">Edit any budget figure in place</span></h2>
      <div class="table-scroll">
      <table class="ledger">
        <thead>
          <tr>
            <th scope="col">Category</th>
            <th scope="col" class="num">Budget ($)</th>
            <th scope="col" class="num">Actual</th>
            <th scope="col" class="num">Variance</th>
            <th scope="col" class="num">Variance %</th>
            <th scope="col">Progress</th>
            <th scope="col">Status</th>
          </tr>
        </thead>
        <tbody>
          ${rows.map((r) => {
            const variancePct = r.budget > 0 ? (r.variance / r.budget) * 100 : 0;
            return `
          <tr>
            <td><a href="#/transactions">${esc(r.label)}</a></td>
            <td class="num"><input class="budget-edit" type="number" min="0" step="1" value="${r.budget}" data-budget="${r.id}" aria-label="Monthly budget for ${esc(r.label)} in dollars"></td>
            <td class="num">${formatMoney(r.actual)}</td>
            <td class="num ${r.variance < 0 ? "neg" : "pos"}">${formatMoney(r.variance)}</td>
            <td class="num ${variancePct < 0 ? "neg" : "pos"}">${variancePct >= 0 ? "+" : ""}${formatPercent(variancePct)}</td>
            <td><span class="meter ${r.over ? "over" : ""}" role="img" aria-label="${esc(r.label)} ${formatPercent(r.usedPct, 0)} of budget used"><span style="width:${Math.min(100, r.usedPct).toFixed(1)}%"></span></span></td>
            <td>${r.over ? `<span class="chip over">Over by ${formatMoney(-r.variance)}</span>` : `<span class="chip ok">${formatPercent(r.usedPct, 0)} used</span>`}</td>
          </tr>`;
          }).join("")}
          <tr class="total-row">
            <td>All spending categories</td>
            <td class="num">${formatMoney(totalBudget)}</td>
            <td class="num">${formatMoney(totalActual)}</td>
            <td class="num ${totalVariance < 0 ? "neg" : "pos"}">${formatMoney(totalVariance)}</td>
            <td class="num">${formatPercent(totalBudget > 0 ? (totalVariance / totalBudget) * 100 : 0)}</td>
            <td></td>
            <td>${totalVariance >= 0 ? `<span class="chip ok">On plan</span>` : `<span class="chip over">Over plan</span>`}</td>
          </tr>
        </tbody>
      </table>
      </div>
      <p class="small muted">Variance is budget minus actual: a figure in parentheses means the category is over its budget. November still has four days to run — the property tax ($212, due 28 Nov) is not in the actuals yet. See <a href="#/bills">Bills</a>.</p>
    </section>

    <section class="block" aria-labelledby="budget-reading">
      <h2 class="section-title" id="budget-reading">Reading the month</h2>
      <p>Groceries is the largest overrun: the Thanksgiving shop on 24 November ($156.28) pushed the category well past its $720 plan. Transport (brake pads, $186), travel (the Portland booking) and utilities also ran over; dining, shopping, health and kids stayed inside their limits. The full $900 savings transfer was still made — $500 to the emergency fund, $250 to the Kyoto fund and $150 more on 26 November. Housing looks light only because the property tax lands on the 28th.</p>
      <p>If groceries keeps running at November's pace, raising its budget to $800 and trimming shopping by the same amount keeps the plan total unchanged. Try it in the table above — the dashboard and reports follow immediately.</p>
    </section>`;

  root.querySelectorAll("[data-budget]").forEach((input) => {
    const commit = () => {
      const id = input.getAttribute("data-budget");
      const value = Number(input.value);
      if (!Number.isFinite(value) || value < 0) {
        notice = "A budget must be zero or more — that change was not saved.";
        renderBudgets(root);
        return;
      }
      const row = rows.find((r) => r.id === id);
      if (row && value === row.budget) return;
      setBudget(id, value);
      notice = `${row ? row.label : id} budget set to ${formatMoney(value)} for November. Variance and progress have been recalculated.`;
      renderBudgets(root);
    };
    input.addEventListener("change", commit);
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") { event.preventDefault(); commit(); }
    });
  });
}
