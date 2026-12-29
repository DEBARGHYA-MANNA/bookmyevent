import { cookies } from "next/headers";
import User from "@/models/user.model";
import {
  ApiError,
  badRequest,
  conflict,
  created,
  handler,
  readJson,
} from "@/lib/server/api";
import { COOKIE, cookieOptions, hashPassword, signToken } from "@/lib/server/auth";
import { clientIp, rateLimit } from "@/lib/server/rateLimit";
import { userDTO } from "@/lib/server/serialize";

export const dynamic = "force-dynamic";

/** POST /api/auth/register  { role, name, email, password, phone } */
export const POST = handler(async (req) => {
  const limit = rateLimit(`register:${clientIp(req)}`, { max: 10 });
  if (!limit.allowed)
    throw new ApiError(
      429,
      `Too many sign-up attempts. Try again in ${limit.retryAfter} seconds.`
    );

  const body = await readJson(req);
  const role = body.role || "vendor";
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const phone = typeof body.phone === "string" ? body.phone.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";

  // Self-registration can never mint an admin — that role is seeded/assigned.
  if (!["vendor", "organizer"].includes(role))
    throw badRequest("Role must be 'vendor' or 'organizer'");
  if (!name) throw badRequest("Name is required");
  if (!/^[^\\s@]+@[^\\s@]+\.[^\\s@]+$/.test(email))
    throw badRequest("A valid email is required");
  if (password.length < 10 || password.length > 128)
    throw badRequest("Password must be 10–128 characters");
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password))
    throw badRequest("Password needs at least one letter and one number");

  if (await User.exists({ email }))
    throw conflict("An account with that email already exists");

  const user = await User.create({
    role,
    name,
    email,
    phone,
    passwordHash: await hashPassword(password), // Argon2id
  });

  const store = await cookies();
  store.set(COOKIE, signToken(user), cookieOptions);

  return created({ user: userDTO(user) });
});
