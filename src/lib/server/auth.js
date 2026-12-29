import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import User from "@/models/user.model";
import { forbidden, unauthorized } from "@/lib/server/api";

const SECRET = process.env.JWT_SECRET || "bookmyevent-dev-secret-change-me";
const EXPIRES_IN = process.env.JWT_EXPIRES_IN || "7d";
export const COOKIE = "bme_token";

// Argon2id hashing lives in passwords.js (legacy bcrypt hashes verify there
// too and are upgraded on login). Re-exported for existing callers (seed).
export { hashPassword, verifyPassword } from "@/lib/server/passwords";

export const signToken = (user) =>
  jwt.sign({ sub: String(user._id), role: user.role }, SECRET, {
    expiresIn: EXPIRES_IN,
  });

export const cookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 60 * 60 * 24 * 7,
};

/** Reads the JWT from the cookie or an Authorization header. */
async function readToken(req) {
  const header = req?.headers?.get?.("authorization");
  if (header?.startsWith("Bearer ")) return header.slice(7).trim();
  const store = await cookies();
  return store.get(COOKIE)?.value || null;
}

/** Current user, or null when signed out / token invalid. */
export async function currentUser(req) {
  const token = await readToken(req);
  if (!token) return null;
  try {
    // Pin the algorithm so a token can never downgrade to alg=none / HS512.
    const { sub } = jwt.verify(token, SECRET, { algorithms: ["HS256"] });
    return await User.findById(sub).select("-passwordHash").lean();
  } catch {
    return null;
  }
}

/** Current user or 401. */
export async function requireUser(req) {
  const user = await currentUser(req);
  if (!user) throw unauthorized();
  return user;
}

/** Current user with one of `roles`, else 401/403. */
export async function requireRole(req, ...roles) {
  const user = await requireUser(req);
  if (!roles.includes(user.role))
    throw forbidden(`This action requires the ${roles.join(" or ")} role`);
  return user;
}
