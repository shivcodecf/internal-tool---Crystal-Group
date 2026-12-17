import { supabase } from "./supabase";

export type UserRole = "manager" | "employee";

export interface AppUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

const STORAGE_KEY = "crystal_people_user";
const DEMO_PASSWORD = "Crystal@123";

export async function loginDemoUser(
  email: string,
  password: string
): Promise<AppUser> {

  if (password !== DEMO_PASSWORD) {
    throw new Error("Invalid email or password");
  }

  const { data: user, error } = await supabase
    .from("users")
    .select("id, name, email, role_id, is_active")
    .eq("email", email.trim().toLowerCase())
    .maybeSingle();

  if (error) throw new Error(error.message);

  if (!user) {
    throw new Error("User not found");
  }

  if (!user.is_active) {
    throw new Error("Your account is inactive");
  }

  const { data: role, error: roleError } = await supabase
    .from("roles")
    .select("name")
    .eq("id", user.role_id)
    .single();

  if (roleError) throw new Error(roleError.message);

  if (role.name !== "manager" && role.name !== "employee") {
    throw new Error("Invalid user role");
  }

  const appUser: AppUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: role.name,
  };

  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(appUser)
  );

  return appUser;
}

export function getStoredUser(): AppUser | null {
  const stored = localStorage.getItem(STORAGE_KEY);

  if (!stored) return null;

  try {
    return JSON.parse(stored) as AppUser;
  } catch {
    localStorage.removeItem(STORAGE_KEY);
    return null;
  }
}

export function logoutDemoUser(): void {
  localStorage.removeItem(STORAGE_KEY);
}