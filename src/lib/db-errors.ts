// Turns a raw Postgres/Neon error from the Staff Applications routes into
// a message that says what's actually wrong, and logs the real error so it
// shows up in Netlify's function logs instead of vanishing into a generic
// "try again" message.
export function describeDbError(err: unknown, context: string): string {
  console.error(`[staff-applications] ${context}:`, err);

  // Drizzle wraps the driver's error ("Failed query: ...") and keeps the
  // real Postgres error, with its code, on .cause.
  const e = err as { code?: string; message?: string; cause?: { code?: string; message?: string } };
  const code = e?.code ?? e?.cause?.code;
  const message = `${e?.message ?? ""} ${e?.cause?.message ?? ""}`;

  // 42P01 = undefined_table, 42703 = undefined_column - the DB hasn't had
  // the staff_applications SQL run yet, or it's an older version of it.
  if (code === "42P01" || /relation .* does not exist/i.test(message)) {
    return "Applications aren't set up yet — the staff_applications table is missing in the database.";
  }
  if (code === "42703" || /column .* does not exist/i.test(message)) {
    return "Applications aren't set up correctly — the staff_applications table is missing a column. Re-run the setup SQL.";
  }
  if (code === "23502" || /null value in column/i.test(message)) {
    return "Applications aren't set up correctly — the database table has an outdated column. Re-run the setup SQL.";
  }
  return `Couldn't ${context} — try again in a moment.`;
}
