// Reset Loops audience from Supabase Auth users.
// Deletes the Loops contact for every current Supabase auth user, then re-creates
// it (which re-fires the "Contact added" activation workflow). Paid subscribers
// keep subscriptionStatus=active so they stay filtered out of emails 2-5.
//
// Run: node --env-file=.env.development scripts/reset-loops-from-supabase.mjs [--dry-run]
//
// NOT reversible: deleting a Loops contact drops its history, properties, and events.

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

const sbHeaders = {
  apikey: SERVICE_ROLE_KEY,
  Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
};
const loopsHeaders = {
  Authorization: `Bearer ${LOOPS_API_KEY}`,
  "Content-Type": "application/json",
};

async function fetchAllAuthUsers() {
  const users = [];
  for (let page = 1; ; page++) {
    const res = await fetch(
      `${SUPABASE_URL}/auth/v1/admin/users?page=${page}&per_page=1000`,
      { headers: sbHeaders },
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

// Map each auth user to their plan if they currently have a paying subscription.
// Mirrors getActiveSub(): status in (active, past_due), or canceled but not yet
// expired. Source of truth is Supabase, not Loops (which we're about to wipe).
async function fetchPaidByUserId() {
  const workspacesRes = await fetch(
    `${SUPABASE_URL}/rest/v1/workspaces?select=id,created_by`,
    { headers: sbHeaders },
  );
  if (!workspacesRes.ok) {
    throw new Error(
      `Supabase workspaces failed: ${workspacesRes.status} ${await workspacesRes.text()}`,
    );
  }
  const workspaces = await workspacesRes.json();
  const userIdByWorkspace = new Map(
    workspaces.map((w) => [w.id, w.created_by]),
  );

  const subsRes = await fetch(
    `${SUPABASE_URL}/rest/v1/subscriptions?select=workspace_id,plan,status,current_period_end`,
    { headers: sbHeaders },
  );
  if (!subsRes.ok) {
    throw new Error(
      `Supabase subscriptions failed: ${subsRes.status} ${await subsRes.text()}`,
    );
  }
  const subs = await subsRes.json();
  const now = Date.now();

  const paidByUserId = new Map();
  for (const s of subs) {
    const paying =
      s.status === "active" ||
      s.status === "past_due" ||
      (s.status === "canceled" &&
        s.current_period_end &&
        new Date(s.current_period_end).getTime() > now);
    if (!paying) continue;
    const userId = userIdByWorkspace.get(s.workspace_id);
    if (userId) paidByUserId.set(userId, { plan: s.plan });
  }
  return paidByUserId;
}

function splitName(meta) {
  const full = (meta?.full_name || meta?.name || "").trim();
  if (!full) return {};
  const parts = full.split(/\s+/);
  const firstName = parts.shift();
  const lastName = parts.join(" ");
  return lastName ? { firstName, lastName } : { firstName };
}

function toLoopsPayload(user, paid) {
  const payload = {
    email: user.email,
    userId: user.id,
    subscribed: true,
    source: "supabase-reset",
    authProvider: user.app_metadata?.provider ?? "unknown",
    signupDate: user.created_at,
    ...splitName(user.user_metadata),
  };
  if (paid) {
    payload.subscriptionStatus = "active";
    if (paid.plan) payload.plan = paid.plan;
  }
  return payload;
}

async function loopsRequest(path, method, body, attempt = 1) {
  const res = await fetch(`${LOOPS_BASE}${path}`, {
    method,
    headers: loopsHeaders,
    body: JSON.stringify(body),
  });
  if (res.status === 429 && attempt <= 5) {
    const backoff = 500 * attempt;
    console.warn(`  429 rate-limited, retrying in ${backoff}ms...`);
    await sleep(backoff);
    return loopsRequest(path, method, body, attempt + 1);
  }
  return { status: res.status, ok: res.ok, text: await res.text() };
}

async function main() {
  console.log(`Loops reset ${DRY_RUN ? "(DRY RUN) " : ""}starting...`);

  const [users, paidByUserId] = await Promise.all([
    fetchAllAuthUsers(),
    fetchPaidByUserId(),
  ]);
  const withEmail = users.filter((u) => u.email && u.email.trim());
  console.log(
    `Fetched ${users.length} auth users (${withEmail.length} with email).`,
  );
  console.log(`Paid subscribers: ${paidByUserId.size}.\n`);

  // --- Delete pass ---
  console.log("=== Delete pass ===");
  let deleted = 0;
  let notFound = 0;
  const deleteFailed = [];
  for (const user of withEmail) {
    if (DRY_RUN) {
      console.log(`  would delete  ${user.email}`);
      deleted++;
      continue;
    }
    const r = await loopsRequest("/v1/contacts/delete", "POST", {
      email: user.email,
    });
    if (r.ok) {
      deleted++;
      console.log(`  deleted  ${user.email}`);
    } else if (r.status === 404) {
      notFound++;
      console.log(`  absent   ${user.email}`);
    } else {
      deleteFailed.push({ email: user.email, error: `${r.status} ${r.text}` });
      console.error(`  FAIL del ${user.email} -> ${r.status} ${r.text}`);
    }
    await sleep(150);
  }

  // --- Re-add pass ---
  console.log("\n=== Re-add pass ===");
  let recreated = 0;
  const addFailed = [];
  for (const user of withEmail) {
    const paid = paidByUserId.get(user.id);
    const payload = toLoopsPayload(user, paid);
    if (DRY_RUN) {
      console.log(JSON.stringify(payload));
      recreated++;
      continue;
    }
    let r = await loopsRequest("/v1/contacts/create", "POST", payload);
    if (r.status === 409) {
      // Contact still present (delete not yet settled) -> upsert instead.
      r = await loopsRequest("/v1/contacts/update", "PUT", payload);
    }
    if (r.ok) {
      recreated++;
      console.log(`  added    ${user.email}${paid ? " [paid]" : ""}`);
    } else {
      addFailed.push({ email: user.email, error: `${r.status} ${r.text}` });
      console.error(`  FAIL add ${user.email} -> ${r.status} ${r.text}`);
    }
    await sleep(150);
  }

  console.log(
    `\nDone. attempted=${withEmail.length} deleted=${deleted} notFound=${notFound} recreated=${recreated} deleteFailed=${deleteFailed.length} addFailed=${addFailed.length}`,
  );
  if (deleteFailed.length) {
    console.log("\nDelete failures:");
    for (const f of deleteFailed) console.log(`  ${f.email}: ${f.error}`);
  }
  if (addFailed.length) {
    console.log("\nRe-add failures:");
    for (const f of addFailed) console.log(`  ${f.email}: ${f.error}`);
  }
  if (deleteFailed.length || addFailed.length) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
