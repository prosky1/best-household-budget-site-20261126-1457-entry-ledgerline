// Ledgerline store: holds the household's books in memory, persists edits to
// localStorage, and answers the sums every view needs (month totals, category
// totals, budget variance, running balance). Views never compute sums alone.

import {
  CATEGORIES,
  HOUSEHOLD,
  MONTHLY_HISTORY,
  OCTOBER_CATEGORY_TOTALS,
  SEED_BILLS,
  SEED_BUDGETS,
  SEED_GOALS,
  SEED_TRANSACTIONS,
} from "./ledger-data.js";
import { round2 } from "./money-format.js";

const STORAGE_KEY = "ledgerline-books-v1";

function seedState() {
  return {
    transactions: SEED_TRANSACTIONS.map((t) => ({ ...t })),
    budgets: { ...SEED_BUDGETS },
    goals: SEED_GOALS.map((g) => ({ ...g })),
    bills: SEED_BILLS.map((b) => ({ ...b })),
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seedState();
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.transactions)) return seedState();
    return {
      transactions: parsed.transactions,
      budgets: { ...SEED_BUDGETS, ...(parsed.budgets || {}) },
      goals: Array.isArray(parsed.goals) && parsed.goals.length ? parsed.goals : seedState().goals,
      bills: Array.isArray(parsed.bills) && parsed.bills.length ? parsed.bills : seedState().bills,
    };
  } catch (err) {
    return seedState();
  }
}

let state = loadState();
const listeners = new Set();

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    /* storage full or blocked: the books still work for this session */
  }
}

