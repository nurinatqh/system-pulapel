# Sistem Aduan PAIP

## Kemaskini terkini (pusingan 5) — penanda ikut nama lokasi, bukan grid/titik mentah

Masalah yang dilaporkan: walaupun kluster grid (pusingan 3) mengurangkan bilangan penanda
pada zum jauh, ia tetap **berpecah kepada penanda demi penanda** apabila pengguna zum masuk
cukup dekat — pada akhirnya sistem masih boleh cuba melukis sehingga 171,139 penanda individu.
Ini bukan cara sistem GIS kerajaan biasa berfungsi; mereka kumpul ikut **nama tempat sebenar**
(Kampung, Taman, Felda, dll.), bukan ikut grid koordinat.

Penyelesaian — kolum baharu `lokasi_utama` / `lokasi_paparan` dikira **sekali** semasa server
`main.py` mula (`extract_lokasi_utama`, ~3 saat untuk 171k baris):

- Setiap alamat (cth. `"36, Jalan Seri Setali, Taman Semabok, 25300 Kuantan, Pahang, Malaysia"`)
  dipecah ikut koma, bahagian poskod+bandar dikesan, kemudian diimbas ke belakang untuk cari
  segmen "nama tempat" pertama yang bukan nombor rumah/lot dan bukan nama jalan — dalam contoh
  di atas, `TAMAN SEMABOK`. Singkatan (`Kg`, `Jln`, dll.) dinormalkan supaya `"Kg Padang"` dan
  `"Kampung Padang"` bercantum jadi satu kumpulan.
- Jika alamat tiada nama kawasan langsung (cth. hanya `"28100 Temerloh, Pahang, Malaysia"`), ia
  jatuh balik ke nama bandar/daerah — sama macam sistem sebenar, sesetengah rekod memang cuma
  digeokod setakat peringkat bandar.
