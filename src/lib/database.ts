// ============================================================
// JFin Desktop — Database Layer
// SQLite via @tauri-apps/plugin-sql
// ============================================================

import Database from "@tauri-apps/plugin-sql";
import type {
  Transaction,
  Account,
  UserCategory,
  RecurringItem,
  SavingsGoal,
  UserProfile,
} from "./types";

let db: Database | null = null;

// Initialize (or get) the database connection
export async function getDb(): Promise<Database> {
  if (db) return db;
  db = await Database.load("sqlite:jfin.db");
  await runMigrations(db);
  return db;
}

// ============================================================
// Schema Migrations
// ============================================================

async function runMigrations(db: Database): Promise<void> {
  // Create migration tracking table
  await db.execute(`
    CREATE TABLE IF NOT EXISTS _migrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      applied_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);

  const applied = await db.select<{ name: string }[]>(
    "SELECT name FROM _migrations"
  );
  const appliedSet = new Set(applied.map((m) => m.name));

  for (const migration of migrations) {
    if (!appliedSet.has(migration.name)) {
      console.log(`Running migration: ${migration.name}`);
      await migration.up(db);
      await db.execute("INSERT INTO _migrations (name) VALUES (?)", [
        migration.name,
      ]);
    }
  }
}

interface Migration {
  name: string;
  up: (db: Database) => Promise<void>;
}

const migrations: Migration[] = [
  {
    name: "001_initial_schema",
    up: async (db) => {
      // Profiles
      await db.execute(`
        CREATE TABLE IF NOT EXISTS user_profiles (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL DEFAULT '',
          profile_type TEXT NOT NULL DEFAULT 'personal',
          emoji TEXT NOT NULL DEFAULT '💼',
          color_hex TEXT NOT NULL DEFAULT '#D4AF37',
          is_active INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        )
      `);

      // Accounts
      await db.execute(`
        CREATE TABLE IF NOT EXISTS accounts (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL DEFAULT '',
          type TEXT NOT NULL DEFAULT 'Checking',
          color_hex TEXT NOT NULL DEFAULT '#D4AF37',
          base_capital REAL NOT NULL DEFAULT 0.0,
          category TEXT NOT NULL DEFAULT 'Cash',
          user_tags TEXT NOT NULL DEFAULT '',
          is_default INTEGER NOT NULL DEFAULT 0,
          interest_rate REAL,
          credit_limit REAL,
          purchase_price REAL,
          is_liquid INTEGER NOT NULL DEFAULT 1,
          monthly_payment REAL,
          due_date INTEGER,
          min_payment REAL,
          planned_payment REAL,
          auto_pay_enabled INTEGER NOT NULL DEFAULT 0,
          loan_term_months INTEGER,
          is_fixed_term INTEGER NOT NULL DEFAULT 0,
          order_index INTEGER NOT NULL DEFAULT 0,
          profile_id TEXT,
          FOREIGN KEY (profile_id) REFERENCES user_profiles(id)
        )
      `);

      // Transactions
      await db.execute(`
        CREATE TABLE IF NOT EXISTS transactions (
          id TEXT PRIMARY KEY,
          amount REAL NOT NULL DEFAULT 0.0,
          date TEXT NOT NULL,
          note TEXT NOT NULL DEFAULT '',
          is_expense INTEGER NOT NULL DEFAULT 1,
          category TEXT NOT NULL DEFAULT 'Misc',
          emoji TEXT NOT NULL DEFAULT '💰',
          tags TEXT NOT NULL DEFAULT '',
          recurring_id TEXT,
          account_id TEXT,
          profile_id TEXT,
          FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE SET NULL,
          FOREIGN KEY (profile_id) REFERENCES user_profiles(id)
        )
      `);

      // User Categories
      await db.execute(`
        CREATE TABLE IF NOT EXISTS user_categories (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL DEFAULT '',
          emoji TEXT NOT NULL DEFAULT '🏷️',
          is_expense INTEGER NOT NULL DEFAULT 1,
          budget_limit REAL NOT NULL DEFAULT 0.0,
          profile_id TEXT,
          FOREIGN KEY (profile_id) REFERENCES user_profiles(id)
        )
      `);

      // Recurring Items
      await db.execute(`
        CREATE TABLE IF NOT EXISTS recurring_items (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL DEFAULT '',
          cost REAL NOT NULL DEFAULT 0.0,
          is_expense INTEGER NOT NULL DEFAULT 1,
          category TEXT NOT NULL DEFAULT 'Misc',
          frequency TEXT NOT NULL DEFAULT 'Monthly',
          renewal_date TEXT NOT NULL,
          last_processed_date TEXT NOT NULL DEFAULT '1970-01-01',
          account_id TEXT,
          profile_id TEXT,
          FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE SET NULL,
          FOREIGN KEY (profile_id) REFERENCES user_profiles(id)
        )
      `);

      // Savings Goals
      await db.execute(`
        CREATE TABLE IF NOT EXISTS savings_goals (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL DEFAULT '',
          target_amount REAL NOT NULL DEFAULT 0.0,
          current_amount REAL NOT NULL DEFAULT 0.0,
          emoji TEXT NOT NULL DEFAULT '🎯',
          deadline TEXT,
          profile_id TEXT,
          FOREIGN KEY (profile_id) REFERENCES user_profiles(id)
        )
      `);

      // Settings (key-value store for AppStorage equivalent)
      await db.execute(`
        CREATE TABLE IF NOT EXISTS settings (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL
        )
      `);

      // Stock Holdings (stored per profile)
      await db.execute(`
        CREATE TABLE IF NOT EXISTS stock_holdings (
          id TEXT PRIMARY KEY,
          symbol TEXT NOT NULL,
          shares REAL NOT NULL DEFAULT 0,
          avg_cost REAL NOT NULL DEFAULT 0,
          profile_id TEXT,
          FOREIGN KEY (profile_id) REFERENCES user_profiles(id)
        )
      `);

      // Indexes for common queries
      await db.execute(
        "CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date)"
      );
      await db.execute(
        "CREATE INDEX IF NOT EXISTS idx_transactions_profile ON transactions(profile_id)"
      );
      await db.execute(
        "CREATE INDEX IF NOT EXISTS idx_transactions_account ON transactions(account_id)"
      );
      await db.execute(
        "CREATE INDEX IF NOT EXISTS idx_accounts_profile ON accounts(profile_id)"
      );
      await db.execute(
        "CREATE INDEX IF NOT EXISTS idx_recurring_profile ON recurring_items(profile_id)"
      );
    },
  },
];

// ============================================================
// CRUD Helpers
// ============================================================

// -- Transactions --

export async function getTransactions(
  profileId: string | null,
  limit = 50,
  offset = 0
): Promise<Transaction[]> {
  const db = await getDb();
  const rows = await db.select<any[]>(
    `SELECT * FROM transactions
     WHERE profile_id = ? OR (profile_id IS NULL AND ? IS NULL)
     ORDER BY date DESC LIMIT ? OFFSET ?`,
    [profileId, profileId, limit, offset]
  );
  return rows.map(mapTransaction);
}

export async function insertTransaction(t: Transaction): Promise<void> {
  const db = await getDb();
  await db.execute(
    `INSERT INTO transactions (id, amount, date, note, is_expense, category, emoji, tags, recurring_id, account_id, profile_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [t.id, t.amount, t.date, t.note, t.isExpense ? 1 : 0, t.category, t.emoji, t.tags, t.recurringId, t.accountId, t.profileId]
  );
}

export async function updateTransaction(t: Transaction): Promise<void> {
  const db = await getDb();
  await db.execute(
    `UPDATE transactions SET amount=?, date=?, note=?, is_expense=?, category=?, emoji=?, tags=?, recurring_id=?, account_id=?, profile_id=?
     WHERE id=?`,
    [t.amount, t.date, t.note, t.isExpense ? 1 : 0, t.category, t.emoji, t.tags, t.recurringId, t.accountId, t.profileId, t.id]
  );
}

export async function deleteTransaction(id: string): Promise<void> {
  const db = await getDb();
  await db.execute("DELETE FROM transactions WHERE id=?", [id]);
}

// -- Accounts --

export async function getAccounts(
  profileId: string | null
): Promise<Account[]> {
  const db = await getDb();
  const rows = await db.select<any[]>(
    `SELECT * FROM accounts
     WHERE profile_id = ? OR (profile_id IS NULL AND ? IS NULL)
     ORDER BY order_index ASC`,
    [profileId, profileId]
  );
  return rows.map(mapAccount);
}

export async function insertAccount(a: Account): Promise<void> {
  const db = await getDb();
  await db.execute(
    `INSERT INTO accounts (id, name, type, color_hex, base_capital, category, user_tags, is_default, interest_rate, credit_limit, purchase_price, is_liquid, monthly_payment, due_date, min_payment, planned_payment, auto_pay_enabled, loan_term_months, is_fixed_term, order_index, profile_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [a.id, a.name, a.type, a.colorHex, a.baseCapital, a.category, a.userTags, a.isDefault ? 1 : 0, a.interestRate, a.creditLimit, a.purchasePrice, a.isLiquid ? 1 : 0, a.monthlyPayment, a.dueDate, a.minPayment, a.plannedPayment, a.autoPayEnabled ? 1 : 0, a.loanTermMonths, a.isFixedTerm ? 1 : 0, a.orderIndex, a.profileId]
  );
}

export async function deleteAccount(id: string): Promise<void> {
  const db = await getDb();
  await db.execute("DELETE FROM accounts WHERE id=?", [id]);
}

// -- User Categories --

export async function getCategories(
  profileId: string | null
): Promise<UserCategory[]> {
  const db = await getDb();
  const rows = await db.select<any[]>(
    `SELECT * FROM user_categories
     WHERE profile_id = ? OR (profile_id IS NULL AND ? IS NULL)
     ORDER BY name ASC`,
    [profileId, profileId]
  );
  return rows.map(mapCategory);
}

export async function insertCategory(c: UserCategory): Promise<void> {
  const db = await getDb();
  await db.execute(
    `INSERT INTO user_categories (id, name, emoji, is_expense, budget_limit, profile_id)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [c.id, c.name, c.emoji, c.isExpense ? 1 : 0, c.budgetLimit, c.profileId]
  );
}

// -- Recurring Items --

export async function getRecurringItems(
  profileId: string | null
): Promise<RecurringItem[]> {
  const db = await getDb();
  const rows = await db.select<any[]>(
    `SELECT * FROM recurring_items
     WHERE profile_id = ? OR (profile_id IS NULL AND ? IS NULL)
     ORDER BY renewal_date ASC`,
    [profileId, profileId]
  );
  return rows.map(mapRecurringItem);
}

// -- Savings Goals --

export async function getSavingsGoals(
  profileId: string | null
): Promise<SavingsGoal[]> {
  const db = await getDb();
  const rows = await db.select<any[]>(
    `SELECT * FROM savings_goals
     WHERE profile_id = ? OR (profile_id IS NULL AND ? IS NULL)
     ORDER BY name ASC`,
    [profileId, profileId]
  );
  return rows.map(mapSavingsGoal);
}

// -- Profiles --

export async function getProfiles(): Promise<UserProfile[]> {
  const db = await getDb();
  const rows = await db.select<any[]>(
    "SELECT * FROM user_profiles ORDER BY created_at ASC"
  );
  return rows.map(mapProfile);
}

export async function getActiveProfile(): Promise<UserProfile | null> {
  const db = await getDb();
  const rows = await db.select<any[]>(
    "SELECT * FROM user_profiles WHERE is_active = 1 LIMIT 1"
  );
  return rows.length > 0 ? mapProfile(rows[0]) : null;
}

export async function insertProfile(p: UserProfile): Promise<void> {
  const db = await getDb();
  await db.execute(
    `INSERT INTO user_profiles (id, name, profile_type, emoji, color_hex, is_active, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [p.id, p.name, p.profileType, p.emoji, p.colorHex, p.isActive ? 1 : 0, p.createdAt]
  );
}

// -- Settings --

export async function getSetting(key: string): Promise<string | null> {
  const db = await getDb();
  const rows = await db.select<{ value: string }[]>(
    "SELECT value FROM settings WHERE key = ?",
    [key]
  );
  return rows.length > 0 ? rows[0].value : null;
}

export async function setSetting(key: string, value: string): Promise<void> {
  const db = await getDb();
  await db.execute(
    "INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)",
    [key, value]
  );
}

// ============================================================
// Row Mappers (SQLite snake_case → TypeScript camelCase)
// ============================================================

function mapTransaction(row: any): Transaction {
  return {
    id: row.id,
    amount: row.amount,
    date: row.date,
    note: row.note,
    isExpense: !!row.is_expense,
    category: row.category,
    emoji: row.emoji,
    tags: row.tags,
    recurringId: row.recurring_id,
    accountId: row.account_id,
    profileId: row.profile_id,
  };
}

function mapAccount(row: any): Account {
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    colorHex: row.color_hex,
    baseCapital: row.base_capital,
    category: row.category,
    userTags: row.user_tags,
    isDefault: !!row.is_default,
    interestRate: row.interest_rate,
    creditLimit: row.credit_limit,
    purchasePrice: row.purchase_price,
    isLiquid: !!row.is_liquid,
    monthlyPayment: row.monthly_payment,
    dueDate: row.due_date,
    minPayment: row.min_payment,
    plannedPayment: row.planned_payment,
    autoPayEnabled: !!row.auto_pay_enabled,
    loanTermMonths: row.loan_term_months,
    isFixedTerm: !!row.is_fixed_term,
    orderIndex: row.order_index,
    profileId: row.profile_id,
  };
}

function mapCategory(row: any): UserCategory {
  return {
    id: row.id,
    name: row.name,
    emoji: row.emoji,
    isExpense: !!row.is_expense,
    budgetLimit: row.budget_limit,
    profileId: row.profile_id,
  };
}

function mapRecurringItem(row: any): RecurringItem {
  return {
    id: row.id,
    name: row.name,
    cost: row.cost,
    isExpense: !!row.is_expense,
    category: row.category,
    frequency: row.frequency,
    renewalDate: row.renewal_date,
    lastProcessedDate: row.last_processed_date,
    accountId: row.account_id,
    profileId: row.profile_id,
  };
}

function mapSavingsGoal(row: any): SavingsGoal {
  return {
    id: row.id,
    name: row.name,
    targetAmount: row.target_amount,
    currentAmount: row.current_amount,
    emoji: row.emoji,
    deadline: row.deadline,
    profileId: row.profile_id,
  };
}

function mapProfile(row: any): UserProfile {
  return {
    id: row.id,
    name: row.name,
    profileType: row.profile_type,
    emoji: row.emoji,
    colorHex: row.color_hex,
    isActive: !!row.is_active,
    createdAt: row.created_at,
  };
}
