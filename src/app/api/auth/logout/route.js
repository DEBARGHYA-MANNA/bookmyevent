import { cookies } from "next/headers";
import { COOKIE } from "@/lib/server/auth";
import { assertSameOriginForCookieAuth, toErrorResponse } from "@/lib/server/api";

export const dynamic = "force-dynamic";

/** POST /api/auth/logout — clears the session cookie (no DB needed). */
export async function POST(req) {
  try {
    assertSameOriginForCookieAuth(req);
  } catch (err) {
    return toErrorResponse(err);
  }
  const store = await cookies();
  store.delete(COOKIE);
  return Response.json({ success: true, data: { loggedOut: true } });
}
