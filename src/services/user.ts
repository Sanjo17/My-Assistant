import { Preferences } from "@capacitor/preferences";

const STORAGE_KEY = "user";

export type User = {
  id: string;
  name: string;
  email?: string;
  currency: string;
  openingBalance: number;
  createdAt: string;
  updatedAt: string;
};

export type UserInput = {
  name: string;
  email?: string;
  currency: string;
  openingBalance?: number;
};

async function readUser(): Promise<User | null> {
  const { value } = await Preferences.get({
    key: STORAGE_KEY,
  });

  return value ? (JSON.parse(value) as User) : null;
}

async function writeUser(user: User): Promise<void> {
  await Preferences.set({
    key: STORAGE_KEY,
    value: JSON.stringify(user),
  });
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
  await Preferences.remove({
    key: STORAGE_KEY,
  });
}

export async function hasUser(): Promise<boolean> { 
  const user = await readUser();

  return user !== null;
}