import { cookies } from "next/headers";
import User from "@/models/user.model";
import { badRequest, conflict, created, handler, readJson } from "@/lib/server/api";
import {
  COOKIE,
  cookieOptions,
  hashPassword,
  signToken,
} from "@/lib/server/auth";
import { userDTO } from "@/lib/server/serialize";

export const dynamic = "force-dynamic";

/** POST /api/auth/register  { role, name, email, password, phone } */
export const POST = handler(async (req) => {
  const { role = "vendor", name, email, password, phone = "" } = await readJson(req);

  if (!["vendor", "organizer"].includes(role))
    throw badRequest("Role must be 'vendor' or 'organizer'");
  if (!name?.trim()) throw badRequest("Name is required");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email || ""))
    throw badRequest("A valid email is required");
  if (!password || password.length < 8)
    throw badRequest("Password must be at least 8 characters");

  if (await User.exists({ email: email.toLowerCase() }))
    throw conflict("An account with that email already exists");

  const user = await User.create({
    role,
    name: name.trim(),
    email,
    phone,
    passwordHash: await hashPassword(password),
  });

  const store = await cookies();
  store.set(COOKIE, signToken(user), cookieOptions);

  return created({ user: userDTO(user) });
});
