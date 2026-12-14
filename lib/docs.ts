import { AI_MODELS, THINKING_LEVELS, MAX_FILE_SIZE, MAX_TOTAL_SIZE, MAX_FILES, formatBytes, LOCAL_QUOTA, ENDPOINT_KEY } from "@/lib/data";

// Verbatim port of DOCS_TOPICS from the source file (specs recomputed live).
export const DOCS_CATEGORIES: Record<string, string> = {
  basics: "Dasar & Chat",
  models: "Model & Berpikir",
  api: "API & Privasi",
};

export interface DocsTopic { cat: string; title: string; summary: string; body: string; points: string[]; specs: [string, string][] }

export const DOCS_TOPICS: DocsTopic[] = [
  {
    cat: "basics",
    title: "Memulai Percakapan",
    summary: "Cara mengirim pesan pertama dan memahami alur balasan AI.",
    body: "Ketik pertanyaan di kolom pesan lalu tekan Enter atau tombol kirim. Bilhatestudyright membuat percakapan baru secara otomatis dan memberi judul dari pesan pertama Anda.",
    points: [
      "Enter untuk mengirim, Shift + Enter untuk baris baru.",
      "Judul percakapan dibuat otomatis dan bisa diubah kapan saja dari sidebar.",
      "Tombol \"Percakapan Baru\" memakai ulang percakapan kosong agar riwayat tetap rapi.",
    ],
    specs: [["Input", "Teks + lampiran"], ["Format balasan", "Markdown ringan"], ["Pintasan", "Enter / Shift+Enter"]],
  },
  {
    cat: "basics",
    title: "Lampiran File & Gambar",
    summary: "Unggah dokumen, kode, atau foto dengan klik maupun drag & drop.",
    body: "Klik ikon klip atau seret file langsung ke jendela. File divalidasi berdasarkan ekstensi, tipe MIME, dan ukuran sebelum dilampirkan ke pesan.",
    points: [
      "Didukung: PDF, DOCX, XLSX, PPTX, CSV, TXT, MD, JSON, kode sumber, ZIP, dan gambar.",
      "Gambar menampilkan pratinjau dan dapat dibuka dalam lightbox.",
      "Lampiran yang tidak valid ditolak dengan pesan yang jelas.",
    ],
    specs: [["Maks per file", formatBytes(MAX_FILE_SIZE)], ["Maks total", formatBytes(MAX_TOTAL_SIZE)], ["Jumlah file", "Hingga " + MAX_FILES]],
  },
  {
    cat: "basics",
    title: "Riwayat & Manajemen Percakapan",
    summary: "Ubah nama, hapus, atau bersihkan seluruh riwayat dengan aman.",
    body: "Semua percakapan tercantum di bagian Recent pada sidebar. Arahkan kursor (atau ketuk di ponsel) untuk menampilkan aksi ubah nama dan hapus.",
    points: [
      "Penghapusan selalu meminta konfirmasi terlebih dahulu.",
      "\"Hapus Semua Riwayat\" mengosongkan seluruh data chat di browser ini.",
      "Halaman Usage menampilkan statistik riwayat secara langsung.",
    ],
    specs: [["Lokasi data", "localStorage"], ["Sinkronisasi", "Per perangkat"], ["Konfirmasi", "Wajib"]],
  },
  {
    cat: "models",
    title: "Memilih Model AI",
    summary: "Gemini dan DeepSeek gratis tersedia langsung dari pemilih model.",
    body: "Gunakan pemilih model di bagian atas untuk berganti model kapan saja. Pilihan Anda disimpan dan dipakai pada pesan berikutnya.",
    points: [
      "Gemini 2.5 Flash & 2.0 Flash: cepat dan multimodal.",
      "DeepSeek V3 untuk coding, DeepSeek R1 Free untuk penalaran bertahap.",
      "Halaman Models menyediakan filter dan pencarian katalog lengkap.",
    ],
    specs: [["Model gratis", AI_MODELS.filter((m) => m.status === "available").length + " aktif"], ["Provider aktif", "Google · DeepSeek"], ["Penyimpanan pilihan", "Otomatis"]],
  },
  {
    cat: "models",
    title: "Tingkat Berpikir (Reasoning)",
    summary: "Atur kedalaman analisis AI dari Rendah sampai Maksimal.",
    body: "Tombol \"Berpikir\" di kolom pesan mengatur parameter reasoningEffort yang dikirim ke backend. Semakin tinggi tingkatnya, semakin teliti jawabannya—namun waktu respons bisa lebih lama.",
    points: THINKING_LEVELS.map((t) => t.label + ": " + t.desc),
    specs: [["Parameter", "reasoningEffort"], ["Nilai", THINKING_LEVELS.map((t) => t.id).join(" · ")], ["Default", "medium"]],
  },
  {
    cat: "models",
    title: "Model Berstatus Coming Soon",
    summary: "GPT, Claude, Grok, Llama, dan lainnya sudah disiapkan di katalog.",
    body: "Model berlabel Coming Soon belum dapat dipilih. Model-model ini akan aktif otomatis setelah API Router di backend menambahkan dukungannya, tanpa perubahan di sisi antarmuka.",
    points: [
      "Status tampil jelas di pemilih model dan halaman Models.",
      "Mengklik model Coming Soon hanya menampilkan pemberitahuan.",
      "Aktivasi cukup dilakukan di sisi API Router.",
    ],
    specs: [["Coming Soon", AI_MODELS.filter((m) => m.status !== "available").length + " model"], ["Aktivasi", "Via API Router"], ["Perubahan UI", "Tidak perlu"]],
  },
  {
    cat: "api",
    title: "Cara Kerja API Router",
    summary: "Alur Chat UI → Backend Proxy → API Router → Model AI.",
    body: "Browser tidak pernah memanggil penyedia AI secara langsung. Pesan dikirim sebagai JSON ke backend proxy Anda, yang menyisipkan kunci API lalu meneruskannya ke router untuk memilih model.",
    points: [
      "Satu endpoint untuk semua model—cukup ganti nilai \"model\".",
      "Kunci API tetap aman di environment server.",
      "Respons diterima dalam field \"content\" atau format choices ala OpenAI.",
    ],
    specs: [["Metode", "POST"], ["Format", "application/json"], ["Field utama", "model · reasoningEffort · messages"]],
  },
  {
    cat: "api",
    title: "Menghubungkan Endpoint Backend",
    summary: "Simpan URL backend Anda di API Lab untuk mengaktifkan balasan AI.",
    body: "Buka API Lab, isi kolom Konfigurasi Endpoint Backend dengan URL proxy Anda, lalu tekan Simpan. Badge berubah menjadi \"Terhubung\" dan halaman Status dapat memeriksa jangkauannya.",
    points: [
      "Mendukung URL absolut (https://...) maupun relatif (/api/chat).",
      "Tombol Reset mengembalikan aplikasi ke mode pratinjau lokal.",
      "Pastikan backend mengizinkan CORS dari domain website ini.",
    ],
    specs: [["Contoh", "https://api.domainanda.com/api/chat"], ["Disimpan di", ENDPOINT_KEY], ["Mode default", "Lokal"]],
  },
  {
    cat: "api",
    title: "Privasi & Penyimpanan Data",
    summary: "Riwayat chat tersimpan lokal di browser Anda, bukan di server kami.",
    body: "Percakapan, preferensi tema, model, dan tingkat berpikir disimpan di localStorage perangkat Anda. Data hanya dikirim ke endpoint backend yang Anda konfigurasikan sendiri saat mengirim pesan.",
    points: [
      "Tidak ada pelacakan atau analitik pihak ketiga.",
      "Membersihkan data browser juga menghapus seluruh riwayat.",
      "Gunakan HTTPS pada endpoint backend untuk enkripsi transit.",
    ],
    specs: [["Lokasi", "Browser (lokal)"], ["Kuota", "± " + formatBytes(LOCAL_QUOTA)], ["Pengiriman data", "Hanya ke endpoint Anda"]],
  },
];