function notify() {
  for (const fn of listeners) fn(state);
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function getState() {
  return state;
}

export function resetBooks() {
  state = seedState();
  persist();
  notify();
}

let nextId = 1000;
export function addTransaction(entry) {
  const tx = {
    id: "tx-" + Date.now().toString(36) + "-" + nextId++,
    date: entry.date,
    description: entry.description.trim(),
    category: entry.category,
    amount: round2(Number(entry.amount)),
  };
  state = { ...state, transactions: [...state.transactions, tx] };
  persist();
  notify();
  return tx;
}

export function deleteTransaction(id) {
  state = { ...state, transactions: state.transactions.filter((t) => t.id !== id) };
  persist();
  notify();
}

export function setBudget(categoryId, value) {
  const amount = round2(Number(value));
  if (!Number.isFinite(amount) || amount < 0) return false;
  state = { ...state, budgets: { ...state.budgets, [categoryId]: amount } };
  persist();
  notify();
  return true;
}

export function addGoalContribution(goalId, value) {
  const amount = round2(Number(value));
  if (!Number.isFinite(amount) || amount <= 0) return false;
  state = {
    ...state,
    goals: state.goals.map((g) =>
      g.id === goalId ? { ...g, saved: round2(g.saved + amount) } : g
    ),
  };
  persist();
  notify();
  return true;
}

export function toggleBillPaid(billId) {
  state = {
    ...state,
    bills: state.bills.map((b) =>
      b.id === billId ? { ...b, paidThisMonth: !b.paidThisMonth } : b
    ),
  };
  persist();
  notify();
}

/* ---------- Selectors ---------- */

export function monthTransactions(monthKey) {
  return state.transactions
    .filter((t) => t.date.startsWith(monthKey))
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

export function monthTotals(monthKey) {
  const rows = monthTransactions(monthKey);
  let income = 0;
  let expenses = 0;
  for (const row of rows) {
    if (row.amount >= 0) income += row.amount;
    else expenses += -row.amount;
  }
  return { income: round2(income), expenses: round2(expenses), net: round2(income - expenses), count: rows.length };
}

export function categorySpend(monthKey) {
  const totals = {};
  for (const c of CATEGORIES) totals[c.id] = 0;
  for (const row of monthTransactions(monthKey)) {
    if (row.amount < 0) totals[row.category] = (totals[row.category] || 0) + -row.amount;
  }
  for (const key of Object.keys(totals)) totals[key] = round2(totals[key]);
  return totals;
}

export function budgetRows(monthKey) {
  const spend = categorySpend(monthKey);
  return CATEGORIES.filter((c) => c.kind === "expense").map((c) => {
    const budget = state.budgets[c.id] || 0;
    const actual = spend[c.id] || 0;
    const variance = round2(budget - actual);
    const usedPct = budget > 0 ? (actual / budget) * 100 : 0;
    return { id: c.id, label: c.label, budget, actual, variance, usedPct, over: actual > budget };
  });
}

export function runningBalance(monthKey) {
  let balance = HOUSEHOLD.openingBalance;
  return monthTransactions(monthKey).map((row) => {
    balance = round2(balance + row.amount);
    return { ...row, balanceAfter: balance };
  });
}

export function currentBalance() {
  const rows = runningBalance(HOUSEHOLD.currentMonth);
  return rows.length ? rows[rows.length - 1].balanceAfter : HOUSEHOLD.openingBalance;
}

export function sixMonthTrend() {
  const current = monthTotals(HOUSEHOLD.currentMonth);
  return [
    ...MONTHLY_HISTORY.map((m) => ({ ...m, net: m.income - m.expenses })),
    {
      month: HOUSEHOLD.currentMonth,
      label: "Nov 2026",
      income: current.income,
      expenses: current.expenses,
      net: current.net,
    },
  ];
}

export function monthOverMonth() {
  const spend = categorySpend(HOUSEHOLD.currentMonth);
  return CATEGORIES.filter((c) => c.kind === "expense").map((c) => {
    const october = OCTOBER_CATEGORY_TOTALS[c.id] || 0;
    const november = spend[c.id] || 0;
    const change = round2(november - october);
    const changePct = october > 0 ? (change / october) * 100 : 0;
    return { id: c.id, label: c.label, october, november, change, changePct };
  });
}

export function billsDueSoon() {
  return state.bills
    .filter((b) => !b.paidThisMonth)
    .sort((a, b) => a.dueDay - b.dueDay);
}

// Spending total for each day of the month that has entries (income excluded).
export function dailySpend(monthKey) {
  const byDay = new Map();
  for (const row of monthTransactions(monthKey)) {
    if (row.amount >= 0) continue;
    const day = Number(row.date.slice(8, 10));
    byDay.set(day, round2((byDay.get(day) || 0) + -row.amount));
  }
  const [year, month] = monthKey.split("-").map(Number);
  const daysInMonth = new Date(year, month, 0).getDate();
  const out = [];
  for (let day = 1; day <= daysInMonth; day++) {
    out.push({ day, label: day + " " + HOUSEHOLD.currentMonthLabel, total: byDay.get(day) || 0 });
  }
  return out;
}

// Month-end projection at the current daily pace, for the dashboard.
export function monthPace(monthKey, throughDay) {
  const rows = monthTransactions(monthKey).filter((t) => Number(t.date.slice(8, 10)) <= throughDay);
  const spent = round2(rows.filter((t) => t.amount < 0).reduce((s, t) => s + -t.amount, 0));
  const income = round2(rows.filter((t) => t.amount >= 0).reduce((s, t) => s + t.amount, 0));
  const [year, month] = monthKey.split("-").map(Number);
  const daysInMonth = new Date(year, month, 0).getDate();
  const perDay = throughDay > 0 ? spent / throughDay : 0;
  const projectedSpend = round2(perDay * daysInMonth);
  return { spent, income, perDay: round2(perDay), projectedSpend, projectedNet: round2(income - projectedSpend), daysInMonth, throughDay };
}

// Categories over budget (or past 90% with days left), worst first.
export function overBudgetAlerts(monthKey) {
  return budgetRows(monthKey)
    .filter((b) => b.over || b.usedPct >= 90)
    .sort((a, b) => b.usedPct - a.usedPct);
}

// How long a goal takes at a given monthly contribution, and the date it lands.
export function savingsProjection(goal, monthlyAmount) {
  const remaining = round2(goal.target - goal.saved);
  const monthly = Number(monthlyAmount);
  if (!Number.isFinite(monthly) || monthly <= 0) return null;
  if (remaining <= 0) return { remaining: 0, months: 0, finishLabel: "Already funded", onTime: true };
  const months = Math.ceil(remaining / monthly);
  const [cy, cm] = HOUSEHOLD.currentMonth.split("-").map(Number);
  const finish = new Date(cy, cm - 1 + months, 1);
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const finishLabel = monthNames[finish.getMonth()] + " " + finish.getFullYear();
  const [ty, tm] = goal.targetDate.split("-").map(Number);
  const onTime = finish.getFullYear() * 12 + finish.getMonth() <= ty * 12 + (tm - 1);
  return { remaining, months, finishLabel, onTime };
}

// The visible ledger rows as CSV text, for the export button.
export function transactionsCsv(rows) {
  const cell = (v) => '"' + String(v).replaceAll('"', '""') + '"';
  const lines = ["Date,Description,Category,Amount,Balance after"];
  for (const r of rows) {
    lines.push([r.date, cell(r.description), cell(r.category), r.amount.toFixed(2), (r.balanceAfter ?? "").toString()].join(","));
  }
  return lines.join("\n");
}

export function goalsSummary() {
  const target = state.goals.reduce((s, g) => s + g.target, 0);
  const saved = state.goals.reduce((s, g) => s + g.saved, 0);
  return { target: round2(target), saved: round2(saved), pct: target > 0 ? (saved / target) * 100 : 0 };
}
