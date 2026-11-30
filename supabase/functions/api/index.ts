import { Hono } from "jsr:@hono/hono";
import { cors } from "jsr:@hono/hono/cors";
import { type AuthEnv, requireRole } from "./lib/auth.ts";
import { supabaseAdmin } from "./lib/supabase.ts";
import { adminRoutes } from "./routes/admin.ts";
import { caseRoutes } from "./routes/cases.ts";
import { consentRoutes } from "./routes/consents.ts";
import { responderRoutes } from "./routes/responders.ts";
import { vaultRoutes } from "./routes/vault.ts";
import { visumRoutes } from "./routes/visum.ts";

const app = new Hono<AuthEnv>().basePath("/api");

app.use(
  "/*",
  cors({
    origin: "*",
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowHeaders: ["Authorization", "Content-Type", "apikey", "x-client-info"],
  })
);

app.onError((err, c) => {
  return c.json({ error: err.message || "Internal server error" }, 500);
});

app.get("/health", (c) => {
  return c.json({ status: "ok", service: "jejak-aman-api" });
});

app.get("/me", requireRole(), async (c) => {
  const user = c.get("user");
  const { data: cases } = await supabaseAdmin
    .from("cases")
    .select("*")
    .eq("victim_id", user.id);

  return c.json({ user, cases: cases ?? [] });
});

app.get(
  "/evidence/:evidenceId/integrity",
  requireRole("victim", "responder"),
  async (c) => {
    const evidenceId = c.req.param("evidenceId");
    const url = new URL(c.req.url);
    url.pathname = `/api/vault/evidence/${evidenceId}/integrity`;
    return app.fetch(new Request(url.toString(), c.req.raw));
  }
);

app.route("/vault", vaultRoutes);
app.route("/consents", consentRoutes);
app.route("/responders", responderRoutes);
app.route("/cases", caseRoutes);
app.route("/visum", visumRoutes);
app.route("/admin", adminRoutes);

Deno.serve(app.fetch);