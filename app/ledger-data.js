// Ledgerline seed data: the Hartley household's books.
// Two earners (Mara, studio lead; Tom, school technician), one child (June, 8).
// Amounts are in US dollars; income is positive, spending is negative.
// The detailed ledger covers November 2026; earlier months are monthly totals
// used by the trend and comparison reports.

export const HOUSEHOLD = {
  name: "Hartley household",
  members: "Mara & Tom Hartley, June (8)",
  currentMonth: "2026-11",
  currentMonthLabel: "November 2026",
  openingBalance: 6420.18,
};

export const CATEGORIES = [
  { id: "income", label: "Income", kind: "income" },
  { id: "housing", label: "Housing", kind: "expense" },
  { id: "groceries", label: "Groceries", kind: "expense" },
  { id: "dining", label: "Dining out", kind: "expense" },
  { id: "transport", label: "Transport", kind: "expense" },
  { id: "utilities", label: "Utilities", kind: "expense" },
  { id: "insurance", label: "Insurance", kind: "expense" },
  { id: "health", label: "Health", kind: "expense" },
  { id: "kids", label: "Kids & school", kind: "expense" },
  { id: "subscriptions", label: "Subscriptions", kind: "expense" },
  { id: "shopping", label: "Shopping", kind: "expense" },
  { id: "travel", label: "Travel", kind: "expense" },
  { id: "savings", label: "Savings transfer", kind: "expense" },
];

export function categoryLabel(id) {
  const found = CATEGORIES.find((c) => c.id === id);
  return found ? found.label : id;
}

// Monthly budgets for November 2026 (spending categories only).
export const SEED_BUDGETS = {
  housing: 1850,
  groceries: 720,
  dining: 240,
  transport: 320,
  utilities: 285,
  insurance: 340,
  health: 180,
  kids: 260,
  subscriptions: 95,
  shopping: 300,
  travel: 150,
  savings: 900,
};

// November 2026 ledger, oldest first. [date, description, category, amount]
const NOVEMBER_ROWS = [
  ["2026-11-01", "Mortgage — Harbor Bank", "housing", -1745.0],
  ["2026-11-01", "Salary — Mara (Northwind Studio)", "income", 4850.0],
  ["2026-11-02", "Groceries — Aldi weekly shop", "groceries", -96.42],
  ["2026-11-02", "Electricity — City Power", "utilities", -118.37],
  ["2026-11-03", "Fuel — Shell station", "transport", -52.6],
  ["2026-11-03", "School lunch account top-up", "kids", -40.0],
  ["2026-11-04", "Coffee — Blue Door Café", "dining", -14.5],
  ["2026-11-04", "Water & sewer — City Water", "utilities", -46.2],
  ["2026-11-05", "Salary — Tom (Riverton Schools)", "income", 3420.0],
  ["2026-11-05", "Home insurance — Meridian", "insurance", -132.75],
  ["2026-11-06", "Groceries — Fresh Mart", "groceries", -78.19],
  ["2026-11-06", "Pharmacy — inhaler refill", "health", -28.4],
  ["2026-11-07", "Dinner — Noodle House (family)", "dining", -64.8],
  ["2026-11-07", "Mobile phones (2 lines)", "subscriptions", -58.0],
  ["2026-11-08", "Car service — brake pads", "transport", -186.0],
  ["2026-11-08", "Groceries — farmers market", "groceries", -43.65],
  ["2026-11-09", "Streaming — music family plan", "subscriptions", -16.99],
  ["2026-11-09", "Winter boots for June", "shopping", -74.95],
  ["2026-11-10", "Transfer to emergency fund", "savings", -500.0],
  ["2026-11-10", "Internet — FiberLink", "utilities", -69.99],
  ["2026-11-11", "Groceries — Aldi weekly shop", "groceries", -88.73],
  ["2026-11-11", "Bus passes (2 × monthly)", "transport", -96.0],
  ["2026-11-12", "Dentist — June check-up", "health", -85.0],
  ["2026-11-12", "Freelance invoice — Mara (logo set)", "income", 640.0],
  ["2026-11-13", "Takeaway pizza night", "dining", -38.25],
  ["2026-11-13", "School trip fee — science museum", "kids", -22.0],
  ["2026-11-14", "Groceries — Fresh Mart", "groceries", -102.31],
  ["2026-11-14", "Gas heating — City Gas", "utilities", -74.55],
  ["2026-11-15", "Car insurance — Meridian", "insurance", -148.2],
  ["2026-11-15", "Birthday gift — Grandma Rose", "shopping", -45.0],
  ["2026-11-16", "Groceries — Aldi weekly shop", "groceries", -91.08],
  ["2026-11-16", "Piano lessons — June (term)", "kids", -120.0],
  ["2026-11-17", "Lunch with colleagues — Mara", "dining", -21.4],
  ["2026-11-17", "Fuel — Shell station", "transport", -49.85],
  ["2026-11-18", "Groceries — top-up shop", "groceries", -36.54],
  ["2026-11-18", "Cloud storage & photo backup", "subscriptions", -9.99],
  ["2026-11-19", "Transfer to holiday fund (Kyoto)", "savings", -250.0],
  ["2026-11-19", "Train tickets — weekend in Portland", "travel", -118.0],
  ["2026-11-20", "Groceries — Fresh Mart", "groceries", -84.66],
  ["2026-11-20", "Haircuts — Tom & June", "shopping", -52.0],
  ["2026-11-21", "Dinner — friends over (ingredients)", "dining", -57.3],
  ["2026-11-21", "Library fines & new notebooks", "kids", -18.75],
  ["2026-11-22", "Groceries — Aldi weekly shop", "groceries", -97.92],
  ["2026-11-22", "Home repairs — tap washer & sealant", "housing", -23.4],
  ["2026-11-23", "Eye test — Tom", "health", -45.0],
  ["2026-11-23", "News subscription (digital)", "subscriptions", -12.0],
  ["2026-11-24", "Groceries — Thanksgiving shop", "groceries", -156.28],
  ["2026-11-24", "Parking — city centre", "transport", -12.0],
  ["2026-11-25", "Hotel deposit — Portland weekend", "travel", -95.0],
  ["2026-11-25", "New kettle (old one failed)", "shopping", -39.99],
  ["2026-11-26", "Groceries — top-up shop", "groceries", -28.41],
  ["2026-11-26", "Transfer to emergency fund", "savings", -150.0],
];

