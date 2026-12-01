// FORGE server function (Supabase Edge Function).
//   action "ai"             → forwards a request to Claude using the server-side API key, with a per-user daily limit.
//   action "delete_account" → permanently deletes the signed-in user and all their data (required by the App Store).
// Secrets (set with `supabase secrets set`): ANTHROPIC_API_KEY, optional FORGE_DAILY_AI_LIMIT, FORGE_MODEL, FORGE_MODEL_QUICK.
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const MODEL = Deno.env.get("FORGE_MODEL") ?? "claude-sonnet-5-5";
const MODEL_QUICK = Deno.env.get("FORGE_MODEL_QUICK") ?? "claude-haiku-5-5";
const DAILY_LIMIT = Number(Deno.env.get("FORGE_DAILY_AI_LIMIT") ?? "60");
const SYSTEM =
  "You are the AI inside FORGE, a strength-training and nutrition app. Follow the request exactly, including any JSON format it asks for. " +
  "Give general fitness and nutrition information, not medical advice; for pain, injury, medical conditions, medications or signs of disordered eating, recommend a qualified professional.";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ code: "bad_request" }, 405);

  const url = Deno.env.get("SUPABASE_URL")!;
  const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const userClient = createClient(url, anon, { global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } } });
  const { data: { user } } = await userClient.auth.getUser();
  if (!user) return json({ code: "unauthorized", message: "Sign in again." }, 401);
  const admin = createClient(url, service);

  let body: any;
  try { body = await req.json(); } catch { return json({ code: "bad_request" }, 400); }

  if (body?.action === "delete_account") {
    await admin.from("user_docs").delete().eq("user_id", user.id);
    await admin.from("ai_usage").delete().eq("user_id", user.id);
    const { error } = await admin.auth.admin.deleteUser(user.id);
    if (error) return json({ code: "delete_failed", message: error.message }, 500);
    return json({ ok: true });
  }

  if (body?.action !== "ai") return json({ code: "bad_request" }, 400);

  // Daily limit per user keeps AI costs predictable.
  const day = new Date().toISOString().slice(0, 10);
  const { data: row } = await admin.from("ai_usage").select("count").eq("user_id", user.id).eq("day", day).maybeSingle();
  const used = row?.count ?? 0;
  if (used >= DAILY_LIMIT) return json({ code: "rate_limited", message: "You've hit today's AI limit. It resets tomorrow." }, 429);
  await admin.from("ai_usage").upsert({ user_id: user.id, day, count: used + 1 });

  const msgs = Array.isArray(body.messages) ? body.messages.slice(-20) : [];
  if (!msgs.length) return json({ code: "bad_request" }, 400);
  const images: string[] = (Array.isArray(body.images) ? body.images : [])
    .filter((s: unknown) => typeof s === "string" && s.length < 7_000_000).slice(0, 2);
  const messages = msgs.map((m: any, i: number) => {
    const role = m?.role === "assistant" ? "assistant" : "user";
    const text = String(m?.content ?? "").slice(0, 24_000);
    if (i === msgs.length - 1 && role === "user" && images.length) {
      return { role, content: [...images.map((data) => ({ type: "image", source: { type: "base64", media_type: "image/jpeg", data } })), { type: "text", text }] };
    }
    return { role, content: text };
  });

  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": Deno.env.get("ANTHROPIC_API_KEY")!, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({ model: body.tier === "quick" ? MODEL_QUICK : MODEL, max_tokens: 2000, system: SYSTEM, messages }),
  });
  if (!r.ok) {
    console.error("anthropic", r.status, await r.text());
    return json({ code: r.status === 429 ? "rate_limited" : "upstream_error", message: "The AI service is busy. Try again shortly." }, r.status === 429 ? 429 : 502);
  }
  const j = await r.json();
  return json({ text: (j.content ?? []).map((c: any) => c.text ?? "").join("") });
});
