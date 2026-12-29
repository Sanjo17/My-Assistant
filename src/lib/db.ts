import { Capacitor } from "@capacitor/core";
import {
  CapacitorSQLite,
  SQLiteConnection,
  SQLiteDBConnection,
} from "@capacitor-community/sqlite";

const DB_NAME = "myassistant";
const DB_VERSION = 1;

// Table creation only. CREATE INDEX statements live in SCHEMA_INDEXES,
// run separately AFTER migrateColumns - an index on a column that a
// pre-existing table doesn't have yet fails immediately, even though
// CREATE TABLE IF NOT EXISTS silently no-ops for that same table.
const SCHEMA_TABLES = `
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT,
    photo TEXT,
    currency TEXT NOT NULL,
    openingBalance REAL NOT NULL,
    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS transactions (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    amount REAL NOT NULL,
    type TEXT NOT NULL,
    categoryId TEXT NOT NULL,
    note TEXT,
    date TEXT NOT NULL,
    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS reminders (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    type TEXT NOT NULL DEFAULT 'general',
    recurrenceType TEXT NOT NULL DEFAULT 'none',
    recurrenceDays TEXT,
    recurrenceDayOfMonth INTEGER,
    recurrenceMonth INTEGER,
    dueDate TEXT,
    dueTime TEXT,
    reminderMinutesBefore INTEGER,
    completed INTEGER NOT NULL DEFAULT 0,
    priority TEXT NOT NULL DEFAULT 'medium',
    transactionId TEXT,
    habitId TEXT,
    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS reminder_completions (
    id TEXT PRIMARY KEY,
    reminderId TEXT NOT NULL,
    date TEXT NOT NULL,
    completedAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS meals (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    mealType TEXT NOT NULL,
    date TEXT NOT NULL,
    time TEXT,
    calories INTEGER,
    note TEXT,
    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS vehicles (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    make TEXT,
    model TEXT,
    year INTEGER,
    registrationNumber TEXT,
    fuelType TEXT,
    odometer INTEGER,
    notes TEXT,
    photo TEXT,
    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS vehicle_documents (
    id TEXT PRIMARY KEY,
    vehicleId TEXT NOT NULL,
    docType TEXT NOT NULL,
    title TEXT,
    number TEXT,
    issueDate TEXT,
    expiryDate TEXT,
    link TEXT,
    note TEXT,
    remindDaysBefore INTEGER,
    reminderId TEXT,
    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS vehicle_services (
    id TEXT PRIMARY KEY,
    vehicleId TEXT NOT NULL,
    title TEXT NOT NULL,
    serviceDate TEXT NOT NULL,
    odometer INTEGER,
    cost REAL,
    workshop TEXT,
    note TEXT,
    nextServiceDate TEXT,
    nextServiceOdometer INTEGER,
    reminderId TEXT,
    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS vehicle_links (
    id TEXT PRIMARY KEY,
    vehicleId TEXT NOT NULL,
    title TEXT NOT NULL,
    url TEXT NOT NULL,
    createdAt TEXT NOT NULL
  );
`;

const SCHEMA_INDEXES = `
  CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date);

  CREATE INDEX IF NOT EXISTS idx_reminders_dueDate ON reminders(dueDate);
  CREATE INDEX IF NOT EXISTS idx_reminders_completed ON reminders(completed);
  CREATE INDEX IF NOT EXISTS idx_reminders_recurrenceType ON reminders(recurrenceType);

  CREATE UNIQUE INDEX IF NOT EXISTS idx_reminder_completions_unique ON reminder_completions(reminderId, date);
  CREATE INDEX IF NOT EXISTS idx_reminder_completions_date ON reminder_completions(date);

  CREATE INDEX IF NOT EXISTS idx_meals_date ON meals(date);

  CREATE INDEX IF NOT EXISTS idx_vehicle_documents_vehicleId ON vehicle_documents(vehicleId);
  CREATE INDEX IF NOT EXISTS idx_vehicle_documents_expiryDate ON vehicle_documents(expiryDate);
  CREATE INDEX IF NOT EXISTS idx_vehicle_services_vehicleId ON vehicle_services(vehicleId);
  CREATE INDEX IF NOT EXISTS idx_vehicle_links_vehicleId ON vehicle_links(vehicleId);
`;

// CREATE TABLE IF NOT EXISTS is a no-op on a table that already exists,
// so a table gaining new columns after it first shipped needs those
// columns added explicitly for anyone who already has the old table.
// taskType/categoryId are kept here for installs from before the
// task -> reminder rename; they're no longer read or written by the
// app, but dropping columns from SQLite is more trouble than it's worth.
const REMINDER_COLUMNS: Record<string, string> = {
  dueTime: "TEXT",
  reminderMinutesBefore: "INTEGER",
  taskType: "TEXT NOT NULL DEFAULT 'milestone'",
  recurrenceType: "TEXT NOT NULL DEFAULT 'none'",
  recurrenceDays: "TEXT",
  categoryId: "TEXT",
  type: "TEXT NOT NULL DEFAULT 'general'",
  recurrenceDayOfMonth: "INTEGER",
  recurrenceMonth: "INTEGER",
};

