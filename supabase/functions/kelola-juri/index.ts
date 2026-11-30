// Edge Function (khusus admin): buat akun juri + kirim email undangan, atau kirim ulang undangan.
// Akun Auth hanya bisa dibuat dengan service role, jadi proses ini harus di server.
//
// Body:
//   { aksi: 'tambah', nama, email, nomor?, instansi?, kategori?, peranJuri?, bidang?, nomorSk?, redirectTo? }
//     -> { ok, idJuri, nomor }   (nomor = NIP yang diisi atau ID otomatis JUR-MDO-NN)
//   { aksi: 'kirim-ulang', idJuri, redirectTo? } -> { ok, jenis: 'undangan' | 'atur-ulang' }
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.49.4";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const URL_SB = Deno.env.get("SUPABASE_URL")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const admin = createClient(URL_SB, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

const POLA_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const POLA_NOMOR = /^[A-Z0-9][A-Z0-9.\-]{4,29}$/;
const teks = (v: unknown, maks: number) => {
  const s = String(v ?? "").trim();
  return s ? s.slice(0, maks) : null;
};

async function idJuriBaru(): Promise<string> {
  const { data } = await admin.from("Profil_Pengguna").select("nomor_induk").like("nomor_induk", "JUR-MDO-%");
  const maks = (data ?? []).reduce((m, r) => Math.max(m, Number(String(r.nomor_induk).slice(8)) || 0), 0);
  return `JUR-MDO-${String(maks + 1).padStart(2, "0")}`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Metode tidak didukung" }, 405);

  // Pastikan pemanggil adalah admin (memakai JWT pemanggil, bukan service role).
  const pemanggil = createClient(URL_SB, ANON, {
    auth: { persistSession: false },
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
  const { data: isAdmin } = await pemanggil.rpc("adalah_admin");
  if (isAdmin !== true) return json({ error: "Hanya admin yang dapat mengelola akun juri." }, 403);
  const { data: idProfilAdmin } = await pemanggil.rpc("profil_saya_id");

  // deno-lint-ignore no-explicit-any
  let body: Record<string, any>;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Permintaan tidak valid" }, 400);
  }
  const redirectTo = typeof body.redirectTo === "string" ? body.redirectTo : undefined;

  if (body.aksi === "tambah") {
    const nama = teks(body.nama, 50);
    const email = String(body.email ?? "").trim().toLowerCase();
    let nomor = String(body.nomor ?? "").replace(/\s+/g, "").toUpperCase();
    if (!nama || nama.length < 3) return json({ error: "Nama juri minimal 3 karakter." }, 400);
    if (!POLA_EMAIL.test(email)) return json({ error: "Email juri tidak valid." }, 400);
    if (nomor && !POLA_NOMOR.test(nomor)) return json({ error: "NIP / ID juri tidak valid (5–30 huruf/angka)." }, 400);

    if (nomor) {
      const { data: ada } = await admin.from("Profil_Pengguna").select("id").eq("nomor_induk", nomor).maybeSingle();
      if (ada) return json({ error: "NIP / ID tersebut sudah dipakai akun lain." }, 409);
    } else {
      nomor = await idJuriBaru();
    }
    const { data: emailAda } = await admin.from("Profil_Pengguna").select("id").eq("email", email).limit(1).maybeSingle();
    if (emailAda) return json({ error: "Email tersebut sudah terdaftar." }, 409);

    const { data: undangan, error: errUndang } = await admin.auth.admin.inviteUserByEmail(email, {
      redirectTo,
      data: { peran: "juri", nama },
    });
    if (errUndang || !undangan.user) {
      console.error(errUndang);
      const sudah = /already|registered|exists/i.test(errUndang?.message ?? "");
      return json({ error: sudah ? "Email tersebut sudah terdaftar." : "Gagal mengirim email undangan." }, sudah ? 409 : 500);
    }
    const uid = undangan.user.id;

    const { data: profil, error: errProfil } = await admin
      .from("Profil_Pengguna")
      .insert({
        id_auth: uid, nama_lengkap: nama, email, peran: "juri", nomor_induk: nomor,
        unit_kerja: teks(body.instansi, 100), status_aktif: true,
      })
      .select("id")
      .single();
    if (errProfil || !profil) {
      console.error(errProfil);
      await admin.auth.admin.deleteUser(uid);
      return json({ error: "Gagal menyimpan profil juri." }, 500);
    }

    const { data: juri, error: errJuri } = await admin
      .from("Juri")
      .insert({
        id_profil: profil.id,
        instansi: teks(body.instansi, 150),
        kategori: teks(body.kategori, 30),
        peran_juri: teks(body.peranJuri, 100),
        bidang_keahlian: teks(body.bidang, 200),
        nomor_sk: teks(body.nomorSk, 100),
        status: "aktif",
      })
      .select("id")
      .single();
    if (errJuri || !juri) {
      console.error(errJuri);
      await admin.from("Profil_Pengguna").delete().eq("id", profil.id);
      await admin.auth.admin.deleteUser(uid);
      return json({ error: "Gagal menyimpan data juri." }, 500);
    }

    console.log(`juri ${juri.id} dibuat oleh profil ${idProfilAdmin}`);
    return json({ ok: true, idJuri: juri.id, nomor });
  }

  if (body.aksi === "kirim-ulang") {
    const idJuri = Number(body.idJuri);
    if (!Number.isInteger(idJuri) || idJuri <= 0) return json({ error: "Juri tidak valid." }, 400);
    const { data: j } = await admin
      .from("Juri")
      .select("status, Profil_Pengguna!inner(email, id_auth)")
      .eq("id", idJuri)
      .maybeSingle();
    // deno-lint-ignore no-explicit-any
    const p = (j as any)?.Profil_Pengguna;
    if (!j || !p?.email || !p?.id_auth) return json({ error: "Juri tidak ditemukan." }, 404);
    if (j.status !== "aktif") return json({ error: "Aktifkan juri terlebih dahulu." }, 400);

    const { data: u } = await admin.auth.admin.getUserById(p.id_auth);
    if (u.user && !u.user.email_confirmed_at) {
      const { error } = await admin.auth.admin.inviteUserByEmail(p.email, { redirectTo });
      if (error) {
        console.error(error);
        return json({ error: "Gagal mengirim ulang undangan." }, 500);
      }
      return json({ ok: true, jenis: "undangan" });
    }
    const anon = createClient(URL_SB, ANON, { auth: { persistSession: false } });
    const { error } = await anon.auth.resetPasswordForEmail(p.email, redirectTo ? { redirectTo } : undefined);
    if (error) {
      console.error(error);
      return json({ error: "Gagal mengirim tautan atur sandi." }, 500);
    }
    return json({ ok: true, jenis: "atur-ulang" });
  }

  return json({ error: "Aksi tidak dikenal" }, 400);
});
