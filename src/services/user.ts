import { getDb, persist } from "@/lib/db";

export type User = {
  id: string;
  name: string;
  email?: string;
  photo?: string;
  currency: string;
  openingBalance: number;
  createdAt: string;
  updatedAt: string;
};

export type UserInput = {
  name: string;
  email?: string;
  photo?: string;
  currency: string;
  openingBalance?: number;
};

async function readUser(): Promise<User | null> {
  const db = await getDb();

  const { values } = await db.query(
    "SELECT * FROM users LIMIT 1",
  );

  return ((values ?? [])[0] as User) ?? null;
}

async function writeUser(user: User): Promise<void> {
  const db = await getDb();

  await db.run(
    `INSERT INTO users (id, name, email, photo, currency, openingBalance, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       name = excluded.name,
       email = excluded.email,
       photo = excluded.photo,
       currency = excluded.currency,
       openingBalance = excluded.openingBalance,
       updatedAt = excluded.updatedAt`,
    [
      user.id,
      user.name,
      user.email ?? null,
      user.photo ?? null,
      user.currency,
      user.openingBalance,
      user.createdAt,
      user.updatedAt,
    ],
  );

  await persist();
}

export async function getUser(): Promise<User | null> {
  return readUser();
}

export async function createUser(
  input: UserInput,
): Promise<User> {
  const existingUser = await readUser();

  if (existingUser) {
    return existingUser;
  }

  const now = new Date().toISOString();

  const user: User = {
    id: crypto.randomUUID(),
    name: input.name,
    email: input.email,
    photo: input.photo,
    currency: input.currency,
    openingBalance: input.openingBalance ?? 0,
    createdAt: now,
    updatedAt: now,
  };

  await writeUser(user);

  return user;
}

export async function updateUser(
  input: Partial<UserInput>,
): Promise<User | null> {
  const existingUser = await readUser();

  if (!existingUser) {
    return null;
  }

  const updatedUser: User = {
    ...existingUser,
    ...input,
    updatedAt: new Date().toISOString(),
  };

  await writeUser(updatedUser);

  return updatedUser;
}

export async function deleteUser(): Promise<void> {
  const db = await getDb();

  await db.execute("DELETE FROM users;");

  await persist();
}

export async function hasUser(): Promise<boolean> { 
  const user = await readUser();

  return user !== null;
}