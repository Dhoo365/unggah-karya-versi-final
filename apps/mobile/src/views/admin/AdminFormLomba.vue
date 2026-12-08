<template>
  <ion-page>
    <ion-content :fullscreen="true" class="fl-content">
      <div class="fl">
        <AppTopbar :judul="idLomba ? 'Ubah Lomba' : 'Buat Lomba Baru'" :subjudul="subjudul" kembali @kembali="tutup" />

        <p v-if="memuat" class="fl__memuat">Memuat data lomba...</p>

        <form v-else class="fl__body" @submit.prevent>
          <!-- Status & aturan perubahan -->
          <section v-if="idLomba" class="aturan" :class="'aturan--' + (lama?.status ?? 'draf')">
            <div class="aturan__head">
              <ion-icon :icon="kunciAktif ? lockClosedOutline : informationCircleOutline" />
              <b>Status: {{ LABEL_STATUS[lama?.status ?? 'draf'] }}</b>
              <span v-if="lama?.terisi" class="aturan__peserta">{{ lama.terisi }} peserta terdaftar</span>
            </div>
            <ul class="aturan__list">
              <li v-for="a in aturanAktif" :key="a">{{ a }}</li>
            </ul>
          </section>

          <section v-else class="info">
            <ion-icon :icon="trophyOutline" />
            <p>
              Lengkapi data di bawah lalu <b>Simpan Draf</b> untuk dilanjutkan nanti, atau <b>Publikasikan</b> agar lomba
              tampil di portal sekolah, guru, dan siswa.
            </p>
          </section>

          <!-- Kelengkapan -->
          <section class="lengkap">
            <div class="lengkap__head">
              <b>Kelengkapan data</b>
              <span :class="{ 'lengkap__siap': siapPublikasi }">{{ siapPublikasi ? 'Siap dipublikasikan' : `${jumlahLengkap} dari ${BAGIAN_WAJIB} bagian wajib` }}</span>
            </div>
            <div class="lengkap__bar"><i :style="{ width: (jumlahLengkap / BAGIAN_WAJIB) * 100 + '%' }"></i></div>
            <div class="lengkap__daftar">
              <button v-for="b in bagian" :key="b.id" type="button" class="lengkap__item" :class="'lengkap__item--' + b.keadaan" @click="keBagian(b.id)">
                <ion-icon :icon="b.keadaan === 'ok' ? checkmarkCircle : b.keadaan === 'opsional' ? ellipseOutline : alertCircleOutline" />
                <span>{{ b.no }}. {{ b.label }}</span>
              </button>
            </div>
          </section>

          <!-- 1. Informasi umum -->
          <section id="bagian-info" class="kartu">
            <h2 class="kartu__judul"><span class="no">1</span> Informasi Lomba<ion-icon v-if="ok('info')" class="kartu__ok" :icon="checkmarkCircle" /></h2>

            <label class="field">
              <span class="field__label">Nama lomba <i>*</i></span>
              <input v-model.trim="f.judul" class="input" type="text" maxlength="150" placeholder="Mis. FLS2N Kota Manado 2027" :disabled="kunciSelesai" />
            </label>

            <label class="field">
              <span class="field__label">Kategori</span>
              <input v-model.trim="f.kategori" class="input" type="text" list="daftar-kategori" placeholder="Mis. Seni & Budaya" :disabled="kunciSelesai" />
              <datalist id="daftar-kategori">
                <option v-for="k in KATEGORI" :key="k" :value="k" />
              </datalist>
            </label>

            <label class="field">
              <span class="field__label">Deskripsi singkat</span>
              <textarea v-model="f.deskripsi" class="input input--area" rows="3" maxlength="600" placeholder="Tujuan dan gambaran umum lomba"></textarea>
            </label>

            <div class="field">
              <span class="field__label">Jenjang peserta <i>*</i></span>
              <div class="chips">
                <button
                  v-for="j in JENJANG_LOMBA"
                  :key="j.kode"
                  type="button"
                  class="chip"
                  :class="{ 'chip--on': f.jenjang.includes(j.kode) }"
                  :disabled="kunciSelesai || (kunciPeserta && !!lama?.jenjang.includes(j.kode))"
                  @click="toggle(f.jenjang, j.kode)"
                >
                  <ion-icon v-if="f.jenjang.includes(j.kode)" :icon="checkmarkOutline" /> {{ j.label }}
                </button>
              </div>
            </div>

            <div class="field">
              <span class="field__label">Poster lomba</span>
              <div class="poster">
                <img v-if="posterUrl" :src="posterUrl" alt="Pratinjau poster lomba" class="poster__img" />
                <div v-else class="poster__kosong"><ion-icon :icon="imageOutline" /><small>Belum ada poster</small></div>
                <div class="poster__aksi">
                  <button type="button" class="btn btn--line" @click="pilihPoster"><ion-icon :icon="cloudUploadOutline" /> {{ posterUrl ? 'Ganti poster' : 'Pilih gambar' }}</button>
                  <small class="hint">JPG/PNG, maks. 5 MB. Tampil di halaman lomba siswa & guru.</small>
                </div>
              </div>
            </div>
          </section>

          <!-- 2. Tahapan & jadwal -->
          <section id="bagian-jadwal" class="kartu">
            <h2 class="kartu__judul"><span class="no">2</span> Tahapan &amp; Jadwal<ion-icon v-if="ok('jadwal')" class="kartu__ok" :icon="checkmarkCircle" /></h2>
            <p class="kartu__sub">Setiap tahap punya tanggal sendiri. Siswa hanya bisa mendaftar dan mengunggah karya di dalam periodenya.</p>

            <div class="garis-waktu">
            <div v-for="(t, ti) in TAHAPAN" :key="t.kode" class="tahap" :class="'tahap--' + (keadaan[t.kode] ?? 'kosong')">
              <div class="tahap__head">
                <i class="tahap__dot">{{ ti + 1 }}</i>
                <b>{{ t.label }}<i v-if="t.wajib" class="wajib">*</i></b>
                <span v-if="idLomba && keadaan[t.kode] === 'berjalan'" class="tahap__badge">Berjalan</span>
                <span v-else-if="durasi(t)" class="tahap__durasi">{{ durasi(t) }}</span>
              </div>
              <small class="tahap__ket">{{ t.ket }}</small>
              <div v-if="t.kode === 'pengumuman'" class="tahap__tgl">
                <label>
                  <span>Tanggal</span>
                  <InputTanggal v-model="f.jadwal.pengumuman" judul="Tanggal pengumuman hasil" :min="minTanggal('pengumuman')" :disabled="kunciSelesai" />
                </label>
              </div>
              <template v-else-if="t.kode === 'penjurian'">
                <div class="pilih-hari" role="radiogroup" aria-label="Lama penjurian">
                  <button type="button" role="radio" :aria-checked="juriSehari" :class="{ aktif: juriSehari }" :disabled="kunciSelesai" @click="aturJuriSehari(true)">1 hari</button>
                  <button type="button" role="radio" :aria-checked="!juriSehari" :class="{ aktif: !juriSehari }" :disabled="kunciSelesai" @click="aturJuriSehari(false)">Lebih dari 1 hari</button>
                </div>
                <div class="tahap__tgl" :class="{ 'tahap__tgl--satu': juriSehari }">
                  <label>
                    <span>{{ juriSehari ? 'Tanggal penjurian' : 'Mulai' }}</span>
                    <InputTanggal v-model="f.jadwal.mulaiPenjurian" judul="Tanggal penjurian" :min="minTanggal('mulaiPenjurian')" :disabled="kunciSelesai" />
                  </label>
                  <label v-if="!juriSehari">
                    <span>Selesai</span>
                    <InputTanggal v-model="f.jadwal.selesaiPenjurian" judul="Selesai penjurian" :min="f.jadwal.mulaiPenjurian || minTanggal('selesaiPenjurian')" :disabled="kunciSelesai" />
                  </label>
                </div>
              </template>
              <div v-else class="tahap__tgl">
                <label>
                  <span>Mulai</span>
                  <InputTanggal v-model="f.jadwal[t.mulai]" :judul="`Mulai ${t.label.toLowerCase()}`" :min="minTanggal(t.mulai)" :disabled="kunciSelesai" />
                </label>
                <label>
                  <span>{{ t.kode === 'unggah' ? 'Batas tanggal' : 'Selesai' }}</span>
                  <InputTanggal v-model="f.jadwal[t.selesai]" :judul="t.kode === 'unggah' ? 'Batas unggah karya' : `Selesai ${t.label.toLowerCase()}`" :min="minTanggal(t.selesai)" :disabled="kunciSelesai" />
                </label>
                <label v-if="t.kode === 'unggah'" class="tahap__jam">
                  <span>Jam batas unggah (WITA)</span>
                  <InputTanggal v-model="f.jadwal.jamBatasUnggah" jenis="jam" judul="Jam batas unggah karya" :boleh-kosong="false" :disabled="kunciSelesai" />
                  <small>Ditentukan Dikda. Lewat jam ini siswa tidak bisa lagi mengunggah.</small>
                </label>
              </div>
            </div>
            </div>
            <button type="button" class="btn btn--soft btn--sm" :disabled="kunciSelesai" @click="isiOtomatis">
              <ion-icon :icon="flashOutline" /> Isi tanggal yang kosong secara otomatis
            </button>
            <p v-if="galatJadwal" class="galat"><ion-icon :icon="alertCircleOutline" /> {{ galatJadwal }}</p>
          </section>

          <!-- 3. Kuota -->
          <section id="bagian-kuota" class="kartu">
            <h2 class="kartu__judul"><span class="no">3</span> Kuota Peserta <small class="opsional">opsional</small></h2>
            <div class="dua">
              <label class="field">
                <span class="field__label">Maks. per sekolah tiap bidang</span>
                <input v-model.number="f.kuota" class="input" type="number" min="1" placeholder="Bebas" :disabled="kunciSelesai" />
              </label>
              <label class="field">
                <span class="field__label">Maks. total seluruh lomba</span>
                <input v-model.number="f.kuotaTotal" class="input" type="number" min="1" placeholder="Bebas" :disabled="kunciSelesai" />
              </label>
            </div>
            <small class="hint">Kosongkan bila tidak dibatasi. Setelah ada peserta, kuota hanya boleh dinaikkan.</small>
          </section>

          <!-- 4. Bidang lomba -->
          <section id="bagian-bidang" class="kartu">
            <h2 class="kartu__judul"><span class="no">4</span> Bidang / Cabang Lomba <i class="wajib">*</i><ion-icon v-if="ok('bidang')" class="kartu__ok" :icon="checkmarkCircle" /></h2>
            <p class="kartu__sub">Siswa memilih salah satu bidang saat mendaftar. Mis. lomba seni: Tari Kreasi, Vokal Solo, Lukis.</p>

            <article v-for="(b, i) in f.bidang" :key="b.kunci" class="bidang">
              <div class="bidang__head">
                <span class="bidang__no">{{ i + 1 }}</span>
                <input v-model.trim="b.nama" class="input input--plain" type="text" maxlength="100" placeholder="Nama bidang, mis. Tari Kreasi" />
                <button
                  type="button"
                  class="ikon ikon--hapus"
                  :aria-label="'Hapus bidang ' + (b.nama || i + 1)"
                  :disabled="b.peserta > 0 || kunciBidang"
                  @click="hapusBidang(i)"
                >
                  <ion-icon :icon="trashOutline" />
                </button>
              </div>
              <p v-if="b.peserta" class="bidang__info"><ion-icon :icon="lockClosedOutline" /> {{ b.peserta }} peserta — bentuk karya & jenis peserta dikunci.</p>
              <textarea v-model="b.deskripsi" class="input input--area" rows="2" maxlength="400" placeholder="Ketentuan singkat bidang (opsional)"></textarea>

              <span class="mini-label">Peserta</span>
              <div class="seg">
                <button
                  v-for="(label, k) in LABEL_JENIS_PESERTA"
                  :key="k"
                  type="button"
                  class="seg__item"
                  :class="{ 'seg__item--on': b.jenisPeserta === k }"
                  :disabled="b.peserta > 0"
                  @click="pilihJenisPeserta(b, k)"
                >
                  <ion-icon :icon="k === 'tim' ? peopleOutline : personOutline" /> {{ label }}
                </button>
              </div>

              <div v-if="b.jenisPeserta === 'tim'" class="anggota">
                <span class="mini-label">Jumlah anggota per kelompok</span>
                <div class="anggota__baris">
                  <label>
                    <span>Minimal</span>
                    <input v-model.number="b.minAnggota" class="input" type="number" inputmode="numeric" min="2" max="50" placeholder="2" :disabled="b.peserta > 0" />
                  </label>
                  <span class="anggota__sd">s.d.</span>
                  <label>
                    <span>Maksimal</span>
                    <input v-model.number="b.maksAnggota" class="input" type="number" inputmode="numeric" min="2" max="50" placeholder="5" :disabled="b.peserta > 0" />
                  </label>
                  <span class="anggota__sd">orang</span>
                </div>
                <small class="anggota__ket">Termasuk ketua. Isi sama (mis. 3 s.d. 3) bila jumlahnya harus pas.</small>
              </div>

              <span class="mini-label">Bentuk karya yang dikumpulkan</span>
              <div class="chips">
                <button
                  v-for="(label, k) in LABEL_JENIS_KARYA"
                  :key="k"
                  type="button"
                  class="chip chip--sm"
                  :class="{ 'chip--on': b.jenisKarya.includes(k) }"
                  :disabled="b.peserta > 0"
                  @click="toggle(b.jenisKarya, k)"
                >
                  <ion-icon v-if="b.jenisKarya.includes(k)" :icon="checkmarkOutline" /> {{ label }}
                </button>
              </div>

              <div class="kriteria">
                <div class="kriteria__head">
                  <span class="mini-label"><ion-icon :icon="clipboardOutline" /> Kriteria penilaian</span>
                  <span v-if="b.kriteria.length" class="kriteria__total" :class="totalBobot(b) === 100 ? 'kriteria__total--ok' : 'kriteria__total--kurang'">
                    Total {{ totalBobot(b) }}%
                  </span>
                </div>
                <div v-for="(k, ki) in b.kriteria" :key="ki" class="kriteria__baris">
                  <span class="kriteria__no">{{ ki + 1 }}</span>
                  <input v-model.trim="k.judul" class="input" type="text" maxlength="150" placeholder="Nama kriteria, mis. Orisinalitas" :disabled="kunciSelesai" />
                  <span class="kriteria__bobot">
                    <input v-model.number="k.bobot" class="input" type="number" inputmode="numeric" min="1" max="100" placeholder="0" :disabled="kunciSelesai" />
                    <i>%</i>
                  </span>
                  <button type="button" class="ikon ikon--hapus ikon--kecil" :aria-label="`Hapus kriteria ${ki + 1}`" :disabled="kunciSelesai" @click="b.kriteria.splice(ki, 1)">
                    <ion-icon :icon="closeOutline" />
                  </button>
                </div>
                <div class="kriteria__aksi">
                  <button type="button" class="btn btn--soft btn--sm" :disabled="kunciSelesai || b.kriteria.length >= 20" @click="tambahKriteria(b)">
                    <ion-icon :icon="addCircleOutline" /> Tambah kriteria
                  </button>
                  <button v-if="b.kriteria.length > 1 && totalBobot(b) !== 100" type="button" class="link-btn" :disabled="kunciSelesai" @click="ratakanBobot(b)">
                    Bagi bobot rata
                  </button>
                </div>
                <small class="kriteria__ket">
                  {{ b.kriteria.length ? (totalBobot(b) === 100 ? 'Bobot sudah 100%.' : `Total bobot harus tepat 100% (kurang ${100 - totalBobot(b)}%).`) : 'Boleh dikosongkan dulu dan diatur nanti di menu Kriteria.' }}
                  Passing grade & indikator bisa diatur di menu Kriteria.
                </small>
              </div>

              <div class="juri-bidang">
                <span class="mini-label"><ion-icon :icon="hammerOutline" /> Dewan juri bidang ini</span>
                <p v-if="!juriAktif.length" class="juri-bidang__kosong">
                  Belum ada akun juri aktif.
                  <button type="button" class="link-btn" @click="buka(ADMIN_ROUTES.juriBaru, 'Tambah juri baru')">Tambah juri baru</button>
                </p>
                <template v-else>
                  <!-- Juri terpilih -->
                  <div v-if="b.juri.length" class="juri-pilihan">
                    <span v-for="j in juriTerpilih(b)" :key="j.id" class="juri-tag">
                      <span class="juri-tag__teks">{{ j.nama }}</span>
                      <i v-if="statusJuri(b, j.id)" class="juri-status" :class="'juri-status--' + statusJuri(b, j.id)">
                        {{ LABEL_PENUGASAN[statusJuri(b, j.id)!] }}
                      </i>
                      <button type="button" class="juri-tag__hapus" :aria-label="`Hapus juri ${j.nama}`" :disabled="kunciSelesai" @click="toggle(b.juri, j.id)">
                        <ion-icon :icon="closeOutline" />
                      </button>
                    </span>
                  </div>

                  <!-- Dropdown pilih juri -->
                  <button
                    type="button"
                    class="juri-dropdown"
                    :class="{ 'juri-dropdown--buka': b.bukaJuri }"
                    :aria-expanded="!!b.bukaJuri"
                    :disabled="kunciSelesai"
                    @click="b.bukaJuri = !b.bukaJuri"
                  >
                    <ion-icon :icon="personAddOutline" />
                    <span>{{ b.juri.length ? `${b.juri.length} juri dipilih — ubah pilihan` : 'Pilih juri' }}</span>
                    <ion-icon class="juri-dropdown__panah" :icon="chevronDownOutline" />
                  </button>

                  <div v-if="b.bukaJuri" class="juri-panel">
                    <label v-if="juriAktif.length > 5" class="juri-cari">
                      <ion-icon :icon="searchOutline" />
                      <input v-model="b.cariJuri" type="search" placeholder="Cari nama / keahlian juri" />
                    </label>
                    <div class="juri-list" role="group" :aria-label="`Juri bidang ${b.nama}`">
                      <button
                        v-for="j in daftarJuri(b)"
                        :key="j.id"
                        type="button"
                        role="checkbox"
                        :aria-checked="b.juri.includes(j.id)"
                        class="juri-baris"
                        :class="{ 'juri-baris--on': b.juri.includes(j.id) }"
                        @click="toggle(b.juri, j.id)"
                      >
                        <span class="juri-baris__cek"><ion-icon v-if="b.juri.includes(j.id)" :icon="checkmarkOutline" /></span>
                        <span class="juri-baris__teks">
                          <b>{{ j.nama }}</b>
                          <small>{{ j.bidangKeahlian || j.instansi || 'Dewan juri' }}</small>
                        </span>
                      </button>
                      <p v-if="!daftarJuri(b).length" class="juri-list__kosong">Tidak ada juri yang cocok.</p>
                    </div>
                    <button type="button" class="juri-panel__selesai" @click="b.bukaJuri = false">Selesai</button>
                  </div>

                  <small class="juri-bidang__ket">Permintaan menilai dikirim ke juri saat lomba disimpan.</small>
                </template>
              </div>
            </article>

            <button type="button" class="btn btn--dashed" :disabled="kunciBidang" @click="tambahBidang">
              <ion-icon :icon="addCircleOutline" /> Tambah bidang
            </button>
            <small v-if="kunciBidang" class="hint">Lomba sudah masuk tahap penjurian/selesai: bidang tidak bisa ditambah atau dihapus.</small>
          </section>

          <!-- 5. Persyaratan & juknis -->
          <section id="bagian-juknis" class="kartu">
            <h2 class="kartu__judul"><span class="no">5</span> Persyaratan &amp; Juknis<ion-icon v-if="ok('juknis')" class="kartu__ok" :icon="checkmarkCircle" /></h2>

            <label class="field">
              <span class="field__label">Persyaratan peserta (satu baris satu syarat)</span>
              <textarea
                v-model="f.syarat"
                class="input input--area"
                rows="5"
                :disabled="kunciSelesai"
                placeholder="Siswa aktif kelas X–XII&#10;Didampingi guru pembimbing&#10;Karya orisinal, belum pernah dilombakan"
              ></textarea>
            </label>

            <div class="field">
              <span class="field__label">Petunjuk teknis (juknis) <i>*</i></span>
              <div class="berkas" role="button" tabindex="0" @click="pilihJuknis" @keyup.enter="pilihJuknis">
                <ion-icon :icon="documentTextOutline" />
                <div class="berkas__teks">
                  <b>{{ juknisFile?.name || (lama?.juknis ? namaBerkas(lama.juknis) : 'Pilih berkas PDF') }}</b>
                  <small>{{ juknisFile ? 'Akan diunggah saat disimpan' : lama?.juknis ? 'Ketuk untuk mengganti' : 'PDF, maks. 10 MB' }}</small>
                </div>
                <a v-if="lama?.juknis && !juknisFile" class="berkas__lihat" :href="urlDokumenLomba(lama.juknis)" target="_blank" rel="noopener" @click.stop>Lihat</a>
              </div>
            </div>
          </section>

          <!-- 6. Dewan juri -->
          <section id="bagian-juri" class="kartu kartu--juri">
            <h2 class="kartu__judul"><span class="no">6</span> Dewan Juri<ion-icon v-if="ok('juri')" class="kartu__ok" :icon="checkmarkCircle" /></h2>
            <p class="kartu__sub">
              Juri dipilih langsung di setiap bidang (bagian 4), boleh lebih dari satu juri per bidang.
              <template v-if="bidangTanpaJuri"> <b>{{ bidangTanpaJuri }} dari {{ f.bidang.filter((b) => b.nama).length }} bidang belum memiliki juri.</b></template>
              <template v-else-if="f.bidang.some((b) => b.nama)"> Semua bidang sudah memiliki juri.</template>
            </p>
            <button type="button" class="btn btn--line" @click="keBagian('bidang')">
              <ion-icon :icon="hammerOutline" /> Atur juri di bagian Bidang
            </button>
            <button type="button" class="btn btn--soft btn--sm" @click="keJuri">
              <ion-icon :icon="peopleOutline" /> Kelola akun juri
            </button>
          </section>

          <!-- 7. Sertifikat -->
          <section id="bagian-sertifikat" class="kartu">
            <h2 class="kartu__judul"><span class="no">7</span> Sertifikat <small class="opsional">opsional</small></h2>
            <p class="kartu__sub">
              Unggah desain sertifikat juara &amp; partisipasi buatan dinas. Nama siswa ditempel otomatis saat diunduh.
              Tanpa template, siswa mendapat sertifikat bawaan SIKARYA.
            </p>
            <button type="button" class="btn btn--line" :disabled="!idLomba" @click="buka(`${ADMIN_ROUTES.sertifikat}?lomba=${idLomba}`, 'Template sertifikat')">
              <ion-icon :icon="ribbonOutline" /> {{ idLomba ? 'Atur template sertifikat' : 'Simpan lomba terlebih dahulu' }}
            </button>
          </section>

          <p v-if="galat" class="galat galat--besar"><ion-icon :icon="alertCircleOutline" /> {{ galat }}</p>

          <small v-if="!lama || lama.status === 'draf'" class="hint hint--tengah">
            Draf belum terlihat oleh sekolah dan siswa. Setelah dipublikasikan, siswa &amp; guru menerima notifikasi lomba baru.
          </small>

          <!-- Aksi -->
          <div class="aksi">
            <template v-if="!lama || lama.status === 'draf'">
              <button type="button" class="btn btn--line btn--lg" @click="simpan(false)"><ion-icon :icon="saveOutline" /> Simpan Draf</button>
              <button type="button" class="btn btn--pri btn--lg" @click="simpan(true)"><ion-icon :icon="megaphoneOutline" /> Publikasikan</button>
            </template>
            <button v-else type="button" class="btn btn--pri btn--lg btn--full" @click="simpan(false)"><ion-icon :icon="saveOutline" /> Simpan Perubahan</button>
          </div>
        </form>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import AppTopbar from '../../components/AppTopbar.vue';
import { computed, reactive, ref, watch, onBeforeUnmount } from 'vue';
import { useRoute } from 'vue-router';
import { IonPage, IonContent, IonIcon, onIonViewWillEnter, useIonRouter } from '@ionic/vue';
import InputTanggal from '../../components/InputTanggal.vue';
import {
  lockClosedOutline, informationCircleOutline, checkmarkOutline, imageOutline, cloudUploadOutline, flashOutline,
  alertCircleOutline, trashOutline, peopleOutline, personOutline, hammerOutline, addCircleOutline, documentTextOutline,
  saveOutline, megaphoneOutline, trophyOutline, checkmarkCircle, ellipseOutline,
  ribbonOutline, clipboardOutline, closeOutline, searchOutline, personAddOutline, chevronDownOutline,
} from 'ionicons/icons';
import { useAdminAksi, ADMIN_ROUTES } from '../../composables/useAdminAksi';
import {
  ambilLombaAdmin, ambilDaftarJuri, buatLomba, ubahLomba, aturStatusLomba, simpanBidang, hapusBidangLomba,
  tugaskanJuri, hapusPenugasan, LABEL_PENUGASAN, type StatusPenugasan, ambilRubrik, simpanKriteria,
  unggahJuknis, unggahPoster, urlDokumenLomba, JENJANG_LOMBA,
  type LombaAdmin, type StatusLomba, type JuriAdmin, type DataLomba,
} from '../../services/adminService';
import { namaBerkas, PesanError } from '../../lib/supabase';
import { LABEL_JENIS_KARYA, LABEL_JENIS_PESERTA, type JenisKarya, type JenisPeserta } from '../../lib/jenisKarya';
import {
  TAHAPAN, JADWAL_KOSONG, daftarTahap, cekUrutanJadwal, hariIniWita, type JadwalLomba, type KodeTahap, type KeadaanTahap,
} from '../../lib/tahapanLomba';

const { kembali, jalankan, konfirmasi, pilihBerkas, toast, buka } = useAdminAksi();
const route = useRoute();
const ionRouter = useIonRouter();

const KATEGORI = ['Seni & Budaya', 'Sains & Riset', 'Literasi & Bahasa', 'Teknologi & Digital', 'Olahraga', 'Kewirausahaan'];
const LABEL_STATUS: Record<StatusLomba, string> = {
  draf: 'Draf (belum dipublikasikan)',
  dibuka: 'Dipublikasikan — pendaftaran & unggah karya',
  ditutup: 'Tahap penjurian',
  selesai: 'Selesai — hasil diumumkan',
};

interface KriteriaForm {
  id?: number | null;
  judul: string;
  bobot: number | '';
  min: number;
  singkat: string;
  indikator: string;
}

interface BidangForm {
  kunci: string;
  id?: number;
  nama: string;
  deskripsi: string;
  jenisPeserta: JenisPeserta;
  jenisKarya: JenisKarya[];
  peserta: number;
  /** Id juri yang dipilih untuk bidang ini. */
  juri: number[];
  /** Kata kunci pencarian juri & status dropdown (hanya tampilan). */
  cariJuri?: string;
  bukaJuri?: boolean;
  /** Rubrik penilaian bidang (nama & bobot; passing grade/indikator dari menu Kriteria tetap dipertahankan). */
  kriteria: KriteriaForm[];
  /** Rubrik tersimpan (JSON) untuk mendeteksi perubahan. */
  kriteriaAsal: string;
  minAnggota: number | null | '';
  maksAnggota: number | null | '';
}

const kosong = () => ({
  judul: '',
  kategori: '',
  deskripsi: '',
  jenjang: JENJANG_LOMBA.map((j) => j.kode),
  kuota: null as number | null | '',
  kuotaTotal: null as number | null | '',
  jadwal: { ...JADWAL_KOSONG } as JadwalLomba,
  syarat: '',
  bidang: [] as BidangForm[],
});

const f = reactive(kosong());
const lama = ref<LombaAdmin | null>(null);
const juriDb = ref<JuriAdmin[]>([]);
const bidangDihapus = ref<number[]>([]);
const posterFile = ref<File | null>(null);
const juknisFile = ref<File | null>(null);
const posterLokal = ref('');
const memuat = ref(false);
const galat = ref('');

const idLomba = computed(() => (route.params.id && route.params.id !== 'baru' ? Number(route.params.id) : 0));
const subjudul = computed(() => (lama.value ? lama.value.judul : 'Lengkapi semua data dalam satu kali isi'));

let kunciUrut = 0;
const bidangBaru = (): BidangForm => ({
  kunci: `b${++kunciUrut}`, nama: '', deskripsi: '', jenisPeserta: 'perorangan', jenisKarya: ['dokumen'], peserta: 0,
  minAnggota: null, maksAnggota: null, juri: [], kriteria: [], kriteriaAsal: '[]',
});

/* ---------- Kriteria penilaian per bidang ---------- */
const totalBobot = (b: BidangForm) => b.kriteria.reduce((n, k) => n + (Number(k.bobot) || 0), 0);
const rubrikJson = (b: BidangForm) =>
  JSON.stringify(b.kriteria.map((k) => ({ id: k.id ?? null, judul: k.judul.trim(), bobot: Number(k.bobot) || 0, min: k.min, singkat: k.singkat, indikator: k.indikator })));

function tambahKriteria(b: BidangForm) {
  const sisa = Math.max(0, 100 - totalBobot(b));
  b.kriteria.push({ id: null, judul: '', bobot: sisa || '', min: 0, singkat: '', indikator: '' });
}

/** Bagi 100% rata ke semua kriteria; sisa pembulatan diberikan ke kriteria pertama. */
function ratakanBobot(b: BidangForm) {
  const n = b.kriteria.length;
  if (!n) return;
  const dasar = Math.floor(100 / n);
  b.kriteria.forEach((k, i) => (k.bobot = dasar + (i === 0 ? 100 - dasar * n : 0)));
}

async function muatRubrikBidang() {
  await Promise.all(
    f.bidang.filter((b) => b.id).map(async (b) => {
      const r = await ambilRubrik(b.id!).catch(() => []);
      b.kriteria = r.map((k) => ({ id: k.id, judul: k.judul, bobot: k.bobot, min: k.min, singkat: k.singkat, indikator: k.indikator }));
      b.kriteriaAsal = rubrikJson(b);
    }),
  );
}

/** Pilih perorangan / tim; tim baru langsung diberi jumlah anggota wajar (2–5 orang). */
function pilihJenisPeserta(b: BidangForm, k: JenisPeserta) {
  b.jenisPeserta = k;
  if (k === 'tim' && !b.minAnggota && !b.maksAnggota) {
    b.minAnggota = 2;
    b.maksAnggota = 5;
  }
}

/** Penjurian 1 hari: tanggal selesai = tanggal mulai. */
const juriSehari = ref(true);
function aturJuriSehari(v: boolean) {
  juriSehari.value = v;
  if (v) f.jadwal.selesaiPenjurian = f.jadwal.mulaiPenjurian;
  else if (f.jadwal.mulaiPenjurian && f.jadwal.selesaiPenjurian <= f.jadwal.mulaiPenjurian) f.jadwal.selesaiPenjurian = '';
}
watch(
  () => f.jadwal.mulaiPenjurian,
  (v) => {
    if (juriSehari.value) f.jadwal.selesaiPenjurian = v;
  },
);

function isiDari(l: LombaAdmin) {
  Object.assign(f, {
    judul: l.judul,
    kategori: l.kategori,
    deskripsi: l.deskripsi,
    jenjang: [...l.jenjang],
    kuota: l.kuota,
    kuotaTotal: l.kuotaTotal,
    jadwal: { ...l.jadwal },
    syarat: l.syarat.join('\n'),
    bidang: l.bidang.map((b) => ({
      kunci: `b${++kunciUrut}`, id: b.id, nama: b.nama, deskripsi: b.deskripsi,
      jenisPeserta: b.jenisPeserta, jenisKarya: [...b.jenisKarya], peserta: b.peserta,
      minAnggota: b.minAnggota, maksAnggota: b.maksAnggota,
      juri: juriDb.value
        .filter((j) => j.status === 'aktif' && j.tugas.some((t) => t.idBidang === b.id && t.status !== 'ditolak'))
        .map((j) => j.id),
      kriteria: [],
      kriteriaAsal: '[]',
    })),
  });
}

async function muat() {
  galat.value = '';
  bidangDihapus.value = [];
  posterFile.value = null;
  juknisFile.value = null;
  gantiPosterLokal('');
  if (!idLomba.value) {
    lama.value = null;
    Object.assign(f, kosong());
    juriSehari.value = true;
    f.bidang.push(bidangBaru());
    juriDb.value = await ambilDaftarJuri().catch(() => []);
    return;
  }
  memuat.value = true;
  try {
    const [l, j] = await Promise.all([ambilLombaAdmin(idLomba.value), ambilDaftarJuri().catch(() => [])]);
    if (!l) {
      toast('Lomba tidak ditemukan.', 'danger');
      return tutup();
    }
    lama.value = l;
    juriDb.value = j;
    isiDari(l);
    await muatRubrikBidang();
    juriSehari.value = !l.jadwal.selesaiPenjurian || l.jadwal.selesaiPenjurian === l.jadwal.mulaiPenjurian;
  } catch (e) {
    console.error(e);
    toast(e instanceof PesanError ? e.message : 'Gagal memuat data lomba.', 'danger');
  } finally {
    memuat.value = false;
  }
}

onIonViewWillEnter(muat);

/* ---------- Aturan perubahan (cermin aturan di database) ---------- */

const kunciSelesai = computed(() => lama.value?.status === 'selesai');
const kunciPeserta = computed(() => !!lama.value && lama.value.status !== 'draf' && lama.value.terisi > 0);
const kunciBidang = computed(() => lama.value?.status === 'ditutup' || lama.value?.status === 'selesai');
const kunciAktif = computed(() => kunciSelesai.value || kunciPeserta.value);

const aturanAktif = computed(() => {
  if (!lama.value || lama.value.status === 'draf') {
    return ['Semua data masih bisa diubah karena lomba belum dipublikasikan.'];
  }
  if (kunciSelesai.value) {
    return ['Lomba sudah selesai: hanya deskripsi dan poster yang bisa diubah.'];
  }
  if (!kunciPeserta.value) {
    return [
      'Lomba sudah dipublikasikan tetapi belum ada peserta: data masih bisa diubah.',
      'Perubahan jadwal, juknis, dan kuota akan dikirim sebagai notifikasi.',
    ];
  }
  return [
    'Tanggal boleh diundur (mis. memperpanjang pendaftaran), tetapi tidak boleh dimajukan ke tanggal yang sudah lewat atau dikosongkan.',
    'Kuota hanya boleh dinaikkan. Jenjang hanya boleh ditambah.',
    'Bidang baru boleh ditambah; bidang yang sudah memiliki peserta tidak bisa dihapus dan bentuk karyanya dikunci.',
    'Juknis boleh diganti. Peserta & guru pembimbing otomatis menerima notifikasi setiap ada perubahan.',
  ];
});

/** Batas bawah input tanggal: setelah ada peserta, tanggal tidak boleh dimajukan ke masa lalu. */
function minTanggal(k: keyof JadwalLomba): string | undefined {
  if (!kunciPeserta.value || !lama.value) return undefined;
  const awal = lama.value.jadwal[k];
  const hari = hariIniWita();
  return awal && awal < hari ? awal : hari;
}

const keadaan = computed<Record<KodeTahap, KeadaanTahap>>(() =>
  Object.fromEntries(daftarTahap(f.jadwal).map((t) => [t.kode, t.keadaan])) as Record<KodeTahap, KeadaanTahap>,
);

const galatJadwal = computed(() => cekUrutanJadwal(f.jadwal, false));

/* ---------- Bidang & juri ---------- */

function toggle<T>(daftar: T[], v: T) {
  const i = daftar.indexOf(v);
  if (i >= 0) daftar.splice(i, 1);
  else daftar.push(v);
}

function tambahBidang() {
  f.bidang.push(bidangBaru());
}

async function hapusBidang(i: number) {
  const b = f.bidang[i];
  if (!b) return;
  if (f.bidang.length <= 1) {
    toast('Gagal menghapus: lomba minimal memiliki 1 bidang. Tambahkan bidang lain terlebih dahulu bila ingin mengganti bidang ini.', 'danger');
    return;
  }
  if (b.id) {
    const ok = await konfirmasi('Hapus bidang?', `Bidang "${b.nama}" beserta rubrik dan penugasan jurinya akan dihapus saat disimpan.`, 'Hapus', true);
    if (!ok) return;
    bidangDihapus.value.push(b.id);
  }
  f.bidang.splice(i, 1);
}

const juriAktif = computed(() => juriDb.value.filter((j) => j.status === 'aktif'));
const juriTerpilih = (b: BidangForm) => b.juri.map((id) => juriAktif.value.find((j) => j.id === id)).filter((j): j is JuriAdmin => !!j);

/** Daftar juri untuk dicentang (urut nama), disaring kata kunci. */
function daftarJuri(b: BidangForm) {
  const q = (b.cariJuri ?? '').trim().toLowerCase();
  return juriAktif.value
    .filter((j) => !q || `${j.nama} ${j.bidangKeahlian} ${j.instansi}`.toLowerCase().includes(q))
    .sort((x, y) => x.nama.localeCompare(y.nama, 'id'));
}

/** Status permintaan menilai yang sudah tersimpan untuk juri di bidang ini (undefined = belum pernah diminta). */
function statusJuri(b: BidangForm, idJuri: number): StatusPenugasan | undefined {
  if (!b.id) return undefined;
  return juriDb.value.find((j) => j.id === idJuri)?.tugas.find((t) => t.idBidang === b.id)?.status;
}

const bidangTanpaJuri = computed(() => f.bidang.filter((b) => b.nama && !b.juri.length).length);

/** Kirim permintaan ke juri yang baru dipilih; cabut penugasan juri yang tidak dipilih lagi. */
async function simpanJuriBidang(b: BidangForm) {
  if (!b.id) return;
  const tersimpan = juriDb.value.flatMap((j) =>
    j.tugas.filter((t) => t.idBidang === b.id).map((t) => ({ idJuri: j.id, idTugas: t.id, status: t.status })),
  );
  for (const idJuri of b.juri) {
    const ada = tersimpan.find((t) => t.idJuri === idJuri);
    if (!ada || ada.status === 'ditolak') await tugaskanJuri(idJuri, b.id);
  }
  for (const t of tersimpan) {
    if (t.status !== 'ditolak' && !b.juri.includes(t.idJuri)) await hapusPenugasan(t.idTugas);
  }
}

function keJuri() {
  buka(ADMIN_ROUTES.juri, 'Halaman Kelola Dewan Juri');
}

/* ---------- Poster & juknis ---------- */

function gantiPosterLokal(url: string) {
  if (posterLokal.value) URL.revokeObjectURL(posterLokal.value);
  posterLokal.value = url;
}
onBeforeUnmount(() => gantiPosterLokal(''));

const posterUrl = computed(() => posterLokal.value || (lama.value?.poster ? urlDokumenLomba(lama.value.poster) : ''));

async function pilihPoster() {
  const file = await pilihBerkas('image/jpeg,image/png', 5);
  if (!file) return;
  posterFile.value = file;
  gantiPosterLokal(URL.createObjectURL(file));
}

async function pilihJuknis() {
  if (kunciSelesai.value) return;
  const file = await pilihBerkas('application/pdf', 10);
  if (file) juknisFile.value = file;
}

/* ---------- Isi tanggal otomatis ---------- */

function geser(tgl: string, hari: number): string {
  const d = new Date(`${tgl}T12:00:00+08:00`);
  d.setDate(d.getDate() + hari);
  return d.toLocaleDateString('sv-SE', { timeZone: 'Asia/Makassar' });
}

/** Isi tanggal yang kosong dengan pola wajar: daftar 3 minggu, unggah 4 minggu, verifikasi 3 hari, penjurian 5 hari. */
function isiOtomatis() {
  const j = f.jadwal;
  j.mulaiDaftar ||= hariIniWita();
  j.batasDaftar ||= geser(j.mulaiDaftar, 21);
  j.mulaiUnggah ||= j.mulaiDaftar;
  j.batasUnggah ||= geser(j.mulaiUnggah, 28) < j.batasDaftar ? j.batasDaftar : geser(j.mulaiUnggah, 28);
  j.mulaiVerifikasi ||= j.mulaiUnggah;
  j.selesaiVerifikasi ||= geser(j.batasUnggah, 3);
  j.mulaiPenjurian ||= geser(j.batasUnggah, 4);
  j.selesaiPenjurian ||= juriSehari.value ? j.mulaiPenjurian : geser(j.mulaiPenjurian, 5);
  j.pengumuman ||= geser(j.selesaiPenjurian, 2);
}

/* ---------- Kelengkapan per bagian ---------- */

type IdBagian = 'info' | 'jadwal' | 'kuota' | 'bidang' | 'juknis' | 'juri';
const BAGIAN_WAJIB = 4; // info, jadwal, bidang, juknis

function cekBidang() {
  const isi = f.bidang.filter((b) => b.nama.trim());
  return isi.length > 0 && isi.length === f.bidang.length && isi.every((b) => b.jenisKarya.length);
}

const lengkap = computed<Record<IdBagian, boolean>>(() => ({
  info: f.judul.trim().length >= 5 && f.jenjang.length > 0,
  jadwal: !cekUrutanJadwal(f.jadwal, true),
  kuota: true,
  bidang: cekBidang(),
  juknis: !!juknisFile.value || !!lama.value?.juknis,
  juri: f.bidang.some((b) => b.nama) && bidangTanpaJuri.value === 0,
}));
const ok = (id: IdBagian) => lengkap.value[id];

