import mongoose from "mongoose";

/**
 * Cached Mongoose connection.
 *
 * Next.js hot-reloads modules in dev and runs route handlers in a long-lived
 * Node process in production, so the connection promise is memoized on
 * `globalThis` to guarantee exactly one pool per process.
 */

const MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/bookmyevent";

const cache = (globalThis.__bookmyeventMongoose ??= {
  conn: null,
  promise: null,
});

mongoose.set("strictQuery", true);

export async function connectDB() {
  if (cache.conn) return cache.conn;

  if (!cache.promise) {
    if (!process.env.MONGODB_URI && !cache.warned) {
      cache.warned = true;
      console.error(
        "[db] MONGODB_URI is not set — falling back to mongodb://127.0.0.1:27017/bookmyevent. " +
          "On Vercel set MONGODB_URI (Atlas) in project env vars, then run `npm run seed`."
      );
    }
    cache.promise = mongoose
      .connect(MONGODB_URI, {
        bufferCommands: false,
        serverSelectionTimeoutMS: 5000,
        maxPoolSize: 10,
      })
      .then((m) => m.connection);
  }

  try {
    cache.conn = await cache.promise;
  } catch (err) {
    cache.promise = null; // allow a retry on the next request
    throw err;
  }
  return cache.conn;
}

/** 1 = connected. Used by /api/health without forcing a connection attempt. */
export const readyState = () => mongoose.connection.readyState;

/**
 * Run `fn` inside a transaction when the deployment supports them
 * (replica set / Atlas), otherwise run it plain.
 *
 * Correctness does not depend on transactions: the unique compound index on
 * `bookings { event, stallId }` is the real guard against double-booking.
 * Transactions simply make the multi-document write atomic where available.
 */
export async function withTransaction(fn) {
  const conn = await connectDB();
  let session;
  try {
    session = await conn.startSession();
  } catch {
    return fn(null);
  }

  try {
    let result;
    await session.withTransaction(async () => {
      result = await fn(session);
    });
    return result;
  } catch (err) {
    const unsupported =
      err?.code === 20 ||
      /Transaction numbers|replica set|not supported/i.test(err?.message || "");
    if (unsupported) return fn(null);
    throw err;
  } finally {
    await session.endSession().catch(() => {});
  }
}

export { mongoose };
