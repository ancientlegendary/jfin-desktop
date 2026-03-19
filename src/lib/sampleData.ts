// ============================================================
// JFin Desktop — Sample Data Seeder
// Ported from DebugSampleData.swift (Marcus Chen profiles)
// ============================================================

import { v4 as uuidv4 } from "uuid";
import { getDb } from "./database";

function daysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString();
}

function monthsAgo(n: number): string {
  const d = new Date();
  d.setMonth(d.getMonth() - n);
  return d.toISOString();
}

function monthsFromNow(n: number): string {
  const d = new Date();
  d.setMonth(d.getMonth() + n);
  return d.toISOString();
}

function vary(amount: number, factor = 0.15): number {
  return Math.round(amount * (1 + (Math.random() - 0.5) * 2 * factor) * 100) / 100;
}

export async function seedSampleData(): Promise<void> {
  const db = await getDb();

  // Check if already seeded
  const existing = await db.select<any[]>("SELECT COUNT(*) as c FROM user_profiles");
  if (existing[0]?.c > 0) return;

  console.log("[JFin] Seeding sample data...");

  // ========== PROFILES ==========
  const personalId = uuidv4();
  const businessId = uuidv4();

  await db.execute(
    "INSERT INTO user_profiles (id, name, profile_type, emoji, color_hex, is_active, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
    [personalId, "Marcus Chen", "personal", "💼", "#D4AF37", 1, monthsAgo(12)]
  );
  await db.execute(
    "INSERT INTO user_profiles (id, name, profile_type, emoji, color_hex, is_active, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
    [businessId, "MC Consulting", "business", "🏢", "#5856d6", 0, monthsAgo(12)]
  );

  // ========== PERSONAL ACCOUNTS ==========
  const chaseChecking = uuidv4();
  const hysa = uuidv4();
  const schwab = uuidv4();
  const coinbase = uuidv4();
  const rothIra = uuidv4();
  const fourOhOne = uuidv4();
  const chaseSapphire = uuidv4();
  const amexBlue = uuidv4();
  const appleCard = uuidv4();
  const studentLoan = uuidv4();
  const autoLoan = uuidv4();

  const personalAccounts = [
    [chaseChecking, "Chase Checking", "Checking", "#1a73e8", 8240, "Cash", 1, null, null, 1, null, 0, personalId],
    [hysa, "Marcus HYSA", "Savings", "#34c759", 34500, "Cash", 0, 4.35, null, 1, null, 1, personalId],
    [schwab, "Schwab Brokerage", "Brokerage", "#5856d6", 0, "Asset", 0, null, null, 0, null, 2, personalId],
    [coinbase, "Coinbase", "Crypto", "#ff9500", 6800, "Asset", 0, null, null, 0, null, 3, personalId],
    [rothIra, "Roth IRA", "Retirement", "#af52de", 42000, "Asset", 0, null, null, 0, null, 4, personalId],
    [fourOhOne, "401(k)", "Retirement", "#00c7be", 67500, "Asset", 0, null, null, 0, null, 5, personalId],
    [chaseSapphire, "Chase Sapphire Preferred", "Credit Card", "#1a73e8", 1420, "Liability", 0, 21.99, 15000, 1, 25, 6, personalId],
    [amexBlue, "Amex Blue Cash", "Credit Card", "#006fcf", 680, "Liability", 0, 19.99, 10000, 1, 35, 7, personalId],
    [appleCard, "Apple Card", "Credit Card", "#a0a0a0", 340, "Liability", 0, 19.24, 8000, 1, null, 8, personalId],
    [studentLoan, "Federal Student Loans", "Student Loan", "#ff3b30", 18200, "Liability", 0, 4.99, null, 0, 650, 9, personalId],
    [autoLoan, "Toyota Auto Loan", "Auto Loan", "#ff9500", 12400, "Liability", 0, 3.49, null, 0, 420, 10, personalId],
  ];

  for (const a of personalAccounts) {
    await db.execute(
      `INSERT INTO accounts (id, name, type, color_hex, base_capital, category, is_default, interest_rate, credit_limit, is_liquid, monthly_payment, order_index, profile_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      a
    );
  }

  // ========== PERSONAL CATEGORIES ==========
  const personalCategories = [
    ["Salary", "💵", false], ["Investment", "📈", false], ["Interest", "🏦", false],
    ["Rent", "🏠", true], ["Groceries", "🛒", true], ["Dining", "🍽️", true],
    ["Transport", "🚗", true], ["Utilities", "⚡", true], ["Entertainment", "🎬", true],
    ["Shopping", "🛍️", true], ["Health", "🏥", true], ["Insurance", "🛡️", true],
    ["Education", "📚", true], ["Subscriptions", "📱", true], ["Travel", "✈️", true],
    ["Fitness", "💪", true], ["Personal Care", "💅", true], ["Charity", "❤️", true],
    ["Coffee", "☕", true], ["Alcohol", "🍷", true], ["Pets", "🐕", true],
    ["Gifts", "🎁", true], ["Debt Repayment", "💳", true],
  ];

  for (const [name, emoji, isExpense] of personalCategories) {
    await db.execute(
      "INSERT INTO user_categories (id, name, emoji, is_expense, budget_limit, profile_id) VALUES (?, ?, ?, ?, ?, ?)",
      [uuidv4(), name, emoji, isExpense ? 1 : 0, 0, personalId]
    );
  }

  // ========== PERSONAL TRANSACTIONS (6 months) ==========
  for (let m = 0; m < 6; m++) {
    const monthDate = (day: number) => {
      const d = new Date();
      d.setMonth(d.getMonth() - m);
      d.setDate(day);
      return d.toISOString();
    };

    // Salary
    await insertTx(db, vary(8750, 0), monthDate(1), "Salary Deposit", false, "Salary", "💵", chaseChecking, personalId);

    // Rent
    await insertTx(db, 2200, monthDate(1), "Rent Payment", true, "Rent", "🏠", chaseChecking, personalId);

    // Groceries
    await insertTx(db, vary(380), monthDate(3), "Safeway", true, "Groceries", "🛒", chaseSapphire, personalId);
    await insertTx(db, vary(145), monthDate(10), "Trader Joe's", true, "Groceries", "🛒", chaseSapphire, personalId);
    await insertTx(db, vary(95), monthDate(20), "Whole Foods", true, "Groceries", "🛒", amexBlue, personalId);

    // Dining
    await insertTx(db, vary(120), monthDate(7), "Restaurant", true, "Dining", "🍽️", chaseSapphire, personalId);
    await insertTx(db, vary(85), monthDate(15), "DoorDash", true, "Dining", "🍽️", appleCard, personalId);

    // Transport
    await insertTx(db, vary(65), monthDate(5), "Chevron Gas", true, "Transport", "🚗", amexBlue, personalId);
    await insertTx(db, vary(48), monthDate(18), "Shell Gas", true, "Transport", "🚗", amexBlue, personalId);
    await insertTx(db, vary(35), monthDate(22), "Uber", true, "Transport", "🚗", appleCard, personalId);

    // Utilities
    await insertTx(db, vary(92), monthDate(8), "PG&E Electric", true, "Utilities", "⚡", chaseChecking, personalId);
    await insertTx(db, 65, monthDate(12), "Xfinity Internet", true, "Utilities", "⚡", chaseChecking, personalId);
    await insertTx(db, 85, monthDate(14), "T-Mobile", true, "Utilities", "⚡", chaseChecking, personalId);

    // Subscriptions
    await insertTx(db, 15.49, monthDate(6), "Netflix", true, "Subscriptions", "📱", appleCard, personalId);
    await insertTx(db, 10.99, monthDate(6), "Spotify", true, "Subscriptions", "📱", appleCard, personalId);
    await insertTx(db, 13.99, monthDate(6), "YouTube Premium", true, "Subscriptions", "📱", appleCard, personalId);
    await insertTx(db, 9.99, monthDate(6), "iCloud+", true, "Subscriptions", "📱", appleCard, personalId);
    await insertTx(db, 20, monthDate(6), "ChatGPT Plus", true, "Subscriptions", "📱", appleCard, personalId);

    // Fitness & Care
    await insertTx(db, 95, monthDate(1), "Equinox Gym", true, "Fitness", "💪", chaseChecking, personalId);
    await insertTx(db, vary(48), monthDate(16), "Sephora", true, "Personal Care", "💅", chaseSapphire, personalId);

    // Insurance
    await insertTx(db, 180, monthDate(1), "Blue Shield Premium", true, "Insurance", "🛡️", chaseChecking, personalId);
    await insertTx(db, 142, monthDate(1), "Geico Auto", true, "Insurance", "🛡️", chaseChecking, personalId);

    // Coffee
    await insertTx(db, vary(45), monthDate(4), "Starbucks", true, "Coffee", "☕", appleCard, personalId);
    await insertTx(db, vary(22), monthDate(17), "Blue Bottle", true, "Coffee", "☕", appleCard, personalId);

    // Shopping
    await insertTx(db, vary(156), monthDate(9), "Amazon", true, "Shopping", "🛍️", chaseSapphire, personalId);
    await insertTx(db, vary(67), monthDate(19), "Target", true, "Shopping", "🛍️", amexBlue, personalId);

    // Debt Repayment
    await insertTx(db, 650, monthDate(15), "Student Loan Payment", true, "Debt Repayment", "💳", chaseChecking, personalId);
    await insertTx(db, 420, monthDate(15), "Car Payment", true, "Debt Repayment", "💳", chaseChecking, personalId);
  }

  // Special one-off transactions
  await insertTx(db, 4200, daysAgo(90), "RSU Vest Q1", false, "Investment", "📈", schwab, personalId);
  await insertTx(db, 4800, daysAgo(30), "RSU Vest Q2", false, "Investment", "📈", schwab, personalId);
  await insertTx(db, 124, daysAgo(15), "HYSA Interest", false, "Interest", "🏦", hysa, personalId);
  await insertTx(db, 186, daysAgo(20), "VOO Dividend", false, "Investment", "📈", schwab, personalId);
  await insertTx(db, 680, daysAgo(45), "Flight to Hawaii", true, "Travel", "✈️", chaseSapphire, personalId);
  await insertTx(db, 1200, daysAgo(42), "Airbnb Maui", true, "Travel", "✈️", chaseSapphire, personalId);
  await insertTx(db, 69.99, daysAgo(25), "PS5 Game", true, "Entertainment", "🎬", appleCard, personalId);
  await insertTx(db, 45, daysAgo(35), "Dentist Copay", true, "Health", "🏥", amexBlue, personalId);
  await insertTx(db, 58, daysAgo(10), "Dog Food", true, "Pets", "🐕", amexBlue, personalId);
  await insertTx(db, 75, daysAgo(8), "Birthday Gift", true, "Gifts", "🎁", chaseSapphire, personalId);
  await insertTx(db, 49, daysAgo(50), "Coursera ML Course", true, "Education", "📚", appleCard, personalId);
  await insertTx(db, 100, daysAgo(18), "GiveDirectly", true, "Charity", "❤️", chaseChecking, personalId);
  await insertTx(db, 135, daysAgo(12), "Nike", true, "Shopping", "🛍️", chaseSapphire, personalId);
  await insertTx(db, 55, daysAgo(6), "Wine Bar", true, "Alcohol", "🍷", chaseSapphire, personalId);

  // ========== PERSONAL RECURRING ITEMS ==========
  const personalRecurring = [
    ["Salary", 8750, false, "Salary", "Monthly", 1],
    ["Rent", 2200, true, "Rent", "Monthly", 1],
    ["Netflix", 15.49, true, "Subscriptions", "Monthly", 6],
    ["Spotify", 10.99, true, "Subscriptions", "Monthly", 6],
    ["Equinox Gym", 95, true, "Fitness", "Monthly", 1],
    ["T-Mobile", 85, true, "Utilities", "Monthly", 14],
    ["Xfinity Internet", 65, true, "Utilities", "Monthly", 12],
    ["Blue Shield", 180, true, "Insurance", "Monthly", 1],
    ["Geico Auto", 142, true, "Insurance", "Monthly", 1],
    ["Student Loan", 650, true, "Debt Repayment", "Monthly", 15],
    ["Car Payment", 420, true, "Debt Repayment", "Monthly", 15],
  ];

  for (const [name, cost, isExpense, category, freq, day] of personalRecurring) {
    const renewal = new Date();
    renewal.setMonth(renewal.getMonth() + 1);
    renewal.setDate(day as number);
    await db.execute(
      "INSERT INTO recurring_items (id, name, cost, is_expense, category, frequency, renewal_date, last_processed_date, profile_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
      [uuidv4(), name, cost, (isExpense as boolean) ? 1 : 0, category, freq, renewal.toISOString(), daysAgo(30), personalId]
    );
  }

  // ========== PERSONAL SAVINGS GOALS ==========
  const personalGoals = [
    ["Emergency Fund", 50000, 34500, "🛟", monthsFromNow(12)],
    ["Hawaii Trip", 3000, 1880, "🌴", monthsFromNow(4)],
    ["MacBook Pro", 3500, 1200, "💻", monthsFromNow(6)],
    ["Down Payment", 100000, 42000, "🏠", monthsFromNow(36)],
  ];

  for (const [name, target, current, emoji, deadline] of personalGoals) {
    await db.execute(
      "INSERT INTO savings_goals (id, name, target_amount, current_amount, emoji, deadline, profile_id) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [uuidv4(), name, target, current, emoji, deadline, personalId]
    );
  }

  // ========== PERSONAL STOCK HOLDINGS ==========
  const personalStocks = [
    ["VOO", 45, 380], ["AAPL", 30, 142], ["MSFT", 15, 285], ["NVDA", 20, 48],
    ["GOOGL", 25, 108], ["AMZN", 18, 112], ["QQQ", 12, 345], ["VTI", 20, 210],
  ];

  for (const [symbol, shares, avgCost] of personalStocks) {
    await db.execute(
      "INSERT INTO stock_holdings (id, symbol, shares, avg_cost, profile_id) VALUES (?, ?, ?, ?, ?)",
      [uuidv4(), symbol, shares, avgCost, personalId]
    );
  }

  // ========== BUSINESS ACCOUNTS ==========
  const bizChecking = uuidv4();
  const bizSavings = uuidv4();
  const bizCC = uuidv4();

  await db.execute(
    "INSERT INTO accounts (id, name, type, color_hex, base_capital, category, is_default, interest_rate, credit_limit, is_liquid, order_index, profile_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    [bizChecking, "Chase Business Checking", "Checking", "#1a73e8", 24800, "Cash", 1, null, null, 1, 0, businessId]
  );
  await db.execute(
    "INSERT INTO accounts (id, name, type, color_hex, base_capital, category, is_default, interest_rate, credit_limit, is_liquid, order_index, profile_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    [bizSavings, "Business Savings", "Savings", "#34c759", 15000, "Cash", 0, 3.8, null, 1, 1, businessId]
  );
  await db.execute(
    "INSERT INTO accounts (id, name, type, color_hex, base_capital, category, is_default, interest_rate, credit_limit, is_liquid, order_index, profile_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    [bizCC, "Chase Ink Business", "Credit Card", "#1a73e8", 1890, "Liability", 0, 18.49, 25000, 1, 2, businessId]
  );

  // ========== BUSINESS CATEGORIES ==========
  const bizCategories = [
    ["Client Revenue", "💰", false], ["Template Sales", "📄", false],
    ["Software", "💻", true], ["Cloud Services", "☁️", true], ["Office", "🏢", true],
    ["Marketing", "📣", true], ["Client Meals", "🍕", true], ["Travel", "✈️", true],
    ["Equipment", "🖥️", true], ["Professional Services", "⚖️", true],
    ["Insurance", "🛡️", true], ["Education", "📚", true], ["Office Supplies", "📎", true],
  ];

  for (const [name, emoji, isExpense] of bizCategories) {
    await db.execute(
      "INSERT INTO user_categories (id, name, emoji, is_expense, budget_limit, profile_id) VALUES (?, ?, ?, ?, ?, ?)",
      [uuidv4(), name, emoji, isExpense ? 1 : 0, 0, businessId]
    );
  }

  // ========== BUSINESS TRANSACTIONS (6 months) ==========
  for (let m = 0; m < 6; m++) {
    const monthDate = (day: number) => {
      const d = new Date();
      d.setMonth(d.getMonth() - m);
      d.setDate(day);
      return d.toISOString();
    };

    // Client income
    await insertTx(db, vary(8500), monthDate(1), "Acme Corp Invoice", false, "Client Revenue", "💰", bizChecking, businessId);
    await insertTx(db, vary(5200), monthDate(5), "TechStart Inc Invoice", false, "Client Revenue", "💰", bizChecking, businessId);
    await insertTx(db, vary(3800), monthDate(10), "DataViz Labs Invoice", false, "Client Revenue", "💰", bizChecking, businessId);
    await insertTx(db, vary(6000), monthDate(15), "Pinnacle Health Invoice", false, "Client Revenue", "💰", bizChecking, businessId);
    await insertTx(db, vary(1100), monthDate(20), "Template Sales", false, "Template Sales", "📄", bizChecking, businessId);

    // Software
    await insertTx(db, 21, monthDate(3), "GitHub Enterprise", true, "Software", "💻", bizCC, businessId);
    await insertTx(db, 15, monthDate(3), "Figma Pro", true, "Software", "💻", bizCC, businessId);
    await insertTx(db, 10, monthDate(3), "Linear", true, "Software", "💻", bizCC, businessId);
    await insertTx(db, 10, monthDate(3), "Notion", true, "Software", "💻", bizCC, businessId);
    await insertTx(db, 55, monthDate(5), "QuickBooks", true, "Software", "💻", bizCC, businessId);

    // Cloud
    await insertTx(db, vary(340), monthDate(1), "AWS", true, "Cloud Services", "☁️", bizCC, businessId);
    await insertTx(db, 20, monthDate(1), "Vercel Pro", true, "Cloud Services", "☁️", bizCC, businessId);
    await insertTx(db, 12, monthDate(1), "Google Workspace", true, "Cloud Services", "☁️", bizCC, businessId);

    // Office & Meals
    await insertTx(db, 180, monthDate(1), "WeWork Desk", true, "Office", "🏢", bizChecking, businessId);
    await insertTx(db, vary(35), monthDate(11), "Office Supplies", true, "Office Supplies", "📎", bizCC, businessId);
    await insertTx(db, vary(85), monthDate(8), "Client Lunch", true, "Client Meals", "🍕", bizCC, businessId);
    await insertTx(db, vary(145), monthDate(18), "Client Dinner", true, "Client Meals", "🍕", bizCC, businessId);

    // Marketing & Insurance
    await insertTx(db, 200, monthDate(7), "Facebook Ads", true, "Marketing", "📣", bizCC, businessId);
    await insertTx(db, 95, monthDate(1), "Business Insurance", true, "Insurance", "🛡️", bizChecking, businessId);
  }

  // Business special transactions
  await insertTx(db, 800, daysAgo(90), "CPA Tax Filing", true, "Professional Services", "⚖️", bizChecking, businessId);
  await insertTx(db, 450, daysAgo(60), "NYC Flight", true, "Travel", "✈️", bizCC, businessId);
  await insertTx(db, 380, daysAgo(58), "NYC Hotel", true, "Travel", "✈️", bizCC, businessId);
  await insertTx(db, 2500, daysAgo(30), "Design Contractor", true, "Professional Services", "⚖️", bizChecking, businessId);
  await insertTx(db, 3499, daysAgo(120), "MacBook Pro M3", true, "Equipment", "🖥️", bizCC, businessId);
  await insertTx(db, 500, daysAgo(60), "Legal Consultation", true, "Professional Services", "⚖️", bizChecking, businessId);

  // Business recurring
  const bizRecurring = [
    ["GitHub Enterprise", 21, true, "Software", "Monthly"],
    ["Figma Pro", 15, true, "Software", "Monthly"],
    ["AWS", 340, true, "Cloud Services", "Monthly"],
    ["QuickBooks", 55, true, "Software", "Monthly"],
    ["Business Insurance", 95, true, "Insurance", "Monthly"],
    ["WeWork Desk", 180, true, "Office", "Monthly"],
  ];

  for (const [name, cost, isExpense, category, freq] of bizRecurring) {
    const renewal = new Date();
    renewal.setMonth(renewal.getMonth() + 1);
    renewal.setDate(1);
    await db.execute(
      "INSERT INTO recurring_items (id, name, cost, is_expense, category, frequency, renewal_date, last_processed_date, profile_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
      [uuidv4(), name, cost, 1, category, freq, renewal.toISOString(), daysAgo(30), businessId]
    );
  }

  // Business savings goals
  await db.execute(
    "INSERT INTO savings_goals (id, name, target_amount, current_amount, emoji, deadline, profile_id) VALUES (?, ?, ?, ?, ?, ?, ?)",
    [uuidv4(), "Tax Reserve Q4", 15000, 8200, "🏛️", monthsFromNow(3), businessId]
  );
  await db.execute(
    "INSERT INTO savings_goals (id, name, target_amount, current_amount, emoji, deadline, profile_id) VALUES (?, ?, ?, ?, ?, ?, ?)",
    [uuidv4(), "Equipment Upgrade", 5000, 1500, "🖥️", monthsFromNow(8), businessId]
  );

  // Business stock holdings
  const bizStocks = [
    ["SCHD", 50, 72], ["BND", 30, 74], ["VIG", 40, 155], ["JEPI", 80, 54],
  ];
  for (const [symbol, shares, avgCost] of bizStocks) {
    await db.execute(
      "INSERT INTO stock_holdings (id, symbol, shares, avg_cost, profile_id) VALUES (?, ?, ?, ?, ?)",
      [uuidv4(), symbol, shares, avgCost, businessId]
    );
  }

  console.log("[JFin] Sample data seeded successfully!");
}

async function insertTx(
  db: any,
  amount: number,
  date: string,
  note: string,
  isExpense: boolean,
  category: string,
  emoji: string,
  accountId: string,
  profileId: string
) {
  await db.execute(
    "INSERT INTO transactions (id, amount, date, note, is_expense, category, emoji, tags, account_id, profile_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    [uuidv4(), amount, date, note, isExpense ? 1 : 0, category, emoji, "", accountId, profileId]
  );
}