const bagian = computed(() =>
  ([
    { id: 'info', no: 1, label: 'Informasi', wajib: true },
    { id: 'jadwal', no: 2, label: 'Jadwal', wajib: true },
    { id: 'kuota', no: 3, label: 'Kuota', wajib: false },
    { id: 'bidang', no: 4, label: 'Bidang', wajib: true },
    { id: 'juknis', no: 5, label: 'Juknis', wajib: true },
    { id: 'juri', no: 6, label: 'Juri', wajib: false },
  ] as { id: IdBagian; no: number; label: string; wajib: boolean }[]).map((b) => ({
    ...b,
    keadaan: lengkap.value[b.id] && (b.wajib || b.id !== 'kuota') ? 'ok' : b.wajib ? 'kurang' : 'opsional',
  })),
);
const jumlahLengkap = computed(() => (['info', 'jadwal', 'bidang', 'juknis'] as IdBagian[]).filter((k) => lengkap.value[k]).length);
const siapPublikasi = computed(() => jumlahLengkap.value === BAGIAN_WAJIB);

function keBagian(id: IdBagian) {
  document.getElementById(`bagian-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/** Lama tiap tahap, mis. "21 hari". */
function durasi(t: (typeof TAHAPAN)[number]): string {
  const a = f.jadwal[t.mulai];
  const b = f.jadwal[t.selesai];
  if (!a || !b || t.mulai === t.selesai || b < a) return '';
  return `${Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000) + 1} hari`;
}

/* ---------- Simpan ---------- */

const angka = (v: number | null | '') => (v === '' || v === null || !(Number(v) > 0) ? null : Math.floor(Number(v)));

/** Jumlah anggota 2–50, selain itu null (bebas / tidak sah). */
const angkaAnggota = (v: number | null | ''): number | null => {
  const n = Number(v);
  return v === '' || v === null || !Number.isInteger(n) || n < 2 || n > 50 ? null : n;
};

function validasi(publikasi: boolean): string {
  if (f.judul.length < 5) return 'Nama lomba minimal 5 karakter.';
  if (!f.jenjang.length) return 'Pilih minimal satu jenjang peserta.';
  const bidang = f.bidang.filter((b) => b.nama);
  if (!bidang.length) return 'Tambahkan minimal satu bidang lomba.';
  if (f.bidang.some((b) => !b.nama)) return 'Nama setiap bidang wajib diisi (hapus baris yang tidak dipakai).';
  const nama = bidang.map((b) => b.nama.toLowerCase());
  if (new Set(nama).size !== nama.length) return 'Ada nama bidang yang sama.';
  if (bidang.some((b) => !b.jenisKarya.length)) return 'Setiap bidang wajib memiliki minimal satu bentuk karya.';
  for (const b of bidang) {
    if (!b.kriteria.length) {
      if (b.kriteriaAsal !== '[]') return `Bidang ${b.nama} minimal memiliki 1 kriteria penilaian.`;
      continue;
    }
    if (b.kriteria.some((k) => k.judul.trim().length < 3)) return `Nama setiap kriteria bidang ${b.nama} minimal 3 huruf (hapus baris yang tidak dipakai).`;
    if (b.kriteria.some((k) => !(Number(k.bobot) >= 1 && Number(k.bobot) <= 100))) return `Bobot setiap kriteria bidang ${b.nama} harus 1–100%.`;
    if (totalBobot(b) !== 100) return `Total bobot kriteria bidang ${b.nama} harus tepat 100% (sekarang ${totalBobot(b)}%).`;
  }
  for (const b of bidang.filter((x) => x.jenisPeserta === 'tim')) {
    const min = angkaAnggota(b.minAnggota);
    const maks = angkaAnggota(b.maksAnggota);
    const salah = (v: number | null | '', n: number | null) => v !== '' && v !== null && n === null;
    if (salah(b.minAnggota, min) || salah(b.maksAnggota, maks)) return `Jumlah anggota tim bidang ${b.nama} harus 2–50 orang.`;
    if (min && maks && min > maks) return `Jumlah anggota minimal bidang ${b.nama} tidak boleh lebih dari maksimalnya.`;
  }
  if ((f.kuota !== '' && f.kuota !== null && !(Number(f.kuota) > 0)) || (f.kuotaTotal !== '' && f.kuotaTotal !== null && !(Number(f.kuotaTotal) > 0))) {
    return 'Kuota harus lebih dari 0 atau dikosongkan.';
  }
  const wajib = publikasi || (!!lama.value && lama.value.status !== 'draf');
  const j = cekUrutanJadwal(f.jadwal, wajib);
  if (j) return j;
  if (publikasi && !juknisFile.value && !lama.value?.juknis) return 'Unggah juknis (PDF) sebelum mempublikasikan lomba.';
  return '';
}

async function simpan(publikasi: boolean) {
  galat.value = validasi(publikasi);
  if (galat.value) {
    toast(galat.value, 'warning');
    return;
  }
  if (publikasi) {
    const ok = await konfirmasi(
      'Publikasikan lomba?',
      'Lomba akan tampil di portal sekolah, guru, dan siswa sesuai jenjang, dan mereka menerima notifikasi lomba baru.',
      'Publikasikan',
    );
    if (!ok) return;
  }

  const data: DataLomba = {
    judul: f.judul,
    jenjang: [...f.jenjang],
    kategori: f.kategori,
    deskripsi: f.deskripsi.trim(),
    kuota: angka(f.kuota),
    kuotaTotal: angka(f.kuotaTotal),
    jadwal: { ...f.jadwal },
    syarat: f.syarat,
  };

  let id = idLomba.value;
  const r = await jalankan('Menyimpan lomba...', async () => {
    if (id) await ubahLomba(id, data);
    else id = (await buatLomba(data)).id;

    for (const idB of bidangDihapus.value) await hapusBidangLomba(idB);
    bidangDihapus.value = [];
    for (const b of f.bidang) {
      const asal = lama.value?.bidang.find((x) => x.id === b.id);
      const berubah =
        !asal || asal.nama !== b.nama || asal.deskripsi !== b.deskripsi.trim() || asal.jenisPeserta !== b.jenisPeserta ||
        asal.jenisKarya.join() !== b.jenisKarya.join() ||
        asal.minAnggota !== angkaAnggota(b.minAnggota) || asal.maksAnggota !== angkaAnggota(b.maksAnggota);
      if (berubah) b.id = (await simpanBidang(id, { ...b, minAnggota: angkaAnggota(b.minAnggota), maksAnggota: angkaAnggota(b.maksAnggota) })).id;
      await simpanJuriBidang(b);
      if (b.id && b.kriteria.length && rubrikJson(b) !== b.kriteriaAsal) {
        await simpanKriteria(
          b.id,
          b.kriteria.map((k) => ({ id: k.id ?? null, judul: k.judul.trim(), singkat: k.singkat, bobot: Number(k.bobot), min: k.min, indikator: k.indikator })),
        );
        b.kriteriaAsal = rubrikJson(b);
      }
    }
    if (posterFile.value) await unggahPoster(id, posterFile.value);
    if (juknisFile.value) await unggahJuknis(id, juknisFile.value);
    if (publikasi) await aturStatusLomba(id, 'dibuka');
    return true;
  }, publikasi ? 'Lomba dipublikasikan.' : 'Lomba disimpan.');

  if (!r) {
    // Lomba baru sudah tersimpan sebagian: lanjutkan di mode ubah agar tidak membuat lomba ganda.
    if (id && !idLomba.value) ionRouter.navigate(`/admin/lomba/${id}`, 'none', 'replace');
    else if (id) await muat();
    return;
  }
  tutup();
}

function tutup() {
  kembali(ADMIN_ROUTES.dashboard);
}
</script>

<style scoped>
.fl-content { --background: #f4f6fa; }
.fl { min-height: 100%; font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif; color: #191c1e; }
.fl__memuat { padding: 32px 16px; text-align: center; color: #64748b; }
.fl__body { display: flex; flex-direction: column; gap: 14px; padding: 16px 16px 0; }
.fl__body > section { scroll-margin-top: 80px; }

/* Info & kelengkapan */
.info { display: flex; gap: 10px; padding: 14px; border: 1px solid #c9d6f2; border-radius: 14px; background: #eef3fd; font-size: 12.5px; line-height: 19px; color: #0f2f6b; }
.info ion-icon { margin-top: 1px; font-size: 20px; color: #003178; }
.lengkap { padding: 14px; border: 1px solid #e3e7ee; border-radius: 16px; background: #fff; }
.lengkap__head { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 13px; }
.lengkap__head span { font-size: 12px; font-weight: 700; color: #7a4f00; }
.lengkap__head .lengkap__siap { color: #047857; }
.lengkap__bar { height: 6px; margin: 10px 0 12px; overflow: hidden; border-radius: 999px; background: #eef1f5; }
.lengkap__bar i { display: block; height: 100%; border-radius: inherit; background: linear-gradient(90deg, #003178, #10b981); transition: width 0.3s ease; }
.lengkap__daftar { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
.lengkap__item { display: flex !important; align-items: center; gap: 5px; padding: 7px 8px !important; border-radius: 10px; background: #f4f6fa !important; font-size: 11.5px; font-weight: 700; color: #434652; text-align: left; }
.lengkap__item ion-icon { font-size: 16px; }
.lengkap__item--ok { background: #ecfdf3 !important; color: #047857; }
.lengkap__item--kurang ion-icon { color: #d97706; }
.lengkap__item--opsional ion-icon { color: #94a3b8; }
.kartu__ok { margin-left: auto; font-size: 20px; color: #10b981; }
.opsional { margin-left: 4px; font-size: 11px; font-weight: 600; color: #64748b; }
.fl ion-icon { flex-shrink: 0; }

:where(.fl) button { font-family: inherit; border: 0; background: none; padding: 0; color: inherit; cursor: pointer; }
:where(.fl) button:disabled { opacity: 0.45; cursor: not-allowed; }
:where(.fl) h2, :where(.fl) p { margin: 0; }

/* Aturan */
.aturan { padding: 14px; border-radius: 14px; border: 1px solid #c9d6f2; background: #eef3fd; }
.aturan--dibuka { border-color: #b8e6cb; background: #effaf3; }
.aturan--ditutup { border-color: #f3d98a; background: #fff8e6; }
.aturan--selesai { border-color: #d6d9de; background: #f1f2f4; }
.aturan__head { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; font-size: 13px; color: #0f2f6b; }
.aturan__head ion-icon { font-size: 20px; }
.aturan__peserta { margin-left: auto; padding: 2px 10px; border-radius: 999px; background: #fff; font-size: 11px; font-weight: 700; }
.aturan__list { margin: 8px 0 0; padding-left: 18px; font-size: 12px; line-height: 18px; color: #334155; }

/* Kartu */
.kartu { display: flex; flex-direction: column; gap: 12px; padding: 16px; border: 1px solid #e3e7ee; border-radius: 16px; background: #fff; }
.kartu__judul { display: flex; align-items: center; gap: 10px; font-size: 16px; font-weight: 800; color: #003178; }
.kartu__sub { margin-top: -4px !important; font-size: 12px; line-height: 18px; color: #64748b; }
.no { display: inline-flex; align-items: center; justify-content: center; width: 26px; height: 26px; border-radius: 8px; background: #003178; font-size: 13px; color: #fff; }
.wajib, .field__label i { margin-left: 2px; font-style: normal; color: #c62828; }

.field { display: flex; flex-direction: column; gap: 6px; }
.field__label { font-size: 12px; font-weight: 700; color: #334155; }
.input {
  width: 100%; box-sizing: border-box; min-height: 44px; padding: 10px 12px;
  border: 1px solid #c9ced8; border-radius: 10px; background: #fff;
  font: inherit; font-size: 14px; color: #191c1e; outline: none;
}
.input:focus { border-color: #00639a; box-shadow: 0 0 0 1px #00639a; }
.input:disabled { background: #f1f3f6; color: #6b7280; }
.input--area { resize: vertical; line-height: 20px; }
.input--plain { flex: 1; min-height: 40px; font-weight: 700; }
.hint { font-size: 11px; line-height: 16px; color: #64748b; }
.hint--tengah { text-align: center; }
.dua { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.mini-label { font-size: 11px; font-weight: 700; letter-spacing: 0.3px; text-transform: uppercase; color: #64748b; }

/* Chips */
.chips { display: flex; flex-wrap: wrap; gap: 8px; }
.kriteria { display: flex; flex-direction: column; gap: 6px; padding-top: 8px; border-top: 1px dashed #dfe5ef; }
.kriteria__head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.kriteria__head .mini-label { display: flex; align-items: center; gap: 5px; }
.kriteria__total { padding: 2px 8px; border-radius: 999px; font-size: 11px; font-weight: 800; }
.kriteria__total--ok { background: #d1fae5; color: #047857; }
.kriteria__total--kurang { background: #fef3c7; color: #92400e; }
.kriteria__baris { display: flex; align-items: center; gap: 6px; }
.kriteria__baris > .input { flex: 1; min-width: 0; min-height: 38px; padding: 7px 10px; font-size: 13px; }
.kriteria__no { flex: none; width: 18px; font-size: 11px; font-weight: 800; color: #64748b; text-align: center; }
.kriteria__bobot { position: relative; flex: none; width: 70px; }
.kriteria__bobot .input { width: 100%; min-height: 38px; padding: 7px 22px 7px 8px; font-size: 13px; text-align: right; }
.kriteria__bobot i { position: absolute; top: 50%; right: 8px; transform: translateY(-50%); font-size: 12px; font-style: normal; color: #64748b; }
.ikon--kecil { flex: none; width: 30px !important; height: 30px !important; font-size: 15px; }
.kriteria__aksi { display: flex; align-items: center; gap: 12px; }
.kriteria__ket { font-size: 11px; color: #64748b; }
.juri-bidang { display: flex; flex-direction: column; gap: 6px; padding-top: 8px; border-top: 1px dashed #dfe5ef; }
.juri-bidang .mini-label { display: flex; align-items: center; gap: 5px; }
.juri-bidang__kosong { margin: 0; font-size: 12px; color: #7a3e00; }
.juri-bidang__ket { font-size: 11px; color: #64748b; }
.link-btn { padding: 0; border: 0; background: none; font: inherit; font-weight: 700; color: #003178; text-decoration: underline; cursor: pointer; }
.juri-status { padding: 1px 6px; border-radius: 999px; font-size: 9.5px; font-style: normal; font-weight: 800; }
.juri-status--menunggu { background: #fef3c7; color: #92400e; }
.juri-status--diterima { background: #d1fae5; color: #047857; }
.juri-pilihan { display: flex; flex-wrap: wrap; gap: 6px; }
.juri-tag { display: inline-flex; align-items: center; gap: 6px; max-width: 100%; padding: 4px 4px 4px 10px; border: 1px solid #c9d6ef; border-radius: 999px; background: #eef3ff; }
.juri-tag__teks { overflow: hidden; font-size: 12px; font-weight: 700; color: #003178; white-space: nowrap; text-overflow: ellipsis; }
.juri-tag__hapus { display: grid; flex: none; place-items: center; width: 22px; height: 22px; padding: 0; border: 0; border-radius: 50%; background: #fff; font-size: 14px; color: #b91c1c; cursor: pointer; }
.juri-dropdown { display: flex; align-items: center; gap: 8px; width: 100%; min-height: 42px; padding: 8px 12px; border: 1px solid #c9ced8; border-radius: 12px; background: #fff; font: inherit; font-size: 13px; font-weight: 700; color: #003178; text-align: left; cursor: pointer; }
.juri-dropdown span { flex: 1; }
.juri-dropdown--buka { border-color: #003178; }
.juri-dropdown__panah { transition: transform 0.2s ease; }
.juri-dropdown--buka .juri-dropdown__panah { transform: rotate(180deg); }
.juri-dropdown:disabled { opacity: 0.6; cursor: not-allowed; }
.juri-panel { display: flex; flex-direction: column; gap: 6px; padding: 8px; border: 1px solid #dfe5ef; border-radius: 12px; background: #f7f9fc; }
.juri-panel__selesai { align-self: flex-end; padding: 7px 16px; border: 0; border-radius: 10px; background: #003178; font: inherit; font-size: 12px; font-weight: 700; color: #fff; cursor: pointer; }
.juri-cari { display: flex; align-items: center; gap: 6px; padding: 0 10px; border: 1px solid #d5dbe5; border-radius: 10px; background: #fff; color: #64748b; }
.juri-cari input { flex: 1; min-width: 0; height: 36px; border: 0; outline: none; background: transparent; font: inherit; font-size: 13px; }
.juri-list { display: flex; flex-direction: column; max-height: 220px; overflow-y: auto; border: 1px solid #e3e7ee; border-radius: 12px; background: #fff; }
.juri-list__kosong { margin: 0; padding: 12px; font-size: 12px; color: #64748b; text-align: center; }
.juri-baris { display: flex; align-items: center; gap: 10px; width: 100%; padding: 9px 12px; border: 0; border-bottom: 1px solid #eef1f5; background: #fff; font: inherit; text-align: left; cursor: pointer; }
.juri-baris:last-of-type { border-bottom: 0; }
.juri-baris--on { background: #f2f6ff; }
.juri-baris:disabled { opacity: 0.6; cursor: not-allowed; }
.juri-baris__cek { display: grid; flex: none; place-items: center; width: 20px; height: 20px; border: 1.5px solid #9aa4b5; border-radius: 6px; background: #fff; font-size: 14px; color: #fff; }
.juri-baris--on .juri-baris__cek { border-color: #003178; background: #003178; }
.juri-baris__teks { display: flex; flex: 1; flex-direction: column; min-width: 0; }
.juri-baris__teks b { overflow: hidden; font-size: 13px; color: #191c1e; white-space: nowrap; text-overflow: ellipsis; }
.juri-baris__teks small { overflow: hidden; font-size: 11px; color: #64748b; white-space: nowrap; text-overflow: ellipsis; }
.juri-status--ditolak { background: #fee2e2; color: #b91c1c; }
.chip { display: inline-flex; align-items: center; gap: 6px; padding: 9px 14px; border: 1px solid #c9ced8 !important; border-radius: 999px; background: #fff !important; font-size: 13px; font-weight: 600; color: #334155; }
.chip--sm { padding: 7px 12px; font-size: 12px; }
.chip--on { border-color: #003178 !important; background: #003178 !important; color: #fff; }

.anggota { display: flex; flex-direction: column; gap: 6px; }
.anggota__baris { display: flex; align-items: flex-end; gap: 8px; }
.anggota__baris label { display: flex; flex: 1; flex-direction: column; gap: 4px; font-size: 11px; font-weight: 600; color: #475569; }
.anggota__baris .input { min-height: 40px; padding: 8px 10px; font-size: 14px; text-align: center; }
.anggota__sd { padding-bottom: 11px; font-size: 12px; font-weight: 600; color: #64748b; }
.anggota__ket { font-size: 11px; color: #64748b; }
.seg { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; padding: 4px; border-radius: 12px; background: #eef1f5; }
.seg__item { display: flex; align-items: center; justify-content: center; gap: 6px; padding: 9px; border-radius: 9px; font-size: 13px; font-weight: 600; color: #475569; }
.seg__item--on { background: #fff !important; color: #003178; box-shadow: 0 1px 3px rgba(15, 23, 42, 0.12); }

/* Poster */
.poster { display: flex; gap: 12px; align-items: center; }
.poster__img, .poster__kosong { width: 96px; height: 128px; flex: none; border-radius: 12px; object-fit: cover; border: 1px solid #e3e7ee; }
.poster__kosong { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; background: #f4f6fa; color: #94a3b8; font-size: 28px; }
.poster__kosong small { font-size: 10px; }
.poster__aksi { display: flex; flex-direction: column; gap: 8px; align-items: flex-start; }

/* Tahapan (garis waktu) */
.garis-waktu { position: relative; display: flex; flex-direction: column; gap: 10px; }
.garis-waktu::before { content: ''; position: absolute; top: 14px; bottom: 14px; left: 12px; width: 2px; background: #e3e7ee; }
.tahap { position: relative; padding: 0 0 0 36px; }
.tahap__head { display: flex; align-items: center; gap: 8px; min-height: 26px; font-size: 14px; }
.tahap__dot {
  position: absolute; top: 0; left: 0; display: flex; align-items: center; justify-content: center;
  width: 26px; height: 26px; border: 2px solid #fff; border-radius: 50%; background: #c9ced8; box-sizing: border-box;
  font-size: 11px; font-style: normal; font-weight: 800; color: #fff; box-shadow: 0 0 0 1px #e3e7ee;
}
.tahap--nanti .tahap__dot { background: #3b6fd4; }
.tahap--berjalan .tahap__dot { background: #10b981; }
.tahap--selesai .tahap__dot { background: #94a3b8; }
.tahap__badge { margin-left: auto; padding: 2px 8px; border-radius: 999px; background: #d1fae5; font-size: 10px; font-weight: 800; color: #047857; }
.tahap__durasi { margin-left: auto; padding: 2px 8px; border-radius: 999px; background: #eef3ff; font-size: 10.5px; font-weight: 700; color: #003178; }
.tahap__ket { display: block; margin: 0 0 8px; font-size: 11px; color: #64748b; }
.tahap__tgl { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; padding: 10px; border: 1px solid #e3e7ee; border-radius: 12px; background: #fbfcfe; }
.tahap__tgl label { display: flex; flex-direction: column; gap: 4px; font-size: 11px; font-weight: 600; color: #475569; }
.tahap__tgl .input { min-height: 40px; padding: 8px 10px; font-size: 13px; }
.tahap__tgl--satu { grid-template-columns: 1fr; }
.tahap__jam { grid-column: 1 / -1; }
.tahap__jam small { font-size: 10.5px; font-weight: 500; color: #64748b; }
.pilih-hari { display: flex; gap: 6px; margin: 0 0 8px; }
.pilih-hari button {
  flex: 1; padding: 8px 10px; border: 1px solid #d5dbe5; border-radius: 999px; background: #fff;
  font: inherit; font-size: 12px; font-weight: 700; color: #475569; cursor: pointer;
}
.pilih-hari button.aktif { border-color: #003178; background: #003178; color: #fff; }
.pilih-hari button:disabled { opacity: 0.6; cursor: not-allowed; }
/* Bidang */
.bidang { display: flex; flex-direction: column; gap: 8px; padding: 12px; border: 1px solid #dfe5ef; border-radius: 14px; background: #fbfcfe; }
.bidang__head { display: flex; align-items: center; gap: 8px; }
.bidang__no { display: inline-flex; align-items: center; justify-content: center; width: 24px; height: 24px; flex: none; border-radius: 50%; background: #d9e2ff; font-size: 12px; font-weight: 800; color: #001a6e; }
.bidang__info, .bidang__juri { display: flex; align-items: center; gap: 6px; font-size: 11px; color: #7a3e00; }
.bidang__juri { color: #475569; padding-top: 4px; border-top: 1px dashed #dfe5ef; }
.ikon { display: flex; align-items: center; justify-content: center; width: 38px; height: 38px; flex: none; border-radius: 10px; font-size: 18px; }
.ikon--hapus { color: #c62828; background: #fdecec !important; }

/* Berkas */
.berkas { display: flex; align-items: center; gap: 12px; padding: 12px; border: 1px dashed #9fb3d9; border-radius: 12px; background: #f6f9ff; cursor: pointer; }
.berkas > ion-icon { font-size: 28px; color: #003178; }
.berkas__teks { display: flex; flex: 1; min-width: 0; flex-direction: column; gap: 2px; }
.berkas__teks b { overflow: hidden; font-size: 13px; text-overflow: ellipsis; white-space: nowrap; }
.berkas__teks small { font-size: 11px; color: #64748b; }
.berkas__lihat { font-size: 12px; font-weight: 700; color: #003178; }

/* Tombol */
.btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 10px 14px; border-radius: 12px; font-size: 13px; font-weight: 700; }
.btn ion-icon { font-size: 18px; }
.btn--line { border: 1px solid #c3c6d4 !important; background: #fff !important; color: #003178; }
.btn--soft { background: #e8eefc !important; color: #003178; }
.btn--sm { align-self: flex-start; padding: 8px 12px; font-size: 12px; }
.btn--dashed { width: 100%; padding: 12px; border: 1.5px dashed #9fb3d9 !important; background: #f6f9ff !important; color: #003178; }
.btn--pri { background: #003178 !important; color: #fff !important; }
.btn--lg { flex: 1; padding: 14px 12px; font-size: 14px; }
.btn--full { width: 100%; }

.aksi {
  position: sticky; bottom: 0; z-index: 5; display: flex; gap: 10px;
  margin: 0 -16px; padding: 12px 16px calc(env(safe-area-inset-bottom, 0px) + 12px);
  border-top: 1px solid #e3e7ee; background: rgba(255, 255, 255, 0.96);
  box-shadow: 0 -6px 16px rgba(15, 23, 42, 0.06);
}

.galat { display: flex; align-items: flex-start; gap: 6px; font-size: 12px; line-height: 17px; color: #b42318; }
.galat--besar { padding: 12px; border-radius: 12px; background: #fdecec; }
</style>
