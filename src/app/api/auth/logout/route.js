import { cookies } from "next/headers";
import { COOKIE } from "@/lib/server/auth";

export const dynamic = "force-dynamic";

/** POST /api/auth/logout */
export async function POST() {
  const store = await cookies();
  store.delete(COOKIE);
  return Response.json({ success: true, data: { loggedOut: true } });
}
