import type { Context, Next } from "jsr:@hono/hono";
import type { UserProfile, UserRole } from "../types.ts";
import { supabaseAdmin } from "./supabase.ts";

export interface AuthEnv {
  Variables: {
    user: UserProfile;
  };
}

export function requireRole(...allowedRoles: UserRole[]) {
  return async (c: Context<AuthEnv>, next: Next) => {
    const authHeader = c.req.header("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return c.json({ error: "Missing or invalid authorization header" }, 401);
    }

    const token = authHeader.slice(7);
    const {
      data: { user },
      error,
    } = await supabaseAdmin.auth.getUser(token);

    if (error || !user) {
      return c.json({ error: "Invalid session token" }, 401);
    }

    const { data: profile, error: profileError } = await supabaseAdmin
      .from("users")
      .select("id, full_name, email, role, public_key_jwk")
      .eq("id", user.id)
      .single();

    if (profileError || !profile) {
      return c.json({ error: "User profile not found" }, 404);
    }

    if (
      allowedRoles.length > 0 &&
      !allowedRoles.includes(profile.role as UserRole)
    ) {
      return c.json({ error: "Insufficient role permissions" }, 403);
    }

    c.set("user", profile as UserProfile);
    await next();
  };
}