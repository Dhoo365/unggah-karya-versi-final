// Edge Function: kirim email antrean ("Antrean_Email") ke sekolah lewat Resend.
//
// Antrean diisi otomatis oleh trigger database (lomba dibuka, jadwal berubah, hasil diumumkan,
// pengumuman terbit, email uji). Fungsi ini dipanggil:
//   - oleh aplikasi admin setelah aksi tersebut (diam-diam), dan tombol "Kirim sekarang";
//   - (opsional) oleh pg_cron tiap 5 menit — lihat migrasi 20261206000021.
//
// Secrets yang wajib diatur (Edge Functions → Secrets):
//   RESEND_API_KEY  : API key dari https://resend.com
//   EMAIL_PENGIRIM  : mis. "SIKARYA Dikda Sulut <noreply@domain-terverifikasi.go.id>"
//   APP_URL         : alamat aplikasi, mis. https://sikarya.example.go.id (untuk tombol "Buka SIKARYA")
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.49.4";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function html(subjek: string, isi: string, tautan: string | null): string {
  const app = (Deno.env.get("APP_URL") ?? "").replace(/\/$/, "");
  const url = app ? app + (tautan ?? "/pilihlogin") : "";
  const tombol = url
    ? `<p style="margin:24px 0"><a href="${esc(url)}" style="background:#003178;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:bold">Buka SIKARYA</a></p>`
    : "";
  return `<!doctype html><html><body style="margin:0;background:#f7f9fb;font-family:Arial,sans-serif;color:#191c1e">
<div style="max-width:600px;margin:0 auto;padding:24px">
  <div style="background:#003178;color:#fff;padding:16px 20px;border-radius:12px 12px 0 0">
    <b>SIKARYA Dikda Sulut</b><br><small>Sistem Informasi Karya &amp; Talenta Pelajar</small>
  </div>
  <div style="background:#fff;padding:20px;border-radius:0 0 12px 12px;border:1px solid #e2e8f0;border-top:0">
    <h2 style="font-size:18px;margin:0 0 12px">${esc(subjek)}</h2>
    <div style="font-size:14px;line-height:1.6">${esc(isi).replace(/\n/g, "<br>")}</div>
    ${tombol}
    <p style="font-size:12px;color:#64748b;margin-top:24px">Email ini dikirim otomatis oleh SIKARYA kepada alamat email resmi sekolah yang didaftarkan admin Dinas. Mohon tidak membalas email ini.</p>
  </div>
</div></body></html>`;
}

const tunggu = (ms: number) => new Promise((r) => setTimeout(r, ms));

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Metode tidak didukung" }, 405);

  // Hanya pengguna yang login (atau service role dari pg_cron). Fungsi ini hanya mengirim
  // email yang sudah ada di antrean, jadi tidak bisa dipakai mengirim email bebas.
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (token !== Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")) {
    const { data, error } = await admin.auth.getUser(token);
    if (error || !data.user) return json({ error: "Silakan masuk terlebih dahulu" }, 401);
  }

  const kunci = Deno.env.get("RESEND_API_KEY");
  const pengirim = Deno.env.get("EMAIL_PENGIRIM");
  if (!kunci || !pengirim) {
    return json({ error: "Layanan email belum diatur (RESEND_API_KEY / EMAIL_PENGIRIM)." }, 503);
  }

  const { data: antrean, error } = await admin.rpc("klaim_antrean_email", { p_batas: 40 });
  if (error) {
    console.error("klaim", error.code, error.message);
    return json({ error: "Gagal membaca antrean email" }, 500);
  }

  let terkirim = 0;
  let gagal = 0;
  // deno-lint-ignore no-explicit-any
  for (const e of (antrean ?? []) as any[]) {
    let galat: string | null = null;
    try {
      const r = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${kunci}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: pengirim,
          to: [e.ke],
          subject: e.subjek,
          text: e.isi,
          html: html(e.subjek, e.isi, e.tautan),
        }),
      });
      if (!r.ok) galat = `HTTP ${r.status}: ${(await r.text()).slice(0, 200)}`;
    } catch (err) {
      galat = String(err).slice(0, 200);
    }

    if (galat) {
      gagal++;
      await admin.from("Antrean_Email")
        .update({ status: e.percobaan >= 5 ? "gagal" : "menunggu", galat })
        .eq("id", e.id);
    } else {
      terkirim++;
      await admin.from("Antrean_Email")
        .update({ status: "terkirim", terkirim_pada: new Date().toISOString(), galat: null })
        .eq("id", e.id);
    }
    await tunggu(550); // batas Resend ±2 email/detik
  }

  const { count } = await admin.from("Antrean_Email").select("id", { count: "exact", head: true }).eq("status", "menunggu");
  return json({ terkirim, gagal, sisa: count ?? 0 });
});
