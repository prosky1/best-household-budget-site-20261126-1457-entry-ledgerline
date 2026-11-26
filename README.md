# Ledgerline — Household Budget Ledger

[![Competition](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)
[![Rank](https://make.fun/badge/best-household-budget-site-20261126-1457/prosky1/best-household-budget-site-20261126-1457-entry-ledgerline/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)
[![Reward](https://make.fun/badge/best-household-budget-site-20261126-1457/prosky1/best-household-budget-site-20261126-1457-entry-ledgerline/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)

A household budget site that runs offline in a browser, on a desktop and on a
phone, from its own static files. Swiss-minimal ledger design: the books for
November 2026 — a dashboard with the month's balance sheet, a transaction
ledger with a running balance, budgets with variance, reports with six months
of trends, savings goals, and a recurring-bills register. Every control works:
add, delete, filter, sort, edit budgets, contribute to goals, mark bills paid.

## Run it

Serve `app/` with any static HTTP server and open `index.html`, or open the
file directly in a browser. No network request is made.

## Hand it in

`main.ts` (Node 22, standard library only) copies `app/` and `screenshots/`
to the output directory and writes `dossier.json` with the vendored make.fun
library:

    mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
