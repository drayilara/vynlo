import { SupabaseClient } from "@supabase/supabase-js";

export interface EnsureWorkspaceResult {
  workspaceId: string;
  isNew: boolean;
}

/**
 * Ensures the authenticated user has a workspace.
 * If they own one, returns it. Otherwise, creates a new one.
 *
 * Future: when invite flow lands, this will also check for an invite token
 * and skip creation for invited members — they join an existing workspace instead.
 */
export async function ensureWorkspace(
  supabase: SupabaseClient,
  userId: string
): Promise<EnsureWorkspaceResult> {
  // Check if user already owns a workspace
  const { data: existing, error: selectError } = await supabase
    .from("workspaces")
    .select("id")
    .eq("created_by", userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (selectError) {
    console.error("[workspace-provisioning] lookup error", selectError);
    throw new Error(`Workspace lookup failed: ${selectError.message}`);
  }

  if (existing) {
    return { workspaceId: existing.id, isNew: false };
  }

  // No workspace found — create one for this owner
  const { data: created, error: insertError } = await supabase
    .from("workspaces")
    .insert({ created_by: userId, workspace_name: "Untitled workspace" })
    .select("id")
    .single();

  if (insertError || !created) {
    console.error("[workspace-provisioning] creation error", insertError);
    throw new Error(
      `Workspace creation failed: ${insertError?.message ?? "unknown error"}`
    );
  }

  console.log("[workspace-provisioning] created workspace", created.id, "for user", userId);
  return { workspaceId: created.id, isNew: true };
}
