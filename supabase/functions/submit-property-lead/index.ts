import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const canonicalOrigin = "https://hyderabad-west-zone-properties.mohammadzakeer444.workers.dev";
const allowedOriginPattern = /^https:\/\/(?:[a-f0-9]{8}-)?hyderabad-west-zone-properties\.mohammadzakeer444\.workers\.dev$/i;
const corsFor = (origin: string | null) => ({
  "Access-Control-Allow-Origin": origin && allowedOriginPattern.test(origin) ? origin : canonicalOrigin,
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
  "Vary": "Origin",
});

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  const cors = corsFor(origin);
  if (origin && !allowedOriginPattern.test(origin)) {
    return new Response(JSON.stringify({ error: "Origin not allowed." }), { status: 403, headers: cors });
  }
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405, headers: cors });

  try {
    const contentType = req.headers.get("content-type") || "";
    if (!contentType.toLowerCase().includes("application/json")) {
      return new Response(JSON.stringify({ error: "Content-Type must be application/json." }), { status: 415, headers: cors });
    }
    const rawBody = await req.text();
    if (new TextEncoder().encode(rawBody).byteLength > 12288) {
      return new Response(JSON.stringify({ error: "Enquiry payload is too large." }), { status: 413, headers: cors });
    }
    let body: Record<string, unknown>;
    try {
      const parsedBody: unknown = JSON.parse(rawBody);
      if (!parsedBody || typeof parsedBody !== "object" || Array.isArray(parsedBody)) throw new Error("Invalid JSON object");
      body = parsedBody as Record<string, unknown>;
    } catch {
      return new Response(JSON.stringify({ error: "Please submit a valid JSON enquiry." }), { status: 400, headers: cors });
    }
    if (body.website) return new Response(JSON.stringify({ ok: true }), { status: 200, headers: cors });

    const clean = (v: unknown, max: number) => typeof v === "string" ? v.trim().slice(0, max) : "";
    const full_name = clean(body.full_name, 100);
    const phone = clean(body.phone, 20).replace(/[\s-]+/g, "");
    const intent = clean(body.intent, 80);
    const property_category = clean(body.property_category, 80);
    const preferred_location = clean(body.preferred_location, 120);
    const budget = clean(body.budget, 80);
    const size_requirement = clean(body.size_requirement, 120);
    const buying_timeline = clean(body.buying_timeline, 80);
    const site_visit_preference = clean(body.site_visit_preference, 80);
    const notes = clean(body.notes, 2000);
    const consent = body.consent === true;

    if (full_name.length < 2 || !/^([+]91[-]?)?[6-9][0-9]{9}$/.test(phone) ||
        !intent || !property_category || !preferred_location || !budget ||
        !buying_timeline || !site_visit_preference || !consent) {
      return new Response(JSON.stringify({ error: "Please provide valid required enquiry details and consent." }), { status: 400, headers: cors });
    }

    const url = Deno.env.get("SUPABASE_URL");
    const secretKeysRaw = Deno.env.get("SUPABASE_SECRET_KEYS");
    let key = "";
    if (secretKeysRaw) {
      try {
        const secretKeys = JSON.parse(secretKeysRaw);
        if (typeof secretKeys?.default === "string" && secretKeys.default.startsWith("sb_secret_")) key = secretKeys.default;
      } catch {
        console.error("New Supabase secret-key environment is not valid JSON");
      }
    }
    key ||= Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    if (!url || !key) throw new Error("Server database configuration is missing");

    const limitResponse = await fetch(url + "/rest/v1/rpc/consume_property_lead_rate_limit", {
      method: "POST",
      headers: {
        "apikey": key,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ p_phone: phone }),
    });
    if (!limitResponse.ok) {
      const detail = await limitResponse.text();
      console.error("Lead rate-limit check failed", limitResponse.status, detail);
      return new Response(JSON.stringify({ error: "Enquiry service is temporarily unavailable. Please try again shortly." }), { status: 503, headers: cors });
    }
    const withinLimit = await limitResponse.json();
    if (withinLimit !== true) {
      return new Response(JSON.stringify({ error: "Too many enquiries from this phone number. Please try again after 15 minutes." }), {
        status: 429,
        headers: { ...cors, "Retry-After": "900" },
      });
    }

    const response = await fetch(url + "/rest/v1/property_leads", {
      method: "POST",
      headers: {
        "apikey": key,
        "Authorization": "Bearer " + key,
        "Content-Type": "application/json",
        "Prefer": "return=minimal",
      },
      body: JSON.stringify({
        full_name, phone, intent, property_category, preferred_location, budget,
        size_requirement: size_requirement || null,
        buying_timeline, site_visit_preference,
        notes: notes || null, consent, lead_status: "new",
      }),
    });
    if (!response.ok) {
      const detail = await response.text();
      console.error("Lead insert failed", response.status, detail);
      throw new Error("Could not save enquiry");
    }
    return new Response(JSON.stringify({ ok: true, message: "Enquiry securely saved." }), { status: 201, headers: cors });
  } catch (error) {
    console.error("Lead submission error", error);
    return new Response(JSON.stringify({ error: "Enquiry could not be saved. Please try again or contact us on WhatsApp." }), { status: 500, headers: cors });
  }
});
