// Edge Function: pendaftaran akun guru + unggah Surat Tugas / SK.
// Guru belum punya sesi saat mendaftar (email harus dikonfirmasi dulu), jadi
// berkas SK diunggah di server memakai service role ke folder milik akun baru.
//
// Body: multipart/form-data
//   nuptk, nik, nama, cabdin, id_sekolah, mapel, wa, email, sandi, redirectTo?, berkas (PDF/JPG/PNG, maks 2 MB)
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
const admin = createClient(URL_SB, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const BUCKET = "berkas-siswa"; // bucket berkas pengguna (folder per akun)
const TIPE_OK = ["application/pdf", "image/jpeg", "image/png"];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Metode tidak didukung" }, 405);

  let fd: FormData;
  try {
    fd = await req.formData();
  } catch {
    return json({ error: "Permintaan tidak valid" }, 400);
  }
  const ambil = (k: string) => String(fd.get(k) ?? "").trim();
  const d = {
    nuptk: ambil("nuptk"), nik: ambil("nik"), nama: ambil("nama"), cabdin: ambil("cabdin"),
    id_sekolah: ambil("id_sekolah"), mapel: ambil("mapel"), wa: ambil("wa"), email: ambil("email"),
  };
  const sandi = String(fd.get("sandi") ?? "");
  const berkas = fd.get("berkas");

  if (!/^\d{16}$/.test(d.nuptk)) return json({ error: "NUPTK harus 16 digit angka" }, 400);
  if (!/^\d{16}$/.test(d.nik)) return json({ error: "NIK harus 16 digit angka" }, 400);
  if (d.nama.length < 3 || d.mapel.length < 2 || !d.cabdin) return json({ error: "Data belum lengkap" }, 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) return json({ error: "Format email belum benar" }, 400);
  if (sandi.length < 8) return json({ error: "Kata sandi minimal 8 karakter" }, 400);
  if (!(berkas instanceof File) || !TIPE_OK.includes(berkas.type) || berkas.size > 2 * 1024 * 1024) {
    return json({ error: "Surat Tugas / SK harus PDF, JPG, atau PNG maksimal 2 MB" }, 400);
  }

  const { data: sekolah } = await admin.from("Sekolah").select("id").eq("id", Number(d.id_sekolah)).maybeSingle();
  if (!sekolah) return json({ error: "Pilih sekolah dari daftar" }, 400);

  const { data: ada } = await admin.from("Guru").select("id").eq("nuptk", d.nuptk).maybeSingle();
  if (ada) return json({ error: "NUPTK sudah terdaftar. Silakan masuk atau hubungi admin." }, 409);

  // signUp memakai anon key agar email konfirmasi terkirim seperti biasa.
  const anon = createClient(URL_SB, Deno.env.get("SUPABASE_ANON_KEY")!, { auth: { persistSession: false } });
  const redirectTo = ambil("redirectTo") || undefined;
  const { data: daftar, error } = await anon.auth.signUp({
    email: d.email,
    password: sandi,
    options: { emailRedirectTo: redirectTo, data: { peran: "guru", ...d } },
  });
  if (error || !daftar.user) return json({ error: "Pendaftaran gagal. Periksa data lalu coba lagi." }, 400);
  if (daftar.user.identities?.length === 0) return json({ error: "Email sudah terdaftar. Silakan masuk." }, 409);

  const uid = daftar.user.id;
  const aman = berkas.name.replace(/[^a-zA-Z0-9._-]+/g, "_");
  const path = `${uid}/sk-guru/${Date.now()}-${aman}`;
  const up = await admin.storage.from(BUCKET).upload(path, berkas, { contentType: berkas.type });
  if (!up.error) {
    const { data: profil } = await admin.from("Profil_Pengguna").select("id").eq("id_auth", uid).single();
    if (profil) await admin.from("Guru").update({ lokasi_sk: path }).eq("id_profil", profil.id);
  }

  return json({ ok: true, noReg: "REG-GURU-" + uid.slice(0, 8).toUpperCase(), berkasTersimpan: !up.error });
});
