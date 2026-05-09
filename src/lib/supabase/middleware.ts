import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error(
    "Missing Supabase environment variables. " +
    "Ensure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY are set."
  );
}

export const updateSession = async (request: NextRequest) => {
  let supabaseResponse = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        supabaseResponse = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  // Refresh the session — keeps the user logged in.
  // The call itself triggers cookie rotation via setAll above.
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error) {
    console.warn("[middleware] session refresh error:", error.message);
  }

  const currentPath = request.nextUrl.pathname;

  // Skip auth redirects for API routes — they handle auth themselves
  if (currentPath.startsWith("/api/")) {
    return supabaseResponse;
  }

  // Bare app routes that require authentication
  const bareAppRoutes = ["/home", "/studio", "/uploads", "/projects"];
  const isBareAppRoute = bareAppRoutes.some(
    (r) => currentPath === r || currentPath.startsWith(r + "/")
  );

  if (!user) {
    // Unauthenticated users: protect workspace routes and bare app routes
    if (currentPath.startsWith("/workspace/") || isBareAppRoute) {
      return NextResponse.redirect(new URL("/signup", request.url));
    }
  }

  if (user) {
    // Authenticated users on /signup or /signin — redirect to their workspace
    if (currentPath === "/signup" || currentPath === "/signin") {
      const { data: workspace } = await supabase
        .from("workspaces")
        .select("id")
        .eq("created_by", user.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (workspace) {
        return NextResponse.redirect(
          new URL(`/workspace/${workspace.id}/home`, request.url)
        );
      }
    }

    // Redirect bare app routes to workspace-prefixed versions
    if (currentPath === "/" || isBareAppRoute) {
      const { data: workspace } = await supabase
        .from("workspaces")
        .select("id")
        .eq("created_by", user.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (workspace) {
        const target = currentPath === "/" ? "/home" : currentPath;
        return NextResponse.redirect(
          new URL(`/workspace/${workspace.id}${target}`, request.url)
        );
      }
    }
  }

  return supabaseResponse;
};
