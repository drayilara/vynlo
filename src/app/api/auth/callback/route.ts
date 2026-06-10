import { createClient } from "@/lib/supabase/server";
import { ensureWorkspace } from "@/lib/workspace/provisioning";
import { trackServerEvent } from "@/lib/meta-capi";
import { NextResponse } from "next/server";

const VALID_OTP_TYPES = ["magiclink", "signup"] as const;
type OtpType = (typeof VALID_OTP_TYPES)[number];

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const token_hash = requestUrl.searchParams.get("token_hash");
  const type = requestUrl.searchParams.get("type");
  const origin = requestUrl.origin;

  const supabase = await createClient();

  if (code) {
    // OAuth flow (Google) — exchange code for session
    try {
      await supabase.auth.exchangeCodeForSession(code);
    } catch (e) {
      console.error("[auth/callback] exchangeCodeForSession error", e);
      return NextResponse.redirect(`${origin}/signin?auth_error=exchange_failed`);
    }
  } else if (token_hash && type) {
    // Magic link flow — validate type and verify the OTP token
    if (!VALID_OTP_TYPES.includes(type as OtpType)) {
      console.error("[auth/callback] invalid OTP type:", type);
      return NextResponse.redirect(`${origin}/signin?auth_error=invalid_type`);
    }

    const { error } = await supabase.auth.verifyOtp({
      type: type as OtpType,
      token_hash,
    });

    if (error) {
      console.error("[auth/callback] verifyOtp error", error);
      return NextResponse.redirect(`${origin}/signin?auth_error=verify_failed`);
    }
  } else {
    // Neither code nor token_hash — invalid callback
    console.error("[auth/callback] missing code or token_hash");
    return NextResponse.redirect(`${origin}/signin?auth_error=invalid_callback`);
  }

  // Ensure user has a workspace (creates one if they're a new owner)
  try {
    const { data: { user } } = await supabase.auth.getUser();

    if (user) {
      const { workspaceId, isNew } = await ensureWorkspace(supabase, user.id);

      if (isNew) {
        // Meta CAPI: CompleteRegistration
        const cookies = request.headers.get('cookie') ?? ''
        const fbc = cookies.match(/(?:^|;\s*)_fbc=([^;]*)/)?.[1]
        const fbp = cookies.match(/(?:^|;\s*)_fbp=([^;]*)/)?.[1]
        await trackServerEvent('CompleteRegistration', {
          email: user.email!,
          externalId: workspaceId,
          clientIp: (request.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || undefined,
          clientUserAgent: request.headers.get('user-agent') ?? undefined,
          fbc: fbc || undefined,
          fbp: fbp || undefined,
        }, undefined, `${origin}/signup`, `completeregistration:${workspaceId}`)

        // New sign-up — straight into the app (free starter credits are
        // provisioned by DB trigger). ?welcome=1 lets /home fire the
        // CompleteRegistration browser pixel exactly once.
        return NextResponse.redirect(`${origin}/workspace/${workspaceId}/home?welcome=1`);
      }

      // Returning user — send to their workspace home
      return NextResponse.redirect(`${origin}/workspace/${workspaceId}/home`);
    }
  } catch (e) {
    console.error("[auth/callback] workspace provisioning error", e);
    return NextResponse.redirect(`${origin}/signin?auth_error=workspace_failed`);
  }

  // Fallback — auth succeeded but no user found (shouldn't happen)
  return NextResponse.redirect(`${origin}/signin`);
}
