/* =========================================================
   SIPERPUS - Script Gabungan (Beranda, Katalog, Layanan, Riwayat)
   ========================================================= */

/* ---------- 1. Data dan penyimpanan (localStorage) ---------- */
const KUNCI_BUKU = 'siperpus_buku';
const KUNCI_RIWAYAT = 'siperpus_riwayat';

const BUKU_AWAL = [];

let dataBuku = [];
let dataRiwayat = [];

function bacaStorage(kunci) {
  try {
    const mentah = localStorage.getItem(kunci);
    return mentah ? JSON.parse(mentah) : null;
  } catch (e) {
    return null;
  }
}

function simpanData() {
  try {
    localStorage.setItem(KUNCI_BUKU, JSON.stringify(dataBuku));
    localStorage.setItem(KUNCI_RIWAYAT, JSON.stringify(dataRiwayat));
  } catch (e) {
    /* abaikan */
  }
}

function muatData() {
  const bukuTersimpan = bacaStorage(KUNCI_BUKU);
  if (bukuTersimpan) {
    dataBuku = bukuTersimpan.map((b, idx) => ({
      ...b,
      kodeBuku: b.kodeBuku || `BK-${String(idx + 1).padStart(3, '0')}`,
    }));
  } else {
    dataBuku = BUKU_AWAL.map((b) => ({ ...b }));
  }

  dataRiwayat = bacaStorage(KUNCI_RIWAYAT) || [];
  simpanData();
}

