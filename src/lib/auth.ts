import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { db } from "./db";
import { Role } from "@prisma/client";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
}

const SESSION_COOKIE_NAME = "hikma_session";

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function setSessionCookie(user: SessionUser) {
  const cookieStore = await cookies();
  const sessionData = JSON.stringify(user);
  const encoded = Buffer.from(sessionData).toString("base64");
  
  cookieStore.set(SESSION_COOKIE_NAME, encoded, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  try {
    const cookieStore = await cookies();
    const cookie = cookieStore.get(SESSION_COOKIE_NAME);
    if (!cookie?.value) return null;

    const decoded = Buffer.from(cookie.value, "base64").toString("utf-8");
    const user: SessionUser = JSON.parse(decoded);
    return user;
  } catch (error) {
    return null;
  }
}
