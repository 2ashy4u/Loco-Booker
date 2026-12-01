import "server-only";
import type { AccountBackend } from "./backend";

/*
 * Postgres implementation (ACCOUNT_BACKEND=postgres). Not built yet: each method lists
 * the query it needs against db/schema.sql. See docs/accounts-backend-plan.md.
 *
 * Suggested client: `@neondatabase/serverless` (Vercel Marketplace "Neon"), e.g.
 *   import { neon } from "@neondatabase/serverless";
 *   const sql = neon(process.env.DATABASE_URL!);
 * Password hashing: `@node-rs/argon2` (argon2id) for new hashes.
 */

const todo = (what: string): never => {
  throw new Error(`postgres-backend: ${what} is not implemented yet`);
};

export const postgresBackend: AccountBackend = {
  // SELECT * FROM customers WHERE lower(email) = lower($1) AND password_hash IS NOT NULL
  // -> verify with argon2.verify(); on success UPDATE customers SET last_login_at = now().
  // Also record failures in login_attempts and refuse after 5 per 15 min per email/IP.
  authenticate: async () => todo("authenticate"),

  // SELECT c.*, to_jsonb(b) AS billing, to_jsonb(s) AS shipping FROM customers c
  // LEFT JOIN addresses b ON b.customer_id = c.id AND b.type = 'billing'
  // LEFT JOIN addresses s ON s.customer_id = c.id AND s.type = 'shipping' WHERE c.id = $1
  getCustomer: async () => todo("getCustomer"),

  // SELECT id, number, created_at, status, total, currency, item_count FROM orders
  // WHERE customer_id = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3  (+ COUNT(*) for totalPages)
  listOrders: async () => todo("listOrders"),

  // SELECT ... FROM orders WHERE id = $2 AND customer_id = $1   <- customer filter prevents IDOR
  // + SELECT * FROM order_items WHERE order_id = $2 ORDER BY position
  getOrder: async () => todo("getOrder"),

  // The old store sold no downloadable products; return [] unless that changes.
  listDownloads: async () => [],

  // INSERT INTO addresses (customer_id, type, ...) VALUES (...)
  // ON CONFLICT (customer_id, type) DO UPDATE SET ... , updated_at = now()
  updateAddress: async () => todo("updateAddress"),

  // UPDATE customers SET first_name, last_name, display_name, email WHERE id = $1
  // (email must stay unique: catch 23505 and report "This email address is already registered.")
  updateDetails: async () => todo("updateDetails"),

  // Verify current hash, then UPDATE customers SET password_hash = argon2.hash(new)
  changePassword: async () => todo("changePassword"),

  // Look up by email; if found INSERT INTO password_reset_tokens (sha256(token), expires_at = now() + 1h)
  // and email /my-account/lost-password/?key=<token>&id=<customer id> via Resend. Never reveal existence.
  // This is also how migrated guest customers "claim" their account for the first time.
  requestPasswordReset: async () => todo("requestPasswordReset"),
};
