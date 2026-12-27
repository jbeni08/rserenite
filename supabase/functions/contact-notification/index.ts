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

    const name = clean(body.name, MAX_FIELD);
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
    return json(
      { error: err instanceof Error ? err.message : "Erreur inattendue" },
      500
    );
  }
});
