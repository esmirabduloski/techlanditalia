import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeadersFor } from "../_shared/cors.ts";
import { clientIp } from "../_shared/clientip.ts";
import { parentFallbackAllowed } from "../_shared/studentpassword.ts";
import {
  decideLoginBlock,
  LOGIN_LIMITS,
  loadLoginCounts,
  oldestFor,
  retryAfterSeconds,
  unknownUsernameKey,
} from "../_shared/loginlimits.ts";


serve(async (req) => {
  const corsHeaders = corsHeadersFor(req);
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

  const rawIp = clientIp(req);
  const ip = rawIp === "unknown" ? null : rawIp;

  let emailForLog: string | null = null;

  const recordAttempt = async (success: boolean) => {
    if (!emailForLog) return;
    try {
      await supabaseAdmin.from("login_attempts").insert({
        email: emailForLog,
        ip_address: ip,
        success,
      });
    } catch (e) {
      console.error("login_attempts insert failed:", e);
    }
  };

  // Blocco temporaneo dopo troppi errori (audit M-03): per account+IP, per IP
  // e, con soglia alta, per account. Vedi _shared/loginlimits.ts.
  const checkBlocked = async (account: string, isEmail: boolean): Promise<Response | null> => {
    const counts = await loadLoginCounts(supabaseAdmin, { account, ip });
    const block = decideLoginBlock(counts, { ip, isEmail });
    if (!block.blocked) return null;

    const retryAfter = retryAfterSeconds(oldestFor(block, counts));
    const minutes = Math.max(1, Math.ceil(retryAfter / 60));
    let error: string;
    if (block.reason === "ip") {
      error = `Troppi tentativi di accesso falliti da questa rete. Riprova tra ${minutes} minuti.`;
    } else if (isEmail) {
      error = "Troppi tentativi falliti. Riprova più tardi.";
    } else {
      error = `Hai sbagliato la password ${LOGIN_LIMITS.accountIpUsername} volte. Riprova tra ${minutes} minuti oppure chiedi al tuo genitore di impostare una nuova password dalla sua area riservata.`;
    }
    console.warn(`[student-login] tentativo bloccato (${block.reason})`);
    return new Response(JSON.stringify({ error, blocked: true, retry_after_seconds: retryAfter }), {
      status: 429,
      headers: { ...corsHeaders, "Content-Type": "application/json", "Retry-After": String(retryAfter) },
    });
  };

  try {
    const { identifier, password } = await req.json();

    if (!identifier || !password) {
      return new Response(JSON.stringify({ error: "Credenziali richieste" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const trimmedIdentifier = identifier.trim();
    const isEmail = trimmedIdentifier.includes("@");

    if (isEmail) {
      emailForLog = trimmedIdentifier.toLowerCase();

      const blocked = await checkBlocked(emailForLog, true);
      if (blocked) return blocked;
    }

    console.log(`Login attempt: ${trimmedIdentifier} (${isEmail ? "email" : "username"})`);

    if (isEmail) {
      const { data: signInData, error: signInError } = await supabaseAdmin.auth.signInWithPassword({
        email: trimmedIdentifier,
        password,
      });

      if (signInError) {
        await recordAttempt(false);
        return new Response(JSON.stringify({ error: "Email o password non corretti" }), {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      await recordAttempt(true);
      return new Response(JSON.stringify({ session: signInData.session }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Username login - find the student profile
    const { data: profile, error: profileError } = await supabaseAdmin
      .from("profiles")
      .select("id, parent_id, email")
      .eq("username", trimmedIdentifier)
      .eq("role", "student")
      .maybeSingle();

    if (profileError || !profile) {
      // Anche gli username inesistenti contano: limite per IP (password
      // spraying) e per username, con la stessa risposta di un account vero.
      if (!profileError) {
        emailForLog = unknownUsernameKey(trimmedIdentifier);
        const blocked = await checkBlocked(emailForLog, false);
        if (blocked) return blocked;
        await recordAttempt(false);
      }
      return new Response(JSON.stringify({ error: "Nome utente o password non corretti" }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: studentAuthUser, error: studentAuthError } = await supabaseAdmin.auth.admin.getUserById(profile.id);

    if (studentAuthError || !studentAuthUser.user) {
      return new Response(JSON.stringify({ error: "Nome utente o password non corretti" }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    emailForLog = studentAuthUser.user.email?.toLowerCase() ?? null;

    if (emailForLog) {
      const blocked = await checkBlocked(emailForLog, false);
      if (blocked) return blocked;
    }

    const { data: signInData, error: signInError } = await supabaseAdmin.auth.signInWithPassword({
      email: studentAuthUser.user.email!,
      password,
    });

    if (!signInError) {
      await recordAttempt(true);
      return new Response(JSON.stringify({ session: signInData.session }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Gli studenti senza password propria (drizzle/migrations/0046_student_passwords.sql)
    // entrano anche con quella del genitore, senza scadenza.
    let fallbackAllowed = false;
    if (profile.parent_id) {
      const { data: pwSettings, error: pwSettingsError } = await supabaseAdmin
        .from("student_password_settings")
        .select("own_password")
        .eq("student_id", profile.id)
        .maybeSingle();
      // Tabella non ancora creata o errore di lettura: si tratta come legacy
      if (pwSettingsError) console.error("student_password_settings read failed:", pwSettingsError.message);
      fallbackAllowed = parentFallbackAllowed(pwSettingsError ? null : pwSettings);
    }

    if (profile.parent_id && fallbackAllowed) {
      const { data: parentAuthUser, error: parentAuthError } = await supabaseAdmin.auth.admin.getUserById(profile.parent_id);

      if (!parentAuthError && parentAuthUser.user) {
        const { error: parentSignInError } = await supabaseAdmin.auth.signInWithPassword({
          email: parentAuthUser.user.email!,
          password,
        });

        if (!parentSignInError) {
          await supabaseAdmin.auth.admin.updateUserById(profile.id, { password });

          const { data: retryData, error: retryError } = await supabaseAdmin.auth.signInWithPassword({
            email: studentAuthUser.user.email!,
            password,
          });

          if (!retryError) {
            console.log(`Student ${profile.id} logged in with the parent's password (legacy)`);
            const now = new Date().toISOString();
            const { error: trackError } = await supabaseAdmin.from("student_password_settings").upsert({
              student_id: profile.id,
              own_password: false,
              parent_fallback_used_at: now,
              updated_at: now,
            });
            if (trackError) console.error("student_password_settings track failed:", trackError.message);
            await recordAttempt(true);
            return new Response(JSON.stringify({ session: retryData.session }), {
              headers: { ...corsHeaders, "Content-Type": "application/json" },
            });
          }
        }
      }
    }

    await recordAttempt(false);
    return new Response(JSON.stringify({ error: "Nome utente o password non corretti" }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error:", error);
    return new Response(JSON.stringify({ error: "Errore interno del server" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