// Added after the garage first shipped.
const VEHICLE_COLUMNS: Record<string, string> = {
  photo: "TEXT",
};

const USER_COLUMNS: Record<string, string> = {
  photo: "TEXT",
};

async function migrateColumns(
  db: SQLiteDBConnection,
  table: string,
  columns: Record<string, string>,
): Promise<void> {
  const { values } = await db.query(
    `PRAGMA table_info(${table})`,
  );

  const existing = new Set(
    (values ?? []).map((column: { name: string }) => column.name),
  );

  for (const [column, type] of Object.entries(columns)) {
    if (!existing.has(column)) {
      await db.execute(
        `ALTER TABLE ${table} ADD COLUMN ${column} ${type};`,
      );
    }
  }
}

async function tableExists(
  db: SQLiteDBConnection,
  name: string,
): Promise<boolean> {
  const { values } = await db.query(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?",
    [name],
  );

  return (values ?? []).length > 0;
}

// The task module was renamed to "reminders". Existing installs still
// have the old table/column names on disk - rename them in place so
// nobody's data disappears. Each check is idempotent: once renamed,
// the old name no longer exists and this is a no-op on every later launch.
async function renameLegacyTaskTables(
  db: SQLiteDBConnection,
): Promise<void> {
  if (
    (await tableExists(db, "tasks")) &&
    !(await tableExists(db, "reminders"))
  ) {
    await db.execute("ALTER TABLE tasks RENAME TO reminders;");
  }

  if (
    (await tableExists(db, "task_completions")) &&
    !(await tableExists(db, "reminder_completions"))
  ) {
    await db.execute(
      "ALTER TABLE task_completions RENAME TO reminder_completions;",
    );
  }

  if (await tableExists(db, "reminder_completions")) {
    const { values } = await db.query(
      "PRAGMA table_info(reminder_completions)",
    );
    const columns = new Set(
      (values ?? []).map((column: { name: string }) => column.name),
    );

    if (columns.has("taskId") && !columns.has("reminderId")) {
      await db.execute(
        "ALTER TABLE reminder_completions RENAME COLUMN taskId TO reminderId;",
      );
    }
  }
}

// One-time data fixup for rows carrying the old taskType/categoryId split:
// a "milestone" task had no recurrenceType at all, which is now expressed
// as recurrenceType = 'none' (the single source of truth for recurrence).
async function backfillReminderRecurrence(
  db: SQLiteDBConnection,
): Promise<void> {
  await db.execute(
    `UPDATE reminders SET recurrenceType = 'none'
     WHERE taskType = 'milestone' AND (recurrenceType IS NULL OR recurrenceType = '');`,
  );

  await db.execute(
    `UPDATE reminders SET recurrenceType = 'daily'
     WHERE taskType = 'daily' AND (recurrenceType IS NULL OR recurrenceType = '');`,
  );
}

let sqlite: SQLiteConnection | null = null;
let connectionPromise: Promise<SQLiteDBConnection> | null = null;

async function initWebEnvironment(): Promise<void> {
  const { defineCustomElements } = await import("jeep-sqlite/loader");

  await defineCustomElements(window);

  if (!document.querySelector("jeep-sqlite")) {
    document.body.appendChild(document.createElement("jeep-sqlite"));
  }

  await customElements.whenDefined("jeep-sqlite");
}

async function connect(): Promise<SQLiteDBConnection> {
  sqlite = new SQLiteConnection(CapacitorSQLite);

  if (Capacitor.getPlatform() === "web") {
    await initWebEnvironment();
    await sqlite.initWebStore();
  }

  const { result: isConn } = await sqlite.isConnection(DB_NAME, false);

  const db = isConn
    ? await sqlite.retrieveConnection(DB_NAME, false)
    : await sqlite.createConnection(
        DB_NAME,
        false,
        "no-encryption",
        DB_VERSION,
        false,
      );

  await db.open();
  await renameLegacyTaskTables(db);
  await db.execute(SCHEMA_TABLES);
  await migrateColumns(db, "reminders", REMINDER_COLUMNS);
  await migrateColumns(db, "users", USER_COLUMNS);
  await migrateColumns(db, "vehicles", VEHICLE_COLUMNS);
  await backfillReminderRecurrence(db);
  await db.execute(SCHEMA_INDEXES);
  await persist();

  return db;
}

export function getDb(): Promise<SQLiteDBConnection> {
  if (!connectionPromise) {
    connectionPromise = connect();
  }

  return connectionPromise;
}

export async function persist(): Promise<void> {
  if (Capacitor.getPlatform() === "web" && sqlite) {
    await sqlite.saveToStore(DB_NAME);
  }
}
