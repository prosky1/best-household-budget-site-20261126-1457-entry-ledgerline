// Transactions view: the November ledger with a running balance.
// The add form really appends to the books; filters, search and column
// sorting all work; rows can be deleted. Every change re-renders the page
// and is kept on this device.

import { CATEGORIES, HOUSEHOLD, categoryLabel } from "./ledger-data.js";
import { formatDate, formatMoney } from "./money-format.js";
import { addTransaction, deleteTransaction, monthTotals, runningBalance, transactionsCsv } from "./store.js";

function esc(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

const viewState = { category: "all", kind: "all", search: "", sortKey: "date", sortDir: 1, notice: "" };

function sortedRows(rows) {
  const key = viewState.sortKey;
  const dir = viewState.sortDir;
  return [...rows].sort((a, b) => {
    let cmp = 0;
    if (key === "date") cmp = a.date < b.date ? -1 : a.date > b.date ? 1 : 0;
    else if (key === "amount") cmp = Math.abs(a.amount) - Math.abs(b.amount);
    else if (key === "description") cmp = a.description.localeCompare(b.description);
    else if (key === "category") cmp = categoryLabel(a.category).localeCompare(categoryLabel(b.category));
    return cmp * dir;
  });
}

function sortHeader(key, label, numeric) {
  const active = viewState.sortKey === key;
  const arrow = active ? (viewState.sortDir === 1 ? " ↑" : " ↓") : "";
  const ariaSort = active ? (viewState.sortDir === 1 ? "ascending" : "descending") : "none";
  return `<th scope="col" class="sortable ${numeric ? "num" : ""}" aria-sort="${ariaSort}"><button type="button" data-sort="${key}">${label}<span class="arrow">${arrow}</span></button></th>`;
}

export function renderTransactions(root) {
  const month = HOUSEHOLD.currentMonth;
  const totals = monthTotals(month);
  let rows = runningBalance(month);
  if (viewState.category !== "all") rows = rows.filter((r) => r.category === viewState.category);
  if (viewState.kind === "income") rows = rows.filter((r) => r.amount >= 0);
  if (viewState.kind === "spending") rows = rows.filter((r) => r.amount < 0);
  if (viewState.search) {
    const q = viewState.search.toLowerCase();
    rows = rows.filter((r) => r.description.toLowerCase().includes(q));
  }
  rows = sortedRows(rows);
  const shownTotal = rows.reduce((s, r) => s + r.amount, 0);

  root.innerHTML = `
    <div class="page-head">
      <h1>Transactions</h1>
      <p class="lede">The ${esc(HOUSEHOLD.currentMonthLabel)} ledger — every entry, with the running balance after it.</p>
      <div class="head-side muted">${totals.count} entries · net ${formatMoney(totals.net)}</div>
    </div>

    ${viewState.notice ? `<div class="notice" role="status"><p>${esc(viewState.notice)}</p></div>` : ""}

    <form class="entry-form" id="add-form" aria-label="Add a transaction">
      <div class="field">
        <label for="tx-date">Date</label>
        <input id="tx-date" name="date" type="date" value="2026-11-26" min="2026-11-01" max="2026-11-30" required>
      </div>
      <div class="field">
        <label for="tx-desc">Description</label>
        <input id="tx-desc" name="description" type="text" placeholder="e.g. Groceries — Aldi" required maxlength="80">
      </div>
      <div class="field">
        <label for="tx-cat">Category</label>
        <select id="tx-cat" name="category">
          ${CATEGORIES.map((c) => `<option value="${c.id}">${esc(c.label)}</option>`).join("")}
        </select>
      </div>
      <div class="field">
        <label for="tx-amount">Amount ($)</label>
        <input id="tx-amount" name="amount" type="number" step="0.01" placeholder="e.g. -42.50" required>
      </div>
      <div class="field">
        <button class="btn" type="submit">Add entry</button>
      </div>
    </form>
    <p class="small muted" style="margin-top:-0.9rem">Use a negative amount for spending, positive for income. New entries join the ledger at once and update every page.</p>

    <div class="toolbar" role="group" aria-label="Filter the ledger">
      <div class="field">
        <label for="filter-cat">Category</label>
        <select id="filter-cat">
          <option value="all" ${viewState.category === "all" ? "selected" : ""}>All categories</option>
          ${CATEGORIES.map((c) => `<option value="${c.id}" ${viewState.category === c.id ? "selected" : ""}>${esc(c.label)}</option>`).join("")}
        </select>
      </div>
      <div class="field">
        <label for="filter-kind">Type</label>
        <select id="filter-kind">
          <option value="all" ${viewState.kind === "all" ? "selected" : ""}>Income + spending</option>
          <option value="income" ${viewState.kind === "income" ? "selected" : ""}>Income only</option>
          <option value="spending" ${viewState.kind === "spending" ? "selected" : ""}>Spending only</option>
        </select>
      </div>
      <div class="field">
        <label for="filter-search">Search descriptions</label>
        <input id="filter-search" type="search" value="${esc(viewState.search)}" placeholder="e.g. groceries">
      </div>
      <div class="spacer"></div>
      <p class="small muted" style="margin:0">Showing ${rows.length} of ${totals.count} · shown total ${formatMoney(shownTotal)}</p>
      <button class="btn quiet" type="button" id="export-csv">Export shown rows (CSV)</button>
    </div>

    <div class="table-scroll">
    <table class="ledger">
      <caption class="muted" style="font-weight:400">Click a column heading to sort. Balance is the account balance after each entry.</caption>
      <thead>
        <tr>
          ${sortHeader("date", "Date", false)}
          ${sortHeader("description", "Description", false)}
          ${sortHeader("category", "Category", false)}
          ${sortHeader("amount", "Amount", true)}
          <th scope="col" class="num">Balance after</th>
          <th scope="col"><span class="muted">Row</span></th>
        </tr>
      </thead>
      <tbody>
        ${rows.map((r) => `
          <tr>
            <td style="white-space:nowrap">${formatDate(r.date)}</td>
            <td>${esc(r.description)}</td>
            <td>${esc(categoryLabel(r.category))}</td>
            <td class="num ${r.amount < 0 ? "neg" : "pos"}">${formatMoney(r.amount)}</td>
            <td class="num">${formatMoney(r.balanceAfter)}</td>
            <td><button type="button" class="btn quiet" data-delete="${esc(r.id)}" aria-label="Delete ${esc(r.description)}">Delete</button></td>
          </tr>`).join("")}
        ${rows.length === 0 ? `<tr><td colspan="6">No entries match this filter. Clear the search or pick another category.</td></tr>` : ""}
        <tr class="total-row"><td colspan="3">November net (all entries)</td><td class="num">${formatMoney(totals.net)}</td><td class="num">${formatMoney(HOUSEHOLD.openingBalance + totals.net)}</td><td></td></tr>
      </tbody>
    </table>
    </div>
    <p class="small muted">Opening balance 1 Nov: ${formatMoney(HOUSEHOLD.openingBalance)}. Amounts in parentheses are money out, the accounting convention used across Ledgerline.</p>`;

  const form = root.querySelector("#add-form");
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const amount = Number(data.get("amount"));
    const description = String(data.get("description") || "").trim();
    if (!description || !Number.isFinite(amount) || amount === 0) {
      viewState.notice = "That entry needs a description and a non-zero amount — nothing was added.";
      renderTransactions(root);
      return;
    }
    const tx = addTransaction({
      date: String(data.get("date")),
      description,
      category: String(data.get("category")),
      amount,
    });
    viewState.notice = `Added “${tx.description}” (${formatMoney(tx.amount)}) on ${formatDate(tx.date)}. The ledger, budgets and reports now include it.`;
    viewState.category = "all";
    viewState.search = "";
    renderTransactions(root);
  });

  root.querySelector("#filter-cat").addEventListener("change", (event) => {
    viewState.category = event.target.value;
    renderTransactions(root);
  });
  root.querySelector("#filter-kind").addEventListener("change", (event) => {
    viewState.kind = event.target.value;
    renderTransactions(root);
  });
  root.querySelector("#export-csv").addEventListener("click", () => {
    const blob = new Blob([transactionsCsv(rows)], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "ledgerline-november-2026.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    viewState.notice = `Exported ${rows.length} shown rows to ledgerline-november-2026.csv.`;
    renderTransactions(root);
  });
  root.querySelector("#filter-search").addEventListener("input", (event) => {
    viewState.search = event.target.value;
    const pos = event.target.selectionStart;
    renderTransactions(root);
    const input = root.querySelector("#filter-search");
    input.focus();
    input.setSelectionRange(pos, pos);
  });

  root.querySelectorAll("[data-sort]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-sort");
      if (viewState.sortKey === key) viewState.sortDir = -viewState.sortDir;
      else { viewState.sortKey = key; viewState.sortDir = 1; }
      renderTransactions(root);
    });
  });

  root.querySelectorAll("[data-delete]").forEach((btn) => {
    btn.addEventListener("click", () => {
      deleteTransaction(btn.getAttribute("data-delete"));
      viewState.notice = "Entry deleted. Totals across the site have been recalculated.";
      renderTransactions(root);
    });
  });
}
