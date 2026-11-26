// Money formatting for Ledgerline. One convention everywhere:
// US dollars, thousands separators, two decimals, and negative amounts in
// accounting parentheses — e.g. (1,234.50). Zero shows as 0.00.

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const plain = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatMoney(amount) {
  if (!Number.isFinite(amount)) return "—";
  if (amount < 0) return "(" + currency.format(Math.abs(amount)) + ")";
  return currency.format(amount);
}

export function formatAmount(amount) {
  if (!Number.isFinite(amount)) return "—";
  if (amount < 0) return "(" + plain.format(Math.abs(amount)) + ")";
  return plain.format(amount);
}

export function formatPercent(value, digits = 1) {
  if (!Number.isFinite(value)) return "—";
  return value.toFixed(digits) + "%";
}

export function formatDate(isoDate) {
  const parts = String(isoDate).split("-");
  if (parts.length !== 3) return isoDate;
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const month = months[Number(parts[1]) - 1] || parts[1];
  return Number(parts[2]) + " " + month + " " + parts[0];
}

export function sumAmounts(rows) {
  return rows.reduce((total, row) => total + row.amount, 0);
}

export function round2(value) {
  return Math.round(value * 100) / 100;
}
