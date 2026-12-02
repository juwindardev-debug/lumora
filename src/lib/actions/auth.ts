"use server";

import { AuthError } from "next-auth";
import { eq } from "drizzle-orm";
import { signIn, signOut } from "@/lib/auth";
import { hashPassword } from "@/lib/auth/password";
import { homeForRole } from "@/lib/auth/permissions";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { loginSchema, registerSchema } from "@/lib/validators/auth";
import { logAudit } from "@/lib/services/audit";
import type { ActionResult } from "./types";

export async function loginAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Input tidak valid." };

  // Resolve the role up-front so we can send the user to the right home.
  const [user] = await db
    .select({ role: users.role })
    .from(users)
    .where(eq(users.email, parsed.data.email.trim().toLowerCase()))
    .limit(1);

  try {
    await signIn("credentials", {
      email: parsed.data.email,
      password: parsed.data.password,
      redirectTo: homeForRole(user?.role ?? "customer"),
    });
  } catch (error) {
    if (error instanceof AuthError) return { error: "Email atau password salah." };
    throw error; // NEXT_REDIRECT — expected on success
  }
  return undefined;
}

export async function registerAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = registerSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Input tidak valid." };

  const email = parsed.data.email.trim().toLowerCase();

  const [existing] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);
  if (existing) return { error: "Email sudah terdaftar. Silakan masuk." };

  const passwordHash = await hashPassword(parsed.data.password);
  const [created] = await db
    .insert(users)
    .values({ email, name: parsed.data.name, passwordHash, role: "customer" })
    .returning({ id: users.id });

  await logAudit({ actorId: created.id, action: "user.registered", entityType: "user", entityId: created.id });

  // Auto sign-in after registration.
  try {
    await signIn("credentials", {
      email,
      password: parsed.data.password,
      redirectTo: "/account/orders",
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return { success: "Akun dibuat. Silakan masuk." };
    }
    throw error; // NEXT_REDIRECT
  }
  return undefined;
}

export async function logoutAction(): Promise<void> {
  await signOut({ redirectTo: "/" });
}
