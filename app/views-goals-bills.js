// Goals and Bills views: savings goals with progress and a working
// contribution form, and the recurring-bills register with paid toggles.

import { HOUSEHOLD, categoryLabel } from "./ledger-data.js";
import { formatDate, formatMoney, formatPercent } from "./money-format.js";
import { addGoalContribution, getState, goalsSummary, savingsProjection, toggleBillPaid } from "./store.js";

function esc(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

let goalsNotice = "";
const simState = { goalId: "goal-emergency", monthly: 650 };

export function renderGoals(root) {
  const { goals } = getState();
  const sum = goalsSummary();
  const monthsLeft = (iso) => {
    const [y, m] = iso.split("-").map(Number);
    const [cy, cm] = HOUSEHOLD.currentMonth.split("-").map(Number);
    return Math.max(1, (y - cy) * 12 + (m - cm));
  };

  root.innerHTML = `
    <div class="page-head">
      <h1>Savings goals</h1>
      <p class="lede">Three pots the household is filling on purpose. Add money to any of them and the progress updates at once.</p>
      <div class="head-side muted">${formatMoney(sum.saved)} saved of ${formatMoney(sum.target)} (${formatPercent(sum.pct, 0)})</div>
    </div>

    ${goalsNotice ? `<div class="notice" role="status"><p>${esc(goalsNotice)}</p></div>` : ""}

    <div class="grid-3">
      ${goals.map((g) => {
        const pct = Math.min(100, (g.saved / g.target) * 100);
        const remaining = g.target - g.saved;
        const perMonth = remaining / monthsLeft(g.targetDate);
        return `
      <article class="goal-card" aria-labelledby="goal-${g.id}">
        <h3 id="goal-${g.id}">${esc(g.name)}</h3>
        <p class="small muted" style="margin:0">By ${formatDate(g.targetDate)} · ${esc(g.note)}</p>
        <div class="goal-figures"><span>${formatMoney(g.saved)}</span><span class="muted">of ${formatMoney(g.target)}</span></div>
        <span class="meter accent" role="img" aria-label="${esc(g.name)} ${formatPercent(pct, 0)} funded"><span style="width:${pct.toFixed(1)}%"></span></span>
        <p class="small" style="margin:0.3rem 0 0">${formatPercent(pct)} funded · ${formatMoney(remaining)} to go · about ${formatMoney(perMonth)} a month from here</p>
        <form data-goal-form="${g.id}">
          <input type="number" min="1" step="1" placeholder="Add $" aria-label="Amount to add to ${esc(g.name)}" required>
          <button class="btn quiet" type="submit">Add</button>
        </form>
      </article>`;
      }).join("")}
    </div>

    <section class="block simulator" aria-labelledby="goals-sim" style="margin-top:2rem">
      <h2 class="section-title" id="goals-sim">Savings simulator <span class="section-note">Try a monthly amount — the finish date follows at once</span></h2>
      <div class="sim-controls">
        <div class="field">
          <label for="sim-goal">Goal</label>
          <select id="sim-goal">
            ${goals.map((g) => `<option value="${g.id}" ${simState.goalId === g.id ? "selected" : ""}>${esc(g.name)}</option>`).join("")}
          </select>
        </div>
        <div class="field">
          <label for="sim-monthly">Save per month ($)</label>
          <input id="sim-monthly" type="number" min="1" step="10" value="${simState.monthly}">
        </div>
        <div class="field">
          <label for="sim-range">Adjust</label>
          <input id="sim-range" type="range" min="25" max="1500" step="25" value="${simState.monthly}" aria-label="Monthly saving amount slider">
        </div>
      </div>
      <div id="sim-result" aria-live="polite"></div>
    </section>

    <section class="block" aria-labelledby="goals-plan" style="margin-top:2rem">
      <h2 class="section-title" id="goals-plan">How the $900 monthly transfer is split</h2>
      <div class="table-scroll">
      <table class="ledger">
        <thead><tr><th scope="col">Goal</th><th scope="col" class="num">Saved</th><th scope="col" class="num">Target</th><th scope="col" class="num">Remaining</th><th scope="col" class="num">Needed / month</th><th scope="col">Target date</th></tr></thead>
        <tbody>
          ${goals.map((g) => `<tr><td>${esc(g.name)}</td><td class="num">${formatMoney(g.saved)}</td><td class="num">${formatMoney(g.target)}</td><td class="num">${formatMoney(g.target - g.saved)}</td><td class="num">${formatMoney((g.target - g.saved) / monthsLeft(g.targetDate))}</td><td>${formatDate(g.targetDate)}</td></tr>`).join("")}
          <tr class="total-row"><td>All goals</td><td class="num">${formatMoney(sum.saved)}</td><td class="num">${formatMoney(sum.target)}</td><td class="num">${formatMoney(sum.target - sum.saved)}</td><td></td><td></td></tr>
        </tbody>
      </table>
      </div>
      <p class="small muted">November's transfers: $650 to the emergency fund and $250 to the Kyoto fund. The kitchen pot restarts in January, once the holiday is fully funded.</p>
    </section>`;

  const simResult = root.querySelector("#sim-result");
  const renderSim = () => {
    const goal = goals.find((g) => g.id === simState.goalId) || goals[0];
    const proj = savingsProjection(goal, simState.monthly);
    if (!proj) {
      simResult.innerHTML = `<p class="small muted">Enter a monthly amount above zero to see the projection.</p>`;
      return;
    }
    simResult.innerHTML = `
      <p class="sim-verdict">At <strong>${formatMoney(simState.monthly)} a month</strong>, <strong>${esc(goal.name)}</strong> (${formatMoney(proj.remaining)} still to save) is fully funded in <strong>${proj.months} month${proj.months === 1 ? "" : "s"}</strong> — <strong>${esc(proj.finishLabel)}</strong>.
      ${proj.months === 0 ? "This goal is already funded." : proj.onTime ? `That beats the ${formatDate(goal.targetDate)} target date.` : `That misses the ${formatDate(goal.targetDate)} target date — try a larger monthly amount.`}</p>`;
  };
  const simGoal = root.querySelector("#sim-goal");
  const simMonthly = root.querySelector("#sim-monthly");
  const simRange = root.querySelector("#sim-range");
  simGoal.addEventListener("change", () => { simState.goalId = simGoal.value; renderSim(); });
  simMonthly.addEventListener("input", () => { simState.monthly = Number(simMonthly.value) || 0; simRange.value = simMonthly.value; renderSim(); });
  simRange.addEventListener("input", () => { simState.monthly = Number(simRange.value) || 0; simMonthly.value = simRange.value; renderSim(); });
  renderSim();

  root.querySelectorAll("[data-goal-form]").forEach((form) => {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const input = form.querySelector("input");
      const goal = goals.find((g) => g.id === form.getAttribute("data-goal-form"));
      if (addGoalContribution(form.getAttribute("data-goal-form"), input.value)) {
        goalsNotice = `Added ${formatMoney(Number(input.value))} to ${goal ? goal.name : "the goal"}. Progress and monthly figures have been recalculated.`;
      } else {
        goalsNotice = "Enter an amount above zero — nothing was added.";
      }
      renderGoals(root);
    });
  });
}

export function renderBills(root) {
  const { bills } = getState();
  const sorted = [...bills].sort((a, b) => a.dueDay - b.dueDay);
  const paidTotal = bills.filter((b) => b.paidThisMonth).reduce((s, b) => s + b.amount, 0);
  const dueTotal = bills.filter((b) => !b.paidThisMonth).reduce((s, b) => s + b.amount, 0);
  const monthlyTotal = paidTotal + dueTotal;

  root.innerHTML = `
    <div class="page-head">
      <h1>Recurring bills</h1>
      <p class="lede">Every regular debit in one register, in due-date order. Mark a bill paid and the totals follow.</p>
      <div class="head-side muted">Monthly total ${formatMoney(monthlyTotal)}</div>
    </div>

    <div class="kpi-strip" role="group" aria-label="Bills summary">
      <div class="kpi"><p class="kpi-label">Paid in November</p><p class="kpi-value">${formatMoney(paidTotal)}</p><p class="kpi-note">${bills.filter((b) => b.paidThisMonth).length} of ${bills.length} bills</p></div>
      <div class="kpi"><p class="kpi-label">Still due</p><p class="kpi-value ${dueTotal > 0 ? "neg" : "pos"}">${formatMoney(dueTotal)}</p><p class="kpi-note">Property tax 28 Nov · gym 30 Nov</p></div>
      <div class="kpi"><p class="kpi-label">Fixed monthly load</p><p class="kpi-value">${formatMoney(monthlyTotal)}</p><p class="kpi-note">Before food, fuel or fun</p></div>
      <div class="kpi"><p class="kpi-label">Share of income</p><p class="kpi-value">${formatPercent((monthlyTotal / 8910) * 100, 0)}</p><p class="kpi-note">Of November's ${formatMoney(8910)} income</p></div>
    </div>

    <section class="block" aria-labelledby="bills-register">
      <h2 class="section-title" id="bills-register">Register — November 2026 <span class="section-note">Sorted by due day</span></h2>
      <div class="table-scroll">
      <table class="ledger">
        <thead>
          <tr>
            <th scope="col">Bill</th>
            <th scope="col">Category</th>
            <th scope="col">Due</th>
            <th scope="col" class="num">Amount</th>
            <th scope="col">Note</th>
            <th scope="col">Status</th>
            <th scope="col"><span class="muted">Action</span></th>
          </tr>
        </thead>
        <tbody>
          ${sorted.map((b) => `
          <tr>
            <td>${esc(b.name)}</td>
            <td>${esc(categoryLabel(b.category))}</td>
            <td style="white-space:nowrap">${formatDate(HOUSEHOLD.currentMonth + "-" + String(b.dueDay).padStart(2, "0"))}</td>
            <td class="num">${formatMoney(b.amount)}</td>
            <td class="muted">${esc(b.note)}</td>
            <td>${b.paidThisMonth ? `<span class="chip paid">Paid</span>` : `<span class="chip due">Due</span>`}</td>
            <td><button type="button" class="btn quiet" data-bill="${b.id}">${b.paidThisMonth ? "Mark unpaid" : "Mark paid"}</button></td>
          </tr>`).join("")}
          <tr class="total-row"><td colspan="3">All recurring bills</td><td class="num">${formatMoney(monthlyTotal)}</td><td></td><td colspan="2">${formatMoney(paidTotal)} paid · ${formatMoney(dueTotal)} due</td></tr>
        </tbody>
      </table>
      </div>
      <p class="small muted">Utilities vary with the weather — gas runs higher from October to February. The gym debit is annual and lands each November; everything else is monthly. Paid bills also appear as entries in the <a href="#/transactions">ledger</a>.</p>
    </section>`;

  root.querySelectorAll("[data-bill]").forEach((btn) => {
    btn.addEventListener("click", () => {
      toggleBillPaid(btn.getAttribute("data-bill"));
      renderBills(root);
    });
  });
}