/* ---------- 2. Fungsi bantu & Generator ID Otomatis ---------- */
function esc(teks) {
  return String(teks == null ? '' : teks)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function hariIni() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/* Generate ID Buku otomatis: BK-001, BK-002, dst. */
function generateKodeBuku() {
  if (!dataBuku || dataBuku.length === 0) return 'BK-001';
  const maxUrutan = dataBuku.reduce((max, item, idx) => {
    if (item.kodeBuku && item.kodeBuku.startsWith('BK-')) {
      const num = parseInt(item.kodeBuku.replace('BK-', ''), 10);
      return !isNaN(num) && num > max ? num : max;
    }
    return Math.max(max, idx + 1);
  }, 0);
  return `BK-${String(maxUrutan + 1).padStart(3, '0')}`;
}

/* Generate ID Transaksi otomatis: TRX-001, TRX-002, dst. */
function generateIdTransaksi() {
  if (!dataRiwayat || dataRiwayat.length === 0) return 'TRX-001';
  const maxUrutan = dataRiwayat.reduce((max, item) => {
    if (item.idTransaksi && item.idTransaksi.startsWith('TRX-')) {
      const num = parseInt(item.idTransaksi.replace('TRX-', ''), 10);
      return !isNaN(num) && num > max ? num : max;
    }
    if (item.idTransaksi && item.idTransaksi.startsWith('PJM-')) {
      const num = parseInt(item.idTransaksi.replace('PJM-', ''), 10);
      return !isNaN(num) && num > max ? num : max;
    }
    return max;
  }, dataRiwayat.length);
  return `TRX-${String(maxUrutan + 1).padStart(3, '0')}`;
}

function statusTransaksi(row, tanggalHariIni) {
  if (row.status === 'Selesai') return 'Selesai';
  if (row.tglKembali < tanggalHariIni) return 'Terlambat';
  return 'Sedang Dipinjam';
}

const KELAS_ERROR_FIELD = ['border-rose-400', 'focus:border-rose-500', 'bg-rose-50'];

/* ---------- 3. Penyimpanan sementara antar halaman (sessionStorage) ---------- */
const KUNCI_EDIT = 'siperpus_edit';
const KUNCI_NOTIF = 'siperpus_notif';

function bacaSesi(kunci) {
  try {
    const mentah = sessionStorage.getItem(kunci);
    return mentah ? JSON.parse(mentah) : null;
  } catch (e) {
    return null;
  }
}

function tulisSesi(kunci, nilai) {
  try {
    if (nilai === null) sessionStorage.removeItem(kunci);
    else sessionStorage.setItem(kunci, JSON.stringify(nilai));
  } catch (e) {
    /* abaikan */
  }
}

const ambilEdit = () => bacaSesi(KUNCI_EDIT);
const setEdit = (data) => tulisSesi(KUNCI_EDIT, data);

/* ---------- 4. Notifikasi ---------- */
const LAMA_NOTIFIKASI = 4000;
let pewaktuNotifikasi = null;

function tutupNotifikasi() {
  clearTimeout(pewaktuNotifikasi);
  const wadah = document.getElementById('notifikasi');
  if (wadah) wadah.innerHTML = '';
  tulisSesi(KUNCI_NOTIF, null);
}

function gambarNotifikasi(pesan, tipe, sisaMs) {
  const wadah = document.getElementById('notifikasi');
  if (!wadah) return;

  const warna =
    tipe === 'bahaya'
      ? 'bg-rose-50 border-rose-200 text-rose-800'
      : 'bg-emerald-50 border-emerald-200 text-emerald-800';

  wadah.innerHTML = `
    <div class="fixed top-24 right-4 z-50 animate-fade-in-up flex justify-end">
      <div class="flex items-center gap-4 px-4 py-3 rounded-xl shadow-xl border w-max max-w-[90vw] ${warna}">
        <span class="font-medium text-sm whitespace-nowrap">${esc(pesan)}</span>
        <button type="button" data-aksi="tutup-notifikasi" class="text-xl font-bold hover:opacity-60 transition-opacity">&times;</button>
      </div>
    </div>`;

  clearTimeout(pewaktuNotifikasi);
  pewaktuNotifikasi = setTimeout(tutupNotifikasi, sisaMs);
}

function pemicuNotifikasi(pesan, tipe = 'sukses') {
  tulisSesi(KUNCI_NOTIF, { pesan, tipe, sampai: Date.now() + LAMA_NOTIFIKASI });
  gambarNotifikasi(pesan, tipe, LAMA_NOTIFIKASI);
}

function pulihkanNotifikasi() {
  const tersimpan = bacaSesi(KUNCI_NOTIF);
  if (!tersimpan) return;
  const sisa = tersimpan.sampai - Date.now();
  if (sisa > 0) gambarNotifikasi(tersimpan.pesan, tersimpan.tipe, sisa);
  else tulisSesi(KUNCI_NOTIF, null);
}

/* ---------- 5. Inisialisasi Umum ---------- */
try {
  const nav = performance.getEntriesByType('navigation')[0];
  if (nav && nav.type === 'reload') {
    tulisSesi(KUNCI_EDIT, null);
    tulisSesi(KUNCI_NOTIF, null);
  }
} catch (e) {
  /* abaikan */
}

muatData();
pulihkanNotifikasi();

document.addEventListener('click', (ev) => {
  if (ev.target.closest('[data-aksi="tutup-notifikasi"]')) {
    tutupNotifikasi();
    return;
  }
  if (ev.target.closest('a[data-reset-edit]')) {
    setEdit(null);
  }
});

/* =========================================================
   6. LOGIKA HALAMAN BERANDA (index.html)
   ========================================================= */
(function initBeranda() {
  const tbodyTerbaru = document.getElementById('isi-tabel-terbaru');
  if (!tbodyTerbaru) return;

  const tanggal = hariIni();
  const jmlTotal = dataRiwayat.length;
  const jmlSelesai = dataRiwayat.filter((r) => r.status === 'Selesai').length;
  const jmlAktif = dataRiwayat.filter((r) => r.status !== 'Selesai' && r.tglKembali >= tanggal).length;
  const jmlTerlambat = dataRiwayat.filter((r) => r.status !== 'Selesai' && r.tglKembali < tanggal).length;

  document.getElementById('stat-total').textContent = jmlTotal;
  document.getElementById('stat-aktif').textContent = jmlAktif;
  document.getElementById('stat-selesai').textContent = jmlSelesai;
  document.getElementById('stat-terlambat').textContent = jmlTerlambat;

  const kelasBadge = {
    'Sedang Dipinjam': 'bg-amber-100 text-amber-800 border-amber-200',
    Selesai: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    Terlambat: 'bg-rose-100 text-rose-800 border-rose-200',
  };

  if (dataRiwayat.length === 0) {
    tbodyTerbaru.innerHTML = `
      <tr>
        <td colspan="6" class="p-12 text-center text-slate-500 font-medium">
          Belum ada data peminjaman di sistem.
        </td>
      </tr>`;
    return;
  }

  tbodyTerbaru.innerHTML = dataRiwayat
    .slice(0, 5)
    .map((row, index) => {
      const status = statusTransaksi(row, tanggal);
      const rawId = row.idTransaksi ? row.idTransaksi.replace(/^PJM-/, 'TRX-') : '';
      const idTransaksiTampil = rawId || `TRX-${String(dataRiwayat.length - index).padStart(3, '0')}`;

      return `
      <tr class="border-b border-slate-100 hover:bg-slate-50 transition text-sm">
        <td class="p-4 whitespace-nowrap">
          <span class="inline-block bg-blue-50 text-blue-700 border border-blue-200 px-2.5 py-1 rounded text-xs font-mono font-bold">
            ${esc(idTransaksiTampil)}
          </span>
        </td>
        <td class="p-4 text-slate-500 font-mono text-xs whitespace-nowrap">${esc(row.nim)}</td>
        <td class="p-4 font-semibold text-slate-800">${esc(row.nama)}</td>
        <td class="p-4 text-slate-700 font-medium">${esc(row.judulBuku)}</td>
        <td class="p-4 text-slate-600 whitespace-nowrap">${esc(row.tglKembali)}</td>
        <td class="p-4 text-center whitespace-nowrap">
          <span class="px-2.5 py-1 rounded-full text-xs font-bold border ${kelasBadge[status]}">${status}</span>
        </td>
      </tr>`;
    })
    .join('');

  const tautanSemua = document.getElementById('tautan-semua');
  if (tautanSemua) tautanSemua.hidden = false;
})();

/* =========================================================
   7. LOGIKA HALAMAN KATALOG BUKU (katalog.html)
   ========================================================= */
(function initKatalog() {
  const elFormBuku = document.getElementById('form-buku');
  const elTabelBuku = document.getElementById('isi-tabel-buku');
  if (!elFormBuku || !elTabelBuku) return;

  const BUKU_KOSONG = { id: null, judul: '', penulis: '', tahun: '', jumlah: '' };
  const KOLOM = ['judul', 'penulis', 'tahun', 'jumlah'];

  let formBuku = { ...BUKU_KOSONG };
  let errorBuku = {};
  let kataKunci = '';

  function tampilkanErrorKolom(nama) {
    const input = elFormBuku.querySelector(`[data-field="${nama}"]`);
    const pesan = elFormBuku.querySelector(`[data-error="${nama}"]`);
    const ada = Boolean(errorBuku[nama]);

    KELAS_ERROR_FIELD.forEach((k) => input.classList.toggle(k, ada));
    pesan.textContent = ada ? errorBuku[nama] : '';
    pesan.hidden = !ada;
  }

  function tampilkanForm() {
    const sedangUbah = Boolean(formBuku.id);

    KOLOM.forEach((nama) => {
      elFormBuku.querySelector(`[data-field="${nama}"]`).value = formBuku[nama];
      tampilkanErrorKolom(nama);
    });

    document.getElementById('judul-form').textContent = sedangUbah ? 'Ubah Data Buku' : 'Tambah Buku Baru';
    document.getElementById('tombol-simpan').textContent = sedangUbah ? 'Simpan' : 'Tambahkan';
    document.getElementById('tombol-batal').hidden = !sedangUbah;
  }

  function tampilkanTabel() {
    const k = kataKunci.toLowerCase();
    const dataDenganKode = dataBuku.map((b, index) => ({
      ...b,
      kodeBuku: b.kodeBuku || `BK-${String(index + 1).padStart(3, '0')}`,
    }));

    const terfilter = dataDenganKode.filter(
      (b) =>
        b.kodeBuku.toLowerCase().includes(k) ||
        b.judul.toLowerCase().includes(k) ||
        b.penulis.toLowerCase().includes(k)
    );

    if (terfilter.length === 0) {
      elTabelBuku.innerHTML = `
        <tr>
          <td colspan="5" class="py-20 text-center text-slate-500 font-medium bg-slate-50/40">
            Belum ada data.
            <button type="button" data-aksi="tambah-sekarang" class="text-blue-500 hover:text-blue-700 font-semibold hover:underline transition ml-1">
              Tambah sekarang &rarr;
            </button>
          </td>
        </tr>`;
      return;
    }

    elTabelBuku.innerHTML = terfilter
      .map(
        (buku) => `
        <tr>
          <td>
            <span class="inline-block bg-slate-100 text-slate-700 border border-slate-200 px-2 py-1 rounded text-xs font-mono font-bold whitespace-nowrap">
              ${esc(buku.kodeBuku)}
            </span>
          </td>
          <td>
            <div class="font-bold text-slate-800">${esc(buku.judul)}</div>
            <div class="text-xs text-slate-500 mt-0.5">Penulis: ${esc(buku.penulis)}</div>
          </td>
          <td class="text-center text-sm">${esc(buku.tahun)}</td>
          <td class="text-center">
            <span class="status-badge ${Number(buku.jumlah) > 0 ? 'status-success' : 'status-pending'}">${esc(buku.jumlah)} Eks</span>
          </td>
          <td class="text-center">
            <div class="flex flex-col justify-center gap-1.5">
              <button type="button" data-aksi="ubah" data-id="${esc(buku.id)}" class="bg-blue-50 text-blue-600 px-2 py-1 rounded text-xs font-bold hover:bg-blue-100 transition w-full">Ubah</button>
              <button type="button" data-aksi="hapus" data-id="${esc(buku.id)}" class="bg-rose-50 text-rose-600 px-2 py-1 rounded text-xs font-bold hover:bg-rose-100 transition w-full">Hapus</button>
            </div>
          </td>
        </tr>`
      )
      .join('');
  }

  function simpanBuku() {
    const f = formBuku;
    const galat = {};
    let valid = true;

    if (!f.judul) { galat.judul = 'Judul buku wajib diisi'; valid = false; }
    if (!f.penulis) { galat.penulis = 'Nama penulis wajib diisi'; valid = false; }

    if (!f.tahun) {
      galat.tahun = 'Wajib diisi';
      valid = false;
    } else if (Number(f.tahun) < 0) {
      galat.tahun = 'Tahun tidak valid';
      valid = false;
    }

    if (!f.jumlah) {
      galat.jumlah = 'Wajib diisi';
      valid = false;
    } else if (Number(f.jumlah) < 0) {
      galat.jumlah = 'Tidak valid';
      valid = false;
    }

    if (!valid) {
      errorBuku = galat;
      tampilkanForm();
      pemicuNotifikasi('Mohon periksa kembali kolom yang ditandai merah!', 'bahaya');
      return;
    }

    if (f.id) {
      dataBuku = dataBuku.map((b, idx) =>
        b.id === f.id
          ? { ...f, kodeBuku: f.kodeBuku || `BK-${String(idx + 1).padStart(3, '0')}` }
          : b
      );
      pemicuNotifikasi('Data buku berhasil diperbarui di katalog!');
    } else {
      const kodeBaru = generateKodeBuku();
      dataBuku = [...dataBuku, { ...f, id: Date.now(), kodeBuku: kodeBaru }];
      pemicuNotifikasi(`Buku baru (${kodeBaru}) berhasil ditambahkan ke katalog!`);
    }

    simpanData();
    formBuku = { ...BUKU_KOSONG };
    errorBuku = {};
    tampilkanForm();
    tampilkanTabel();
  }

  elFormBuku.addEventListener('submit', (ev) => {
    ev.preventDefault();
    simpanBuku();
  });

  elFormBuku.addEventListener('input', (ev) => {
    const nama = ev.target.dataset.field;
    if (!nama) return;
    formBuku[nama] = ev.target.value;
    if (errorBuku[nama]) {
      errorBuku[nama] = null;
      tampilkanErrorKolom(nama);
    }
  });

  const inputCari = document.getElementById('cari-buku');
  if (inputCari) {
    inputCari.addEventListener('input', (ev) => {
      kataKunci = ev.target.value;
      tampilkanTabel();
    });
  }

  document.addEventListener('click', (ev) => {
    const tombol = ev.target.closest('[data-aksi]');
    if (!tombol) return;
    const id = tombol.dataset.id;

    switch (tombol.dataset.aksi) {
      case 'tambah-sekarang':
        kataKunci = '';
        if (inputCari) inputCari.value = '';
        tampilkanTabel();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        elFormBuku.querySelector('[data-field="judul"]').focus();
        break;

      case 'ubah': {
        const buku = dataBuku.find((b) => String(b.id) === String(id));
        if (buku) {
          formBuku = { ...buku };
          errorBuku = {};
          tampilkanForm();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        break;
      }

      case 'hapus':
        if (confirm('Apakah Anda yakin ingin menghapus buku ini dari katalog?')) {
          dataBuku = dataBuku.filter((b) => String(b.id) !== String(id));
          simpanData();
          pemicuNotifikasi('Buku telah dihapus dari katalog.', 'bahaya');
          tampilkanTabel();
        }
        break;

      case 'batal':
        formBuku = { ...BUKU_KOSONG };
        errorBuku = {};
        tampilkanForm();
        break;
    }
  });

  tampilkanForm();
  tampilkanTabel();
})();

/* =========================================================
   8. LOGIKA HALAMAN AJUKAN LAYANAN (layanan.html)
   ========================================================= */
(function initLayanan() {
  const elFormLayanan = document.getElementById('form-layanan');
  if (!elFormLayanan) return;

  const LAYANAN_KOSONG = { nama: '', nim: '', email: '', judulBuku: '', tglPinjam: '', tglKembali: '', catatan: '' };
  const KOLOM_LAYANAN = ['nama', 'nim', 'email', 'judulBuku', 'tglPinjam', 'tglKembali', 'catatan'];

  let dataEditRiwayat = ambilEdit();
  let formLayanan = { ...LAYANAN_KOSONG };
  let errorLayanan = {};

  function opsiBuku() {
    const opsi = dataBuku
      .map((b) => {
        const jumlahDipinjam = dataRiwayat.filter((r) => r.judulBuku === b.judul && r.status !== 'Selesai').length;
        const sisaBuku = Number(b.jumlah) - jumlahDipinjam;
        const sedangEditBukuIni = dataEditRiwayat && dataEditRiwayat.judulBuku === b.judul;
        const habis = sisaBuku <= 0 && !sedangEditBukuIni;
        const label = habis
          ? `${b.judul} (Stok Habis)`
          : `${b.judul} (Sisa: ${sedangEditBukuIni ? sisaBuku + 1 : sisaBuku} Eks)`;

        return `<option value="${esc(b.judul)}" ${habis ? 'disabled class="text-slate-400 bg-slate-50"' : ''}>${esc(label)}</option>`;
      })
      .join('');

    return `<option value="">— Pilih Judul Buku —</option>${opsi}`;
  }

  function tampilkanErrorKolom(nama) {
    const input = elFormLayanan.querySelector(`[data-field="${nama}"]`);
    const pesan = elFormLayanan.querySelector(`[data-error="${nama}"]`);
    if (!pesan) return;
    const ada = Boolean(errorLayanan[nama]);

    KELAS_ERROR_FIELD.forEach((k) => input.classList.toggle(k, ada));
    if (nama === 'judulBuku') input.classList.toggle('text-rose-500', ada);
    pesan.textContent = ada ? errorLayanan[nama] : '';
    pesan.hidden = !ada;
  }

  function tampilkanForm() {
    const sedangEdit = Boolean(dataEditRiwayat);

    elFormLayanan.querySelector('[data-field="judulBuku"]').innerHTML = opsiBuku();

    KOLOM_LAYANAN.forEach((nama) => {
      elFormLayanan.querySelector(`[data-field="${nama}"]`).value = formLayanan[nama];
      tampilkanErrorKolom(nama);
    });

    document.getElementById('hitung-nim').textContent = `${formLayanan.nim.length}/9 digit`;
    document.getElementById('tgl-kembali').min = formLayanan.tglPinjam || '';
    document.getElementById('judul-halaman').textContent = sedangEdit ? 'Modifikasi Pengajuan' : 'Form Peminjaman Buku';
    document.getElementById('tombol-kirim').textContent = sedangEdit ? 'Simpan Perubahan' : 'Kirim Permohonan';
  }

  function kirimLayanan() {
    const f = formLayanan;
    const galat = {};
    let valid = true;

    if (!f.nama) { galat.nama = 'Nama lengkap wajib diisi'; valid = false; }

    if (!f.nim) {
      galat.nim = 'NIM wajib diisi'; valid = false;
    } else if (f.nim.length !== 9 || isNaN(f.nim)) {
      galat.nim = 'NIM harus berisi tepat 9 digit angka'; valid = false;
    }

    if (!f.email) { galat.email = 'Email wajib diisi'; valid = false; }
    if (!f.judulBuku) { galat.judulBuku = 'Pilih buku yang ingin dipinjam'; valid = false; }
    if (!f.tglPinjam) { galat.tglPinjam = 'Tanggal peminjaman wajib diisi'; valid = false; }

    if (!f.tglKembali) {
      galat.tglKembali = 'Tanggal kembali wajib diisi';
      valid = false;
    } else if (f.tglPinjam && f.tglKembali < f.tglPinjam) {
      galat.tglKembali = 'Tidak boleh sebelum tanggal pinjam';
      valid = false;
    }

    if (!valid) {
      errorLayanan = galat;
      tampilkanForm();
      pemicuNotifikasi('Mohon periksa kembali kolom yang ditandai merah!', 'bahaya');
      return;
    }

    if (dataEditRiwayat) {
      dataRiwayat = dataRiwayat.map((r) =>
        r.id === f.id
          ? { ...f, idTransaksi: f.idTransaksi ? f.idTransaksi.replace(/^PJM-/, 'TRX-') : generateIdTransaksi() }
          : r
      );
      pemicuNotifikasi('Berhasil: Perubahan riwayat peminjaman mahasiswa telah diperbarui!');
      setEdit(null);
    } else {
      const dataBaru = {
        ...f,
        id: Date.now(),
        idTransaksi: generateIdTransaksi(),
        tanggalForm: new Date().toLocaleDateString('id-ID'),
        status: 'Aktif',
      };
      dataRiwayat = [dataBaru, ...dataRiwayat];
      pemicuNotifikasi('Sukses: Permohonan peminjaman buku perpustakaan berhasil diajukan!');
    }

    simpanData();
    window.location.href = 'riwayat.html';
  }

  elFormLayanan.addEventListener('submit', (ev) => {
    ev.preventDefault();
    kirimLayanan();
  });

  elFormLayanan.addEventListener('input', (ev) => {
    const nama = ev.target.dataset.field;
    if (!nama) return;
    formLayanan[nama] = ev.target.value;

    if (errorLayanan[nama]) {
      errorLayanan[nama] = null;
      tampilkanErrorKolom(nama);
    }
    if (nama === 'nim') document.getElementById('hitung-nim').textContent = `${ev.target.value.length}/9 digit`;
    if (nama === 'tglPinjam') document.getElementById('tgl-kembali').min = ev.target.value || '';
  });

  document.getElementById('tombol-reset').addEventListener('click', () => {
    formLayanan = { ...LAYANAN_KOSONG };
    dataEditRiwayat = null;
    setEdit(null);
    errorLayanan = {};
    tampilkanForm();
  });

  if (dataEditRiwayat) {
    formLayanan = { ...dataEditRiwayat };
    pemicuNotifikasi('Data riwayat dimuat kembali ke formulir pengajuan.');
  }
  tampilkanForm();
})();

/* =========================================================
   9. LOGIKA HALAMAN RIWAYAT AKTIVITAS (riwayat.html)
   ========================================================= */
(function initRiwayat() {
  const elTabelRiwayat = document.getElementById('isi-tabel-riwayat');
  if (!elTabelRiwayat) return;

  function tampilkanRiwayat() {
    const tanggal = hariIni();

    const kelasBadge = {
      'Sedang Dipinjam': 'bg-amber-100 text-amber-800 border-amber-300',
      Selesai: 'bg-emerald-100 text-emerald-800 border-emerald-300',
      Terlambat: 'bg-rose-100 text-rose-800 border-rose-300',
    };

    if (dataRiwayat.length === 0) {
      elTabelRiwayat.innerHTML = `
        <tr>
          <td colspan="7" class="py-20 text-center text-slate-500 font-medium bg-slate-50/40">
            Belum ada data.
            <a href="layanan.html" data-reset-edit class="text-blue-500 hover:text-blue-700 font-semibold hover:underline transition ml-1">
              Tambah sekarang &rarr;
            </a>
          </td>
        </tr>`;
      return;
    }

    elTabelRiwayat.innerHTML = dataRiwayat
      .map((row, index) => {
        const status = statusTransaksi(row, tanggal);
        const selesai = row.status === 'Selesai';
        const rawId = row.idTransaksi ? row.idTransaksi.replace(/^PJM-/, 'TRX-') : '';
        const idTransaksiTampil = rawId || `TRX-${String(dataRiwayat.length - index).padStart(3, '0')}`;

        return `
        <tr>
          <td class="whitespace-nowrap">
            <span class="inline-block bg-blue-50 text-blue-700 border border-blue-200 px-2.5 py-1 rounded text-xs font-mono font-bold">
              ${esc(idTransaksiTampil)}
            </span>
          </td>
          <td>
            <div class="font-bold">${esc(row.nama)}</div>
            <div class="text-xs text-slate-500 mt-1">NIM: ${esc(row.nim)}</div>
          </td>
          <td>
            <div class="font-semibold text-slate-700">${esc(row.judulBuku)}</div>
            ${row.catatan ? `<div class="text-xs text-slate-500 italic mt-1">"${esc(row.catatan)}"</div>` : ''}
          </td>
          <td class="text-center text-sm whitespace-nowrap">
            <div>Mulai: ${esc(row.tglPinjam)}</div>
            <div class="text-blue-600 mt-1">Kembali: ${esc(row.tglKembali)}</div>
          </td>
          <td class="text-center align-middle whitespace-nowrap">
            <span class="inline-block whitespace-nowrap px-3 py-1.5 rounded-full text-xs font-bold border ${kelasBadge[status]}">${status}</span>
          </td>
          <td class="text-center whitespace-nowrap">
            ${
              selesai
                ? '<span class="text-emerald-600 font-bold text-sm">Tuntas</span>'
                : `<button type="button" data-aksi="kembalikan" data-id="${esc(row.id)}" class="bg-emerald-500 hover:bg-emerald-600 text-white px-3 py-2 rounded-lg text-xs font-bold transition shadow-sm whitespace-nowrap">Buku telah dikembalikan</button>`
            }
          </td>
          <td class="text-center whitespace-nowrap">
            ${
              selesai
                ? '<span class="text-slate-400 font-bold text-sm"></span>'
                : `<div class="flex justify-center gap-1.5">
                     <button type="button" data-aksi="ubah" data-id="${esc(row.id)}" class="bg-blue-50 text-blue-600 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-blue-100 transition">Ubah</button>
                     <button type="button" data-aksi="hapus" data-id="${esc(row.id)}" class="bg-rose-50 text-rose-600 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-rose-100 transition">Hapus</button>
                   </div>`
            }
          </td>
        </tr>`;
      })
      .join('');
  }

  document.addEventListener('click', (ev) => {
    const tombol = ev.target.closest('[data-aksi]');
    if (!tombol) return;
    const id = tombol.dataset.id;

    switch (tombol.dataset.aksi) {
      case 'ubah': {
        const row = dataRiwayat.find((r) => String(r.id) === String(id));
        if (row) {
          setEdit(row);
          window.location.href = 'layanan.html';
        }
        break;
      }

      case 'hapus':
        if (confirm('Apakah Anda yakin ingin menghapus arsip riwayat aktivitas ini?')) {
          dataRiwayat = dataRiwayat.filter((r) => String(r.id) !== String(id));
          simpanData();
          pemicuNotifikasi('Data riwayat aktivitas berhasil dihapus.', 'bahaya');
          tampilkanRiwayat();
        }
        break;

      case 'kembalikan':
        if (confirm('Konfirmasi: Tandai buku ini telah dikembalikan oleh mahasiswa?')) {
          dataRiwayat = dataRiwayat.map((r) => (String(r.id) === String(id) ? { ...r, status: 'Selesai' } : r));
          simpanData();
          pemicuNotifikasi('Buku telah berhasil dikembalikan!', 'sukses');
          tampilkanRiwayat();
        }
        break;
    }
  });

  tampilkanRiwayat();
})();