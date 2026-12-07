// Edge Function: login & lupa sandi memakai nomor induk, bukan email.
//   siswa    -> NISN (Siswa.nisn)
//   guru     -> NUPTK (Guru.nuptk)
//   petugas  -> NIP / ID Petugas (Profil_Pengguna.nomor_induk) untuk admin, juri, pimpinan
// Supabase Auth memakai email, jadi nomor induk dicari ke email di server
// (dengan service role) agar email pengguna tidak pernah terekspos ke klien.
//
// Mode 'otomatis' (halaman Masuk tunggal): cukup { aksi, jenis: 'otomatis', nomor, password }.
//   Server mencari nomor itu sebagai NISN, NUPTK, atau NIP/ID petugas, lalu mengembalikan peran
//   akun yang cocok bersama token sesi.
//
// Body: { aksi: 'login' | 'lupa-sandi', jenis?: 'siswa' | 'guru' | 'petugas' | 'otomatis',
//         nisn?, nuptk?, nomor?, peran? ('admin' | 'juri' | 'pimpinan'), password?, redirectTo? }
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
const admin = createClient(URL_SB, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});
const anonClient = () =>
  createClient(URL_SB, Deno.env.get("SUPABASE_ANON_KEY")!, { auth: { persistSession: false } });

const JENIS = {
  siswa: { label: "NISN", pola: /^\d{10}$/, pesanPola: "NISN harus 10 digit angka" },
  guru: { label: "NUPTK", pola: /^\d{16}$/, pesanPola: "NUPTK harus 16 digit angka" },
  petugas: { label: "NIP / ID", pola: /^[A-Z0-9][A-Z0-9.\-]{4,29}$/, pesanPola: "NIP / ID tidak valid" },
} as const;
type Jenis = keyof typeof JENIS;

const PERAN_PETUGAS = ["admin", "juri", "pimpinan"] as const;

interface Akun { email: string; aktif: boolean }

async function akunDari(jenis: Jenis, nomor: string, peran: string): Promise<Akun | null> {
  if (jenis === "petugas") {
    const { data } = await admin
      .from("Profil_Pengguna")
      .select("email, status_aktif")
      .eq("nomor_induk", nomor)
      .eq("peran", peran)
      .maybeSingle();
    return data?.email ? { email: data.email, aktif: data.status_aktif === true } : null;
  }
  const tabel = jenis === "guru" ? "Guru" : "Siswa";
  const kolom = jenis === "guru" ? "nuptk" : "nisn";
  const { data, error } = await admin
    .from(tabel)
    // Guru/Siswa punya 2 FK ke Profil_Pengguna (id_profil & diverifikasi_oleh): sebutkan FK-nya.
    .select(`Profil_Pengguna!${tabel}_id_profil_fkey!inner(email)`)
    .eq(kolom, nomor)
    .maybeSingle();
  if (error) console.error("akunDari", tabel, error.code, error.message); // tanpa data pribadi
  // deno-lint-ignore no-explicit-any
  const email = (data as any)?.Profil_Pengguna?.email ?? null;
  // Status akun siswa/guru diperiksa oleh aplikasi (halaman status), bukan di sini.
  return email ? { email, aktif: true } : null;
}

/* ---------- Mode otomatis: satu kolom untuk semua peran ---------- */

interface Kandidat { email: string; aktif: boolean; peran: string }

const TUJUAN_RESET: Record<string, string> = {
  siswa: "/siswaubahsandi",
  guru: "/gurukatasandi",
  admin: "/adminlogin",
  juri: "/jurilupasandi",
  pimpinan: "/loginpimpinan",
};

async function kandidatOtomatis(nomor: string): Promise<Kandidat[]> {
  const hasil: Kandidat[] = [];
  if (JENIS.siswa.pola.test(nomor)) {
    const a = await akunDari("siswa", nomor, "");
    if (a) hasil.push({ ...a, peran: "siswa" });
  }
  if (JENIS.guru.pola.test(nomor)) {
    const a = await akunDari("guru", nomor, "");
    if (a) hasil.push({ ...a, peran: "guru" });
  }
  if (JENIS.petugas.pola.test(nomor)) {
    const { data } = await admin
      .from("Profil_Pengguna")
      .select("email, status_aktif, peran")
      .eq("nomor_induk", nomor)
      .in("peran", PERAN_PETUGAS as unknown as string[]);
    for (const p of data ?? []) {
      if (p.email) hasil.push({ email: p.email, aktif: p.status_aktif === true, peran: p.peran });
    }
  }
  // Satu email bisa muncul dua kali (mis. NUPTK sama dengan nomor_induk): ambil yang pertama.
  return hasil.filter((k, i) => hasil.findIndex((x) => x.email === k.email) === i);
}

async function tanganiOtomatis(body: { aksi?: string; nomor?: string; password?: string; asal?: string }) {
  const nomor = String(body.nomor ?? "").trim().replace(/\s+/g, "").toUpperCase();
  if (!/^[A-Z0-9][A-Z0-9.\-]{4,29}$/.test(nomor)) return json({ error: "Nomor induk tidak valid" }, 400);
  const salah = "Nomor induk atau kata sandi salah";

  if (body.aksi === "login") {
    const password = String(body.password ?? "");
    if (!password) return json({ error: "Kata sandi wajib diisi" }, 400);
    const daftar = await kandidatOtomatis(nomor);
    for (const k of daftar) {
      const { data, error } = await anonClient().auth.signInWithPassword({ email: k.email, password });
      if (error || !data.session) {
        if (error?.code === "email_not_confirmed") {
          return json({ error: "Email belum dikonfirmasi. Periksa kotak masuk email Anda." }, 403);
        }
        continue;
      }
      if (!k.aktif) {
        await admin.auth.admin.signOut(data.session.access_token).catch(() => {});
        return json({ error: "Akun Anda dinonaktifkan. Hubungi administrator SIKARYA." }, 403);
      }
      return json({ access_token: data.session.access_token, refresh_token: data.session.refresh_token, peran: k.peran });
    }
    return json({ error: salah }, 401);
  }

  if (body.aksi === "lupa-sandi") {
    const asal = /^https?:\/\/[^/\s]+$/i.test(String(body.asal ?? "")) ? String(body.asal) : "";
    for (const k of await kandidatOtomatis(nomor)) {
      if (!k.aktif) continue;
      const redirectTo = asal ? asal + (TUJUAN_RESET[k.peran] ?? "/pilihlogin") : undefined;
      await anonClient().auth.resetPasswordForEmail(k.email, redirectTo ? { redirectTo } : undefined);
    }
    return json({ ok: true });
  }
  return json({ error: "Aksi tidak dikenal" }, 400);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Metode tidak didukung" }, 405);

  let body: {
    aksi?: string; jenis?: string; nisn?: string; nuptk?: string; nomor?: string;
    peran?: string; password?: string; redirectTo?: string;
  };
  try {
    body = await req.json();
  } catch {
    return json({ error: "Permintaan tidak valid" }, 400);
  }

  if (body.jenis === "otomatis") return await tanganiOtomatis(body as { aksi?: string; nomor?: string; password?: string; asal?: string });

  const jenis: Jenis = body.jenis === "guru" ? "guru" : body.jenis === "petugas" ? "petugas" : "siswa";
  const j = JENIS[jenis];
  const mentah = jenis === "guru" ? body.nuptk : jenis === "petugas" ? body.nomor : body.nisn;
  const nomor = String(mentah ?? "").trim().replace(/\s+/g, "").toUpperCase();
  if (!j.pola.test(nomor)) return json({ error: j.pesanPola }, 400);

  const peran = String(body.peran ?? "");
  if (jenis === "petugas" && !(PERAN_PETUGAS as readonly string[]).includes(peran)) {
    return json({ error: "Peran tidak valid" }, 400);
  }

  if (body.aksi === "login") {
    const password = String(body.password ?? "");
    if (!password) return json({ error: "Kata sandi wajib diisi" }, 400);
    const akun = await akunDari(jenis, nomor, peran);
    const salah = `${j.label} atau kata sandi salah`;
    // Pesan sama untuk nomor tidak ada & sandi salah (cegah enumerasi).
    if (!akun) return json({ error: salah }, 401);

    const { data, error } = await anonClient().auth.signInWithPassword({ email: akun.email, password });
    if (error || !data.session) {
      if (error?.code === "email_not_confirmed") {
        return json({ error: "Email belum dikonfirmasi. Periksa kotak masuk email Anda." }, 403);
      }
      return json({ error: salah }, 401);
    }
    // Akun petugas yang dinonaktifkan tidak boleh masuk (dicek setelah sandi benar).
    if (!akun.aktif) {
      await admin.auth.admin.signOut(data.session.access_token).catch(() => {});
      return json({ error: "Akun Anda dinonaktifkan. Hubungi administrator SIKARYA." }, 403);
    }
    return json({ access_token: data.session.access_token, refresh_token: data.session.refresh_token });
  }

  if (body.aksi === "lupa-sandi") {
    const akun = await akunDari(jenis, nomor, peran);
    if (akun && akun.aktif) {
      await anonClient().auth.resetPasswordForEmail(akun.email, body.redirectTo ? { redirectTo: body.redirectTo } : undefined);
    }
    // Selalu "ok" agar tidak membocorkan nomor mana yang terdaftar.
    return json({ ok: true });
  }

  return json({ error: "Aksi tidak dikenal" }, 400);
});
