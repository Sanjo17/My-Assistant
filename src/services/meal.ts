import { getDb, persist } from "@/lib/db";

export type MealType = "breakfast" | "lunch" | "dinner" | "snack";

export type Meal = {
  id: string;
  name: string;
  mealType: MealType;
  date: string; // YYYY-MM-DD
  time?: string; // HH:mm
  calories?: number;
  note?: string;
  createdAt: string;
  updatedAt: string;
};

export type MealInput = {
  name: string;
  mealType: MealType;
  date: string;
  time?: string;
  calories?: number;
  note?: string;
};

export const MEAL_TYPES: { label: string; value: MealType }[] = [
  { label: "Breakfast", value: "breakfast" },
  { label: "Lunch", value: "lunch" },
  { label: "Dinner", value: "dinner" },
  { label: "Snack", value: "snack" },
];

const MEAL_TYPE_ORDER: Record<MealType, number> = {
  breakfast: 0,
  lunch: 1,
  dinner: 2,
  snack: 3,
};

type MealRow = Omit<Meal, "time" | "calories" | "note"> & {
  time: string | null;
  calories: number | null;
  note: string | null;
};

function mapRow(row: MealRow): Meal {
  return {
    ...row,
    time: row.time ?? undefined,
    calories: row.calories ?? undefined,
    note: row.note ?? undefined,
  };
}

// Breakfast -> lunch -> dinner -> snack, then by time within a meal type
// (meals with no time go last), then by when they were logged.
export function compareMeals(a: Meal, b: Meal): number {
  const byType = MEAL_TYPE_ORDER[a.mealType] - MEAL_TYPE_ORDER[b.mealType];
  if (byType !== 0) return byType;

  if (a.time && b.time && a.time !== b.time) return a.time.localeCompare(b.time);
  if (a.time && !b.time) return -1;
  if (!a.time && b.time) return 1;

  return a.createdAt.localeCompare(b.createdAt);
}

// A sensible meal type to pre-select based on the time of day.
export function guessMealType(date: Date = new Date()): MealType {
  const hour = date.getHours();

  if (hour >= 5 && hour < 11) return "breakfast";
  if (hour >= 11 && hour < 16) return "lunch";
  if (hour >= 18 && hour < 23) return "dinner";

  return "snack";
}

export async function getMealsInRange(
  fromDate: string,
  toDate: string,
): Promise<Meal[]> {
  const db = await getDb();

  const { values } = await db.query(
    "SELECT * FROM meals WHERE date BETWEEN ? AND ?",
    [fromDate, toDate],
  );

  return ((values ?? []) as MealRow[]).map(mapRow).sort(compareMeals);
}

export async function getMealsByDate(date: string): Promise<Meal[]> {
  return getMealsInRange(date, date);
}

export async function getMealById(id: string): Promise<Meal | undefined> {
  const db = await getDb();

  const { values } = await db.query("SELECT * FROM meals WHERE id = ?", [id]);
  const row = (values ?? [])[0] as MealRow | undefined;

  return row ? mapRow(row) : undefined;
}

export async function addMeal(input: MealInput): Promise<Meal> {
  const db = await getDb();
  const now = new Date().toISOString();

  const meal: Meal = {
    id: crypto.randomUUID(),
    ...input,
    createdAt: now,
    updatedAt: now,
  };

  await db.run(
    `INSERT INTO meals
      (id, name, mealType, date, time, calories, note, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      meal.id,
      meal.name,
      meal.mealType,
      meal.date,
      meal.time ?? null,
      meal.calories ?? null,
      meal.note ?? null,
      meal.createdAt,
      meal.updatedAt,
    ],
  );

  await persist();

  return meal;
}

export async function updateMeal(
  id: string,
  input: Partial<MealInput>,
): Promise<Meal | undefined> {
  const existing = await getMealById(id);

  if (!existing) {
    return undefined;
  }

  const updated: Meal = {
    ...existing,
    ...input,
    updatedAt: new Date().toISOString(),
  };

  const db = await getDb();

  await db.run(
    `UPDATE meals
     SET name = ?, mealType = ?, date = ?, time = ?, calories = ?, note = ?, updatedAt = ?
     WHERE id = ?`,
    [
      updated.name,
      updated.mealType,
      updated.date,
      updated.time ?? null,
      updated.calories ?? null,
      updated.note ?? null,
      updated.updatedAt,
      id,
    ],
  );

  await persist();

  return updated;
}

export async function deleteMeal(id: string): Promise<boolean> {
  const db = await getDb();

  const { changes } = await db.run("DELETE FROM meals WHERE id = ?", [id]);

  await persist();

  return (changes?.changes ?? 0) > 0;
}
