import bcrypt from "bcrypt";
import { prisma } from "../lib/prisma.js";
import { HttpError, isUniqueViolation } from "../lib/errors.js";
import { signToken } from "../middleware/auth.js";
import { logActivity } from "./activityService.js";
import { z } from "zod";

export const signupSchema = z.object({
  email: z.string().email().max(120),
  // Contract: "name". Also accept legacy username/displayName.
  name: z.string().trim().min(1).max(40).optional(),
  username: z.string().trim().min(3).max(24).regex(/^[a-zA-Z0-9_]+$/, "Username may only contain letters, numbers and underscores").optional(),
  password: z.string().min(8).max(72),
  displayName: z.string().trim().min(1).max(40).optional(),
  favoriteTeam: z.string().max(8).optional(),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function signup(input: z.infer<typeof signupSchema>) {
  const passwordHash = await bcrypt.hash(input.password, 10);
  const displayName = input.displayName ?? input.name ?? input.email.split("@")[0];
  // Derive a unique-ish username when the client doesn't supply one.
  let username = input.username;
  if (!username) {
    const base = displayName.toLowerCase().replace(/[^a-z0-9_]/g, "_").replace(/^_+|_+$/g, "").slice(0, 20) || "fan";
    username = `${base}_${Math.random().toString(36).slice(2, 7)}`;
  }
  try {
    const user = await prisma.user.create({
      data: {
        email: input.email.toLowerCase(),
        username,
        passwordHash,
        displayName,
        favoriteTeam: input.favoriteTeam ?? null,
      },
    });
    logActivity({ userId: user.id, type: "signup" });
    return { token: signToken(user), user: publicUser(user) };
  } catch (error) {
    if (isUniqueViolation(error)) throw new HttpError(409, "Email or username is already taken");
    throw error;
  }
}

export async function login(input: z.infer<typeof loginSchema>) {
  const user = await prisma.user.findUnique({ where: { email: input.email.toLowerCase() } });
  if (!user) throw new HttpError(401, "Invalid email or password");
  const ok = await bcrypt.compare(input.password, user.passwordHash);
  if (!ok) throw new HttpError(401, "Invalid email or password");
  logActivity({ userId: user.id, type: "login" });
  return { token: signToken(user), user: publicUser(user) };
}

export async function me(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new HttpError(404, "User not found");
  return publicUser(user);
}

export async function updateProfile(userId: string, data: { displayName?: string; favoriteTeam?: string | null }) {
  const user = await prisma.user.update({
    where: { id: userId },
    data: {
      ...(data.displayName !== undefined ? { displayName: data.displayName } : {}),
      ...(data.favoriteTeam !== undefined ? { favoriteTeam: data.favoriteTeam } : {}),
    },
  });
  return publicUser(user);
}

function publicUser(user: { id: string; email: string; username: string; displayName: string; favoriteTeam: string | null; role: string; createdAt: Date }) {
  return {
    id: user.id,
    email: user.email,
    name: user.displayName,
    username: user.username,
    displayName: user.displayName,
    favoriteTeam: user.favoriteTeam,
    role: user.role,
    createdAt: user.createdAt,
  };
}
