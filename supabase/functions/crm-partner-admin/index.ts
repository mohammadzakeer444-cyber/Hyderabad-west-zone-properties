import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: cors });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405);

  try {
    const url = Deno.env.get("SUPABASE_URL");
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const anon = Deno.env.get("SUPABASE_ANON_KEY");
    const auth = req.headers.get("Authorization") || "";
    const token = auth.replace(/^Bearer\s+/i, "");
    if (!url || !service || !anon || !token) return reply({ error: "Unauthorized" }, 401);

    const userRes = await fetch(url + "/auth/v1/user", {
      headers: { apikey: anon, Authorization: "Bearer " + token },
    });
    if (!userRes.ok) return reply({ error: "Invalid session. Please sign in again." }, 401);

    const roleRes = await fetch(url + "/rest/v1/rpc/crm_current_role", {
      method: "POST",
      headers: {
        apikey: anon,
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      body: "{}",
    });
    if (!roleRes.ok) return reply({ error: "Could not verify administrator access." }, 500);
    if (await roleRes.json() !== "admin") return reply({ error: "Administrator access required." }, 403);

    const body = await req.json();
    const action = String(body.action || "");
    const adminHeaders = {
      apikey: service,
      Authorization: "Bearer " + service,
      "Content-Type": "application/json",
    };

    const manage = async (p_action: string, p_user_id?: string, p_enabled?: boolean) => {
      const r = await fetch(url + "/rest/v1/rpc/crm_admin_manage_partner", {
        method: "POST",
        headers: adminHeaders,
        body: JSON.stringify({
          p_action,
          p_user_id: p_user_id || null,
          p_enabled: p_enabled ?? null,
        }),
      });
      if (!r.ok) {
        const detail = await r.text();
        console.error("Partner access RPC failed", r.status, detail);
        throw new Error("Partner access update failed.");
      }
      return await r.json();
    };

    if (action === "list") {
      const data = await manage("list");
      const partners = Array.isArray(data?.partners) ? data.partners : [];
      const users = await fetch(url + "/auth/v1/admin/users?page=1&per_page=1000", {
        headers: adminHeaders,
      });
      const userData = users.ok ? await users.json() : { users: [] };
      const byId = new Map(
        (userData.users || []).map((user: any) => [
          user.id,
          { email: user.email || "", last_sign_in_at: user.last_sign_in_at || null },
        ]),
      );
      return reply({
        partners: partners.map((partner: any) => ({
          ...partner,
          ...(byId.get(partner.user_id) || {}),
        })),
      });
    }

    if (action === "invite") {
      const email = String(body.email || "").trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return reply({ error: "Valid email address required." }, 400);
      }
      const redirect =
        "https://hyderabad-west-zone-properties.mohammadzakeer444.workers.dev/partner.html";
      const invite = await fetch(
        url + "/auth/v1/invite?redirect_to=" + encodeURIComponent(redirect),
        {
          method: "POST",
          headers: adminHeaders,
          body: JSON.stringify({ email }),
        },
      );
      const data = await invite.json();
      if (!invite.ok) {
        return reply({
          error:
            data.msg ||
            data.message ||
            data.error_description ||
            "Invitation could not be sent.",
        }, 400);
      }
      const id = data.id || data.user?.id;
      if (!id) {
        return reply({
          error: "Invite sent but user ID was not returned. Check partner list.",
        }, 502);
      }
      await manage("upsert", id, true);
      return reply({ ok: true, email, message: "Partner invitation sent." }, 201);
    }

    if (action === "assign_lead") {
      const leadId = String(body.lead_id || "");
      const partnerId =
        body.partner_id === null || body.partner_id === ""
          ? null
          : String(body.partner_id);
      const uuid =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!uuid.test(leadId) || (partnerId !== null && !uuid.test(partnerId))) {
        return reply({ error: "Invalid lead or partner ID." }, 400);
      }
      const r = await fetch(url + "/rest/v1/rpc/crm_admin_assign_lead", {
        method: "POST",
        headers: adminHeaders,
        body: JSON.stringify({ p_lead_id: leadId, p_partner_id: partnerId }),
      });
      if (!r.ok) {
        const detail = await r.text();
        console.error("Lead assignment failed", r.status, detail);
        return reply({ error: "Lead assignment could not be saved." }, 400);
      }
      return reply(await r.json());
    }

    if (action === "set_enabled") {
      const id = String(body.user_id || "");
      const enabled = body.enabled;
      if (
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id) ||
        typeof enabled !== "boolean"
      ) {
        return reply({ error: "Invalid partner update." }, 400);
      }
      await manage("set_enabled", id, enabled);
      return reply({ ok: true, user_id: id, enabled });
    }

    return reply({ error: "Unknown action." }, 400);
  } catch (error) {
    console.error("crm-partner-admin", error);
    return reply({ error: "Request could not be completed." }, 500);
  }
});