- Hasil pada dataset ini: **171,139 baris → 4,447 lokasi bernama** seluruh Pahang (cth.
  Bentong sahaja: 11,619 aduan → 318 lokasi seperti "Kampung Janda Baik (628)", "Kampung
  Perting (465)", "Karak (282)").

API baharu:
- `GET /api/peta-lokasi` — penanda mod "Penanda Aduan" kini guna endpoint ini, dikumpul ikut
  `(daerah, lokasi_utama)`. Oleh kerana jumlah kumpulan (~4,447) jauh lebih kecil daripada
  jumlah baris (171k), ia tak perlu lagi bergantung kepada viewport/zum macam
  `/api/peta-kluster` dahulu — cukup ambil semula bila penapis berubah, dihadkan (`had`,
  lalai 500) ikut jumlah aduan terbanyak supaya paparan "Semua Daerah" yang belum ditapis
  tetap ringan.
- `GET /api/peta-lokasi-butiran` — pecahan kategori untuk satu lokasi (dimuat bila penanda
  diklik, sama macam gelembung kluster dahulu).
- `GET /api/lokasi-utama-detail` — butiran penuh (pecahan kategori & jenis aduan, aduan
  terkini, tahap risiko) untuk satu lokasi bernama, dibuka oleh butang "Klik untuk lihat
  semua aduan →" pada popup. Sama bentuk respons macam `/api/lokasi-detail` sedia ada
  (yang masih dipakai oleh jadual Blackspot untuk butiran satu alamat tepat) supaya
  `LocationDetailPanel` boleh guna kedua-duanya tanpa ubah besar.

Endpoint grid lama (`/api/peta-kluster`, `/api/peta-kluster-butiran`) dikekalkan dalam
backend (tak dipadam, sekadar tak dipanggil oleh UI lagi) sekiranya diperlukan semula.

## Kemaskini terkini (pusingan 4) — peta terikat kepada Pahang & auto-zum daerah

Isu yang dilaporkan: pilih penapis "Daerah" (cth. Bentong) pada Peta GIS Blackspot, tapi
peta terus kekal pada paparan zum-jauh seluruh Pahang — jadi walaupun data sudah betul
ditapis di server (`daerah=Bentong` dihantar dalam setiap panggilan API), pengguna nampak
gelembung berselerak di serata Pahang sebab **viewport peta sendiri tidak bertukar**, jadi
hanya sebahagian kecil kluster kelihatan pada skrin sekaligus dan sukar nampak ia sebenarnya
tertumpu di kawasan Bentong.

Fail sempadan daerah (`districts.geojson`, 11 daerah Pahang, sumber JUPEM/CAMS) yang
dibekalkan memang membantu — ia digunakan untuk:

- **`GET /api/sempadan-daerah`** (baharu) — backend memuatkan fail ini sekali semasa startup
  (`backend/data/pahang-districts.geojson`) dan menghidangkannya terus. Nama sifat `DISTRICT`
  dinormalkan (`Bentung` → `Bentong`) supaya ia padan tepat dengan lajur `daerah` dalam
  `complaints.csv` — tanpa ini, carian sempadan untuk "Bentong" akan gagal senyap.
- **Auto-zum ke daerah dipilih** (`FokusDaerah` dalam `GisMap.jsx`) — apabila penapis Daerah
  bertukar, peta `flyToBounds()` terus ke sempadan sebenar daerah itu (bukan hanya tukar
  `center`/`zoom` meneka-neka). Pilih "Semua Daerah" pula kembalikan peta ke pandangan penuh
  Pahang.
- **Lapisan sempadan daerah** pada peta (boleh togol dalam kawalan lapisan, "Sempadan
  Daerah") — semua 11 daerah dilukis sebagai garis nipis, daerah yang sedang ditapis
  di-highlight (garis biru pekat + isi lut sinar) supaya jelas kawasan mana sedang dilihat.
- **`maxBounds` peta dihadkan kepada sempadan Pahang** (+0.35° penampan) — pengguna tidak
  boleh pan/scroll keluar ke negeri lain (Selangor, Perak, Kelantan, dll.), memastikan peta
  ini kekal fokus Pahang sahaja.

Nota data: semakan silang titik lat/lng terhadap poligon sempadan sebenar menunjukkan
~97–98% titik berada tepat dalam poligon daerah yang ditanda pada baris itu; ~2-3% adalah
"noise" geocoding (titik terlalu hampir sempadan/tersilap sedikit) — ini kekal kelihatan
sebagai gelembung terpencil sekali-sekala walaupun selepas pembaikan ini, dan boleh
dibersihkan lagi kemudian jika perlu (contohnya tapis titik yang jatuh di luar poligon
daerah yang didakwa).

Prototaip sistem GIS untuk memantau aduan pelanggan PAIP (Pengurusan Air Pahang Berhad),
menggantikan Power BI dengan sistem web yang boleh diakses semua staf. Modul "Blackspot"
(Peta GIS Blackspot, Analisis Blackspot) adalah salah satu ciri di dalam sistem ini, bukan
nama keseluruhan sistem.

## Kemaskini terkini (pusingan 3) — prestasi peta

Pusingan 2 memaparkan **semua** 171,139 titik sekali gus pada mod "Penanda Aduan" (payload
~30-40MB, semua dihantar ke pelayar sebagai elemen React lalu dikelompokkan di sisi klien).
Ini yang menyebabkan peta lag/lambat termuat apabila data besar — makin ramai staf guna
sistem dengan data sebenar, makin teruk. Diselesaikan macam ini:

- **Kluster kini dikira di server (`/api/peta-kluster`), bukan di pelayar.** Titik
  dikumpulkan mengikut grid yang saiznya bergantung kepada tahap zum semasa (grid besar bila
  zum jauh, grid kecil bila zum dekat) — konsep yang sama macam Google Maps/`supercluster`,
  tapi dilaksana dengan `pandas.groupby` sahaja kerana saiz data kita (171k baris) tidak
  memerlukan indeks spatial khusus.
- **Peta hanya minta data untuk kawasan yang kelihatan (viewport) semasa**, bukan seluruh
  Pahang. Bila pengguna pan/zum, sempadan peta (`utara`/`selatan`/`timur`/`barat`) dihantar
  sekali dengan tahap zum, dan server pulangkan hanya kluster berkaitan kawasan itu — biasanya
  puluhan hingga beberapa ratus kluster sahaja, bukan ratusan ribu titik.
- Contoh sebenar dari dataset ini: pada zum awal (zum 8, seluruh Pahang), 171,139 titik
  dimampatkan kepada **~68 kluster**. Bila pengguna zum masuk ke satu daerah, kluster itu
  pecah kepada kluster lebih halus / titik individu secara automatik.
- Sel grid yang hanya ada **1** aduan dipaparkan terus sebagai penanda titik individu (bukan
  gelembung) dengan popup butiran penuh macam sebelum ini. Sel dengan lebih daripada 1 aduan
  jadi gelembung kluster (saiz & warna ikut kiraan) — klik gelembung untuk zum masuk.
- **Heatmap kini dihadkan kepada sampel 25,000 titik** (`/api/peta-heatmap?had=`, lalai
  25,000). `leaflet.heat` melukis kepekatan guna *blur radius*, jadi sampel wakil kelihatan
  serupa dengan semua 171k titik secara visual, tapi payload & kerja pelayar jauh lebih
  ringan. Boleh naikkan had ini kalau perlu laporan yang guna setiap titik.
- Mod Heatmap dan mod Penanda kini **hanya fetch data masing-masing bila mod itu aktif**
  (dahulu Heatmap sentiasa fetch walaupun mod Penanda sedang dipaparkan).
- Pakej `react-leaflet-cluster` (cluster sisi-klien) tidak lagi digunakan pada peta — digantikan
  sepenuhnya dengan kluster sisi-server di atas.
- Bulatan kluster kini **tak bertindih** dan **ada angka terus dalam bubble** (macam gaya
  Leaflet.markercluster/gambar rujukan asal) — dua isu yang diperbetulkan:
  1. Saiz grid (`saiz_grid_mengikut_zoom`) dilebarkan supaya jarak antara pusat kluster
     bersebelahan lebih kurang ~110px pada skrin di setiap tahap zum (disahkan secara
     numerik terhadap dataset sebenar — lihat ujian dalam commit ni).
  2. Radius maksimum bubble dikecilkan (22px, dulu 34px) supaya sentiasa lebih kecil
     daripada jarak grid di atas — jadi dua bubble berdekatan tak akan pernah bertindih.
  - Angka dalam bubble dipendekkan format "1.2k" bila lebih 1000.
- **Hover pada bubble papar tooltip ringkas** (daerah + kategori dominan + jumlah) tanpa
  perlu klik — **klik bubble papar pecahan penuh** dalam popup: berapa daerah/lokasi terlibat,
  pecahan ikut daerah (cth "Kuantan — 12 aduan, Rompin — 5 aduan"), lokasi teratas, dan tarikh
  aduan terkini (`/api/peta-kluster-butiran`, dimuat secara *lazy* bila diklik supaya senarai
  kluster utama kekal ringan). Butang "Zum masuk kawasan ini" dalam popup untuk drill-down.



## Kemaskini pusingan 2

- **Semua data kini dipaparkan penuh** — `/api/peta` (penanda) dan `/api/peta-heatmap` (**Heatmap**,
  label ditukar daripada "Peta Panas") tidak lagi dihadkan kepada 4,000 / 60,000 sampel. Kedua-dua
  endpoint memulangkan `jumlah_penuh` (171,139) dan `jumlah_dipaparkan` supaya UI boleh tunjuk
  dengan jelas semua data sedang dipaparkan. Lapisan penanda guna cluster + chunked loading supaya
  kekal laju walaupun 100k+ titik.
- **Klik lokasi pada peta / jadual Blackspot** kini buka panel "Butiran Lokasi" (`LocationDetailPanel`)
  — jumlah aduan, tahap risiko, pecahan kategori & jenis aduan, dan aduan terkini untuk alamat
  tersebut (endpoint baru `/api/lokasi-detail`).
- **Analisis Blackspot** kini dipaparkan semua ~42,500 lokasi dengan **muka surat sebenar**
  (`halaman`/`saiz` di `/api/blackspot`), bukan dihadkan top-100 sahaja.
- **Klasifikasi risiko kini dinamik**, dikira daripada persentil taburan aduan-per-lokasi semasa
  (95≈Tinggi, 75≈Sederhana) dan bukan nombor tetap "≥30" — supaya klasifikasi kekal masuk akal
  walau berapa besar/kecil set data selepas penapis. Ambang sebenar dipaparkan pada UI.
- **Analisis Aduan** kini papar **semua** jenis aduan (22 jenis sebenar, bukan top-15), dan ada
  penapis **Jenis Aduan** berasingan supaya "Lain-Lain" tidak tercampur dengan 4 kategori utama.
- **Semua nombor** di seluruh sistem kini format perakaunan (`171,139` bukan `171139`) melalui
  `Intl.NumberFormat("ms-MY")` — termasuk paksi carta dan tooltip.
- **Peta GIS** kini default kepada **Heatmap** — ringan (lukisan kanvas), boleh tunjuk semua titik
  tanpa lag. Togol "Penanda Aduan" untuk lihat butiran individu. Penapis di-*debounce* (400ms).
- Sidebar kini papar **logo PAIP sahaja** (tiada teks tajuk sistem).
- Label "Titik Hitam" ditukar kepada **"Blackspot"** di seluruh antara muka supaya lebih jelas.
- Blok pengguna palsu ("Pengguna PAIP / Jabatan Operasi") di bar atas telah **dibuang** — sistem
  ini tiada login sebenar buat masa ini, jadi tiada maklumat pengguna direka-reka.

---

## Apa yang ada dalam prototaip ini

| Modul | Status |
|---|---|
| Papan Pemuka (KPI, trend, taburan kategori, top 10 daerah, aduan terkini) | ✅ Berfungsi penuh, data sebenar |
| Peta GIS Titik Hitam (marker, cluster, 3 jenis peta asas, popup penuh) | ✅ Berfungsi penuh, data sebenar |
| Analisis Aduan (trend bulanan ikut kategori, jenis aduan, jadual daerah×kategori) | ✅ Berfungsi penuh, data sebenar |
| Analisis Titik Hitam (kedudukan, klasifikasi risiko) | ✅ Berfungsi penuh, data sebenar |
| Prestasi Daerah (perbandingan & kedudukan) | ✅ Berfungsi penuh, data sebenar |
| Rekod Aduan (carian, penapis, muka surat) | ✅ Berfungsi penuh, data sebenar |
| Laporan & Muat Turun (CSV ikut penapis) | ✅ Berfungsi (CSV sahaja, PDF belum) |
| Pentadbiran | 🔲 Rangka UI sahaja — belum ada login/role sebenar |

**Nota penting mengenai data:** dataset yang dibekalkan (171,139 rekod, Jan 2024 – Jun 2026)
**tidak mempunyai lajur Status (selesai/belum selesai) atau kos penyelenggaraan/masa tindak balas.**
Mengikut keputusan semasa perbincangan, KPI berkaitan perkara itu (Aduan Selesai, Kadar
Penyelesaian, Jumlah Kos Penyelenggaraan, Masa Tindak Balas) **sengaja tidak dimasukkan**
buat masa ini supaya tiada angka rekaan dipaparkan kepada pengurusan. Apabila data itu ada
(contohnya lajur status dari sistem tiket), beritahu saya — ia mudah ditambah pada
`backend/main.py` dan `Dashboard.jsx`.

---

## Struktur projek

```
pulapel-system/
├── backend/              FastAPI (Python)
│   ├── main.py
│   ├── requirements.txt
│   └── data/complaints.csv   ← data yang telah dibersihkan (171,139 baris)
└── frontend/             React + Vite + Tailwind
    ├── src/
    │   ├── pages/         8 modul mengikut menu navigasi
    │   ├── components/    Sidebar, Topbar, KpiCard, FilterBar
    │   └── lib/api.js
    └── public/
        ├── logo-paip.png
        └── bg-hero.png
```

---

## Jalankan di VSCode (tempatan)

### 1. Backend (Terminal 1)

```bash
cd backend
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

Backend akan jalan di `http://localhost:8000`. Cuba buka `http://localhost:8000/api/health`
untuk pastikan data dimuatkan (patut papar `"rekod": 171139`).

### 2. Frontend (Terminal 2)

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Buka `http://localhost:5173` — sistem akan automatik memanggil backend di `localhost:8000`.

---

## Deploy percuma

Sistem ini dua bahagian berasingan, jadi setiap satu di-host secara berasingan (kedua-duanya
ada pelan percuma):

### Frontend → Vercel

1. Push folder `frontend/` ke repo GitHub.
2. Di Vercel: **New Project** → import repo → **Root Directory** = `frontend`.
3. Framework akan dikesan automatik sebagai Vite.
4. Dalam **Environment Variables**, tambah:
   `VITE_API_URL` = URL backend anda (contoh: `https://pulapel-api.onrender.com`)
5. Deploy.

### Backend → Render.com (free web service)

Vercel tidak sesuai untuk backend FastAPI yang memuatkan dataset besar dalam memori (had masa
serverless & cold start). Render.com free tier lebih sesuai untuk prototaip ini:

1. Push folder `backend/` ke repo GitHub (boleh repo sama, root directory `backend`).
2. Di Render: **New Web Service** → sambung repo.
3. Root Directory: `backend`
4. Build Command: `pip install -r requirements.txt`
5. Start Command: `uvicorn main:app --host 0.0.0.0 --port $PORT`
6. Selepas deploy, salin URL Render dan masukkan sebagai `VITE_API_URL` di Vercel (langkah di atas),
   kemudian redeploy frontend.

*(Railway.app atau Fly.io free tier juga boleh digunakan dengan cara yang sama jika Render tidak sesuai.)*

---

## Nota reka bentuk

- Bahasa Melayu penuh, mengikut istilah dalam prototaip Streamlit sedia ada (Papan Pemuka,
  Jumlah Aduan, Trend Bulanan, dll.) supaya staf yang sudah biasa tidak keliru.
- Tema cerah/lembut (bukan gelap) — palet biru PAIP di atas latar putih-kebiruan, seperti
  diminta, supaya kelihatan tenang dan profesional gaya sistem kerajaan.
- Logo PAIP di panel atas sidebar (bukan tab pelayar sahaja) supaya nampak seperti sistem rasmi.
- Emoji sengaja tidak digunakan dalam UI — ikon garis (Lucide) digunakan untuk kelihatan formal.
- Peta ada 3 pilihan lapisan (Peta Jalan / Satelit / Topografi) melalui kawalan lapisan di
  penjuru atas kanan peta.

## Sambungan akan datang (tidak dalam skop prototaip ini)

- Login & kawalan peranan sebenar (JWT/OAuth)
- Muat naik data terus dari UI (Pentadbiran)
- Laporan PDF
- Heatmap kepadatan (lapisan tambahan)
- Sepadanan dengan pangkalan data Black Spot rasmi PAIP untuk ukur kejayaan 90% Black Spot
- PostgreSQL menggantikan CSV apabila data bertambah besar