export const SEED_TRANSACTIONS = NOVEMBER_ROWS.map((row, i) => ({
  id: "seed-" + (i + 1),
  date: row[0],
  description: row[1],
  category: row[2],
  amount: row[3],
}));

// Monthly totals for the six months before/with November, for trend reports.
// November is recomputed from the ledger at run time; these are the closed months.
export const MONTHLY_HISTORY = [
  { month: "2026-06", label: "Jun 2026", income: 8270, expenses: 6512 },
  { month: "2026-07", label: "Jul 2026", income: 8270, expenses: 7188 },
  { month: "2026-08", label: "Aug 2026", income: 8910, expenses: 7741 },
  { month: "2026-09", label: "Sep 2026", income: 8270, expenses: 6304 },
  { month: "2026-10", label: "Oct 2026", income: 8540, expenses: 6597 },
];

// October 2026 category totals, for the month-over-month comparison table.
export const OCTOBER_CATEGORY_TOTALS = {
  housing: 1768.4,
  groceries: 664.12,
  dining: 218.6,
  transport: 301.45,
  utilities: 298.9,
  insurance: 280.95,
  health: 142.3,
  kids: 231.5,
  subscriptions: 96.98,
  shopping: 264.2,
  travel: 60.0,
  savings: 900.0,
};

export const SEED_GOALS = [
  {
    id: "goal-emergency",
    name: "Emergency fund",
    target: 12000,
    saved: 8430,
    targetDate: "2027-03-31",
    note: "Six months of essentials. Held in the instant-access account.",
  },
  {
    id: "goal-kitchen",
    name: "Kitchen renovation",
    target: 9500,
    saved: 3120,
    targetDate: "2027-09-30",
    note: "New cabinets and worktop; quote from Alder & Sons.",
  },
  {
    id: "goal-kyoto",
    name: "Holiday in Kyoto",
    target: 6000,
    saved: 2450,
    targetDate: "2027-04-15",
    note: "Two weeks in April. Flights not yet booked.",
  },
];

export const SEED_BILLS = [
  { id: "bill-mortgage", name: "Mortgage — Harbor Bank", category: "housing", amount: 1745.0, dueDay: 1, paidThisMonth: true, note: "Fixed rate to Mar 2028" },
  { id: "bill-electric", name: "Electricity — City Power", category: "utilities", amount: 118.37, dueDay: 2, paidThisMonth: true, note: "Varies by usage" },
  { id: "bill-home-ins", name: "Home insurance — Meridian", category: "insurance", amount: 132.75, dueDay: 5, paidThisMonth: true, note: "Annual policy, monthly debit" },
  { id: "bill-internet", name: "Internet — FiberLink", category: "utilities", amount: 69.99, dueDay: 10, paidThisMonth: true, note: "1 Gb fibre" },
  { id: "bill-car-ins", name: "Car insurance — Meridian", category: "insurance", amount: 148.2, dueDay: 15, paidThisMonth: true, note: "Two drivers" },
  { id: "bill-water", name: "Water & sewer — City Water", category: "utilities", amount: 46.2, dueDay: 4, paidThisMonth: true, note: "Quarterly meter, monthly plan" },
  { id: "bill-gas", name: "Gas heating — City Gas", category: "utilities", amount: 74.55, dueDay: 14, paidThisMonth: true, note: "Higher Oct–Feb" },
  { id: "bill-phones", name: "Mobile phones (2 lines)", category: "subscriptions", amount: 58.0, dueDay: 7, paidThisMonth: true, note: "Mara + Tom" },
  { id: "bill-music", name: "Streaming — music family plan", category: "subscriptions", amount: 16.99, dueDay: 9, paidThisMonth: true, note: "Family plan" },
  { id: "bill-piano", name: "Piano lessons — June", category: "kids", amount: 120.0, dueDay: 16, paidThisMonth: true, note: "Term time only" },
  { id: "bill-council", name: "Property tax — City Council", category: "housing", amount: 212.0, dueDay: 28, paidThisMonth: false, note: "Due 28 Nov" },
  { id: "bill-gym", name: "Gym — Mara (annual, Nov debit)", category: "health", amount: 390.0, dueDay: 30, paidThisMonth: false, note: "Annual debit 30 Nov" },
];
