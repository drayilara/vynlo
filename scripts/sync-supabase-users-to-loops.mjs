// One-shot sync: Supabase Auth users -> Loops contacts (general audience, subscribed).
// Run: node --env-file=.env.development scripts/sync-supabase-users-to-loops.mjs [--dry-run]
// Idempotent: uses PUT /v1/contacts/update (upsert keyed on userId/email).

const DRY_RUN = process.argv.includes("--dry-run");

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const LOOPS_API_KEY = process.env.LOOPS_API_KEY;

for (const [name, val] of Object.entries({
  NEXT_PUBLIC_SUPABASE_URL: SUPABASE_URL,
  SUPABASE_SERVICE_ROLE_KEY: SERVICE_ROLE_KEY,
  LOOPS_API_KEY,
})) {
  if (!val) {
    console.error(`Missing env var: ${name}`);
    process.exit(1);
  }
}

const LOOPS_BASE = "https://app.loops.so/api";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchAllAuthUsers() {
  const users = [];
  for (let page = 1; ; page++) {
    const res = await fetch(
      `${SUPABASE_URL}/auth/v1/admin/users?page=${page}&per_page=1000`,
      {
        headers: {
          apikey: SERVICE_ROLE_KEY,
          Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
        },
      },
    );
    if (!res.ok) {
      throw new Error(
        `Supabase admin users failed: ${res.status} ${await res.text()}`,
      );
    }
    const body = await res.json();
    const batch = body.users ?? [];
    users.push(...batch);
    if (batch.length < 1000) break;
  }
  return users;
}

function splitName(meta) {
  const full = (meta?.full_name || meta?.name || "").trim();
  if (!full) return {};
  const parts = full.split(/\s+/);
  const firstName = parts.shift();
  const lastName = parts.join(" ");
  return lastName ? { firstName, lastName } : { firstName };
}

function toLoopsPayload(user) {
  return {
    email: user.email,
    userId: user.id,
    subscribed: true,
    source: "supabase-import",
    authProvider: user.app_metadata?.provider ?? "unknown",
    signupDate: user.created_at,
    ...splitName(user.user_metadata),
  };
}

async function upsertContact(payload, attempt = 1) {
  const res = await fetch(`${LOOPS_BASE}/v1/contacts/update`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${LOOPS_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (res.status === 429 && attempt <= 5) {
    const backoff = 500 * attempt;
    console.warn(`  429 rate-limited, retrying in ${backoff}ms...`);
    await sleep(backoff);
    return upsertContact(payload, attempt + 1);
  }

  const text = await res.text();
  if (!res.ok) throw new Error(`${res.status} ${text}`);
  return text;
}

async function main() {
  console.log(`Loops sync ${DRY_RUN ? "(DRY RUN) " : ""}starting...`);
  const users = await fetchAllAuthUsers();
  const withEmail = users.filter((u) => u.email && u.email.trim());
  console.log(
    `Fetched ${users.length} auth users (${withEmail.length} with email).\n`,
  );

  let ok = 0;
  const failed = [];

  for (const user of withEmail) {
    const payload = toLoopsPayload(user);
    if (DRY_RUN) {
      console.log(JSON.stringify(payload));
      ok++;
      continue;
    }
    try {
      await upsertContact(payload);
      ok++;
      console.log(`  ok  ${payload.email}`);
    } catch (err) {
      failed.push({ email: payload.email, error: String(err.message || err) });
      console.error(`  FAIL ${payload.email} -> ${err.message || err}`);
    }
    await sleep(150);
  }

  console.log(
    `\nDone. attempted=${withEmail.length} upserted=${ok} failed=${failed.length}`,
  );
  if (failed.length) {
    console.log("Failures:");
    for (const f of failed) console.log(`  ${f.email}: ${f.error}`);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
