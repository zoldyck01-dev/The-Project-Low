# Bilhatestudyright — AI Workspace (Next.js port)

Port dari single-file HTML "Bilhatestudyright — AI Workspace" menjadi aplikasi
**Next.js 15 (App Router) + TypeScript**. File HTML asli diarsipkan utuh di
[`legacy/index-original.html`](legacy/index-original.html) sebagai referensi
kesetiaan fitur.

Brand tetap **Bilhatestudyright** (sesuai sumber). Bahasa UI tetap Indonesia.
Tema gelap/terang dan token desain sumber dipertahankan (`app/globals.css`
adalah stylesheet asli, verbatim).

## Fitur

- **Chat multi-percakapan** (localStorage, kunci sama dengan sumber:
  `bil_conversations_v2`): buat/switch/rename/hapus percakapan, judul otomatis
  dari pesan pertama, hapus semua riwayat dengan konfirmasi.
- **Katalog model** 16 model (Gemini & DeepSeek "Gratis · Tersedia", sisanya
  "Coming Soon") di pemilih topbar dan halaman `/models` (filter + pencarian).
- **Tingkat berpikir**: Rendah / Standar / Tinggi / Maksimal. Server
  me-whitelist `off/low/medium/high/xhigh`; `off` tidak mengirim
  `reasoning_effort`, level lain dikirim apa adanya (`max` dinormalisasi ke
  `xhigh` di server).
- **Lampiran**: validasi ekstensi/MIME/ukuran sama dengan sumber
  (20 MB/file, 50 MB total, maks 8 file), drag & drop, pratinjau gambar +
  lightbox, kompresi gambar ke JPEG maks 960px. Teks dokumen txt/md-family
  diekstrak di client lalu menjadi konteks berlabel `[Dokumen: nama]`
  (maks ~24.000 karakter) di server. Gambar hanya benar-benar dikirim ke
  model bila `AI_VISION_MODEL` terisi — bila tidak, balasan menyertakan
  catatan jujur bahwa gambar tidak terkirim.
- **Render markdown ringan** sama dengan sumber (escape dulu, lalu code,
  code-block, bold, italic) + efek mengetik di client (server menjawab
  `stream: false`; tanpa SSE).
- **Halaman**: Katalog Model (`/models`), API Lab (`/lab`, diagram alur +
  contoh request/response/kode backend + konfigurasi endpoint kustom),
  Founder (`/founder`), Usage (`/usage`, statistik dari localStorage),
  Dokumentasi (`/docs`), Status Sistem (`/status`, diagnostik lokal +
  probe gateway `/api/status`).

Percakapan tetap **tanpa backend DB** (model sumber: static single-file).
Hanya panggilan AI yang lewat server route, agar API key tidak pernah sampai
ke browser.

## Menjalankan lokal

```bash
npm install
cp .env.example .env.local   # isi AI_API_KEY (dan sesuaikan bila perlu)
npm run dev                  # http://localhost:3000
```

Perintah lain: `npm run build`, `npm run start`, `npm run lint`,
`npm run typecheck`.

### Environment (nama saja — nilai hanya di `.env.local`, tidak pernah ter-commit)

| Nama | Keterangan |
| --- | --- |
| `AI_API_BASE` | Base gateway OpenAI-compatible (produksi: `https://israel.us.ci/v1`) |
| `AI_API_KEY` | Kunci gateway — **wajib** untuk balasan AI; tanpa ini `/api/chat` menjawab pesan konfigurasi |
| `AI_MODEL` | Model pertama yang dicoba setiap request (produksi: `claude-fable-5.2`), lalu fallback chain |
| `AI_VISION_MODEL` | Opsional. Bila terisi, turn bergambar dicoba ke model ini dulu dengan konten `image_url` asli |

Tanpa `AI_API_KEY`, workspace tetap bisa dibuka; pengiriman pesan menampilkan
pesan bahwa layanan AI belum dikonfigurasi di server.

## Status kolaborasi repo (terverifikasi 2026-12-14)

Repo kerja port ini adalah **`malasahjagotwin/Ambtubas`** (PUBLIC), dibuat di akun `malasahjagotwin` sebagai repo kolaborasi. Sumber asli single-file HTML tetap di `zoldyck01-dev/Ambtubas-` (diarsipkan utuh di `legacy/index-original.html`).

- Owner repo kerja mengundang `zoldyck01-dev` sebagai collaborator *write* **hanya di repo ini** (undangan id 351665607; status saat tulisan ini dibuat: menunggu diterima invitee — belum terkonfirmasi accepted).
- Akses lama ke repo sumber `zoldyck01-dev/Ambtubas-` tetap dicatat apa adanya: `malasahjagotwin` bukan collaborator di sana (permission check HTTP 403, `git push --dry-run` ditolak 403, tidak ada undangan aktif terlihat). Karena itu pekerjaan tidak di-push ke repo sumber; semua perubahan masuk lewat PR di repo kerja `malasahjagotwin/Ambtubas`.
> Token PAT milik owner yang pernah dibagikan di chat hanya dipakai untuk
> membaca metadata repo (read-only). Branch ini dibuat, di-commit, dan akan
> di-push atas nama `malasahjagotwin` memakai kredensial `gh` biasa. Tidak ada
> secret yang ter-commit di repo ini.
