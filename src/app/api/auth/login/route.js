import { cookies } from "next/headers";
import User from "@/models/user.model";
import { handler, ok, readJson, unauthorized } from "@/lib/server/api";
import {
  COOKIE,
  cookieOptions,
  signToken,
  verifyPassword,
} from "@/lib/server/auth";
import { userDTO } from "@/lib/server/serialize";

export const dynamic = "force-dynamic";

/** POST /api/auth/login  { email, password } */
export const POST = handler(async (req) => {
  const { email, password } = await readJson(req);

  const user = await User.findOne({ email: String(email || "").toLowerCase() }).select(
    "+passwordHash"
  );
  if (!user) throw unauthorized("Invalid email or password");

  const valid = await verifyPassword(String(password || ""), user.passwordHash);
  if (!valid) throw unauthorized("Invalid email or password");

  const token = signToken(user);
  const store = await cookies();
  store.set(COOKIE, token, cookieOptions);

  return ok({ user: userDTO(user), token });
});
