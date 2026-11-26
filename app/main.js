// Ledgerline entry point: wires the router to the six views and re-renders
// the visible page whenever the books change (a transaction added, a budget
// edited, a goal topped up, a bill marked paid).

import { currentRoute, startRouter } from "./router.js";
import { subscribe } from "./store.js";
import { renderDashboard } from "./views-dashboard.js";
import { renderTransactions } from "./views-ledger.js";
import { renderBudgets } from "./views-budgets.js";
import { renderReports } from "./views-reports.js";
import { renderBills, renderGoals } from "./views-goals-bills.js";

const VIEWS = {
  dashboard: renderDashboard,
  transactions: renderTransactions,
  budgets: renderBudgets,
  reports: renderReports,
  goals: renderGoals,
  bills: renderBills,
};

const pageRoot = document.getElementById("page");

function render(routeName) {
  const view = VIEWS[routeName] || renderDashboard;
  view(pageRoot);
}

startRouter(render);

subscribe(() => {
  render(currentRoute());
});
