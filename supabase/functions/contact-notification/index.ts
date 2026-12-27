import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const NOTIFIED_EMAIL = "julien.beni@rserenite.fr";
const MAX_FIELD = 200;
const MAX_MESSAGE = 5000;

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function clean(value: unknown, max: number): string {
  return String(value ?? "").trim().slice(0, max);
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    if (req.method !== "POST") {
      return json({ error: "Méthode non autorisée" }, 405);
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return json({ error: "Requête invalide" }, 400);
    }

    // Champ piège : invisible pour les visiteurs, rempli par les robots
    if (clean(body.website, MAX_FIELD)) return json({ ok: true });

    // Turnstile : contrôlé dès que le secret est enregistré
    const turnstileSecret = Deno.env.get("TURNSTILE_SECRET_KEY");
    if (turnstileSecret) {
      const check = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
        method: "POST",
        body: new URLSearchParams({ secret: turnstileSecret, response: clean(body.token, 2048) }),
      });
      const result = await check.json();
      if (!result.success) return json({ error: "Vérification anti-robot échouée" }, 403);
    }

    const name = clean(body.name, MAX_FIELD).replace(/[\r\n]+/g, " ");
    const email = clean(body.email, MAX_FIELD);
    const company = clean(body.company, MAX_FIELD);
    const phone = clean(body.phone, MAX_FIELD);
    const message = clean(body.message, MAX_MESSAGE);

    if (!name || !email || !message || !isValidEmail(email)) {
      return json({ error: "Champs manquants ou invalides" }, 400);
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Limites : 3 envois par adresse en 10 minutes, 30 au total par heure
    const since = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();
    const [byEmail, overall] = await Promise.all([
      supabase.from("contact_messages").select("id", { count: "exact", head: true }).eq("email", email).gte("created_at", since(10)),
      supabase.from("contact_messages").select("id", { count: "exact", head: true }).gte("created_at", since(60)),
    ]);
    if ((byEmail.count ?? 0) >= 3 || (overall.count ?? 0) >= 30) {
      return json({ error: "Trop de demandes, réessayez plus tard" }, 429);
    }

    const { error: insertError } = await supabase
      .from("contact_messages")
      .insert({ name, email, company: company || null, phone: phone || null, message });

    if (insertError) throw insertError;

    let emailed = false;
    let emailError: string | null = null;
    const resendKey = Deno.env.get("RESEND_API_KEY");

    if (resendKey) {
      const lines = [
        `Nom : ${name}`,
        `E-mail : ${email}`,
        company ? `Entreprise : ${company}` : null,
        phone ? `Téléphone : ${phone}` : null,
        "",
        "Message :",
        message,
      ].filter((l) => l !== null).join("\n");

      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: "RSErénité <onboarding@resend.dev>",
          to: [NOTIFIED_EMAIL],
          reply_to: email,
          subject: `Nouvelle demande ESG — ${name}${company ? ` (${company})` : ""}`,
          text: lines,
        }),
      });
      emailed = res.ok;
      if (!res.ok) emailError = `resend_${res.status}`;
    }

    return json({ ok: true, emailed, emailError });
  } catch (err) {
    console.error(err);
    return json({ error: "Erreur inattendue" }, 500);
  }
});

