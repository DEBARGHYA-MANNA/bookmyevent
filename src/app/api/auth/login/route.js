import { cookies } from "next/headers";
import User from "@/models/user.model";
import { ApiError, handler, ok, readJson, unauthorized } from "@/lib/server/api";
import { COOKIE, cookieOptions, signToken, verifyPassword } from "@/lib/server/auth";
import { DUMMY_HASH, hashPassword, needsRehash } from "@/lib/server/passwords";
import { clientIp, rateLimit } from "@/lib/server/rateLimit";
import { userDTO } from "@/lib/server/serialize";

export const dynamic = "force-dynamic";

/** POST /api/auth/login  { email, password } → httpOnly cookie + { user, token } */
export const POST = handler(async (req) => {
  const limit = rateLimit(`login:${clientIp(req)}`, { max: 10 });
  if (!limit.allowed)
    throw new ApiError(
      429,
      `Too many sign-in attempts. Try again in ${limit.retryAfter} seconds.`
    );

  const { email, password } = await readJson(req);
  const plain = String(password || "");

  const user = await User.findOne({
    email: String(email || "").trim().toLowerCase(),
  }).select("+passwordHash");

  if (!user) {
    // Burn the same hashing time as a real check so responses don't reveal
    // whether the email exists.
    await verifyPassword(plain, DUMMY_HASH);
    throw unauthorized("Invalid email or password");
  }

  const valid = await verifyPassword(plain, user.passwordHash);
  if (!valid) throw unauthorized("Invalid email or password");

  // Transparent migration: upgrade legacy bcrypt hashes to Argon2id now that
  // the user has proven knowledge of the password.
  if (needsRehash(user.passwordHash)) {
    try {
      await User.updateOne(
        { _id: user._id },
        { $set: { passwordHash: await hashPassword(plain) } }
      );
    } catch {
      /* non-fatal — next successful login will retry the upgrade */
    }
  }

  const token = signToken(user);
  const store = await cookies();
  store.set(COOKIE, token, cookieOptions);

  return ok({ user: userDTO(user), token });
});
