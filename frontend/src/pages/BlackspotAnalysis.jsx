import { useEffect, useState } from "react";
import { api, fmt } from "../lib/api.js";
import FilterBar from "../components/FilterBar.jsx";
import LocationDetailPanel from "../components/LocationDetailPanel.jsx";
import { Flame, ChevronLeft, ChevronRight } from "lucide-react";

const RISIKO_STYLE = {
  Tinggi: "bg-red-50 text-status-high border border-red-100",
  Sederhana: "bg-amber-50 text-status-mid border border-amber-100",
  Rendah: "bg-green-50 text-status-low border border-green-100",
};

const SAIZ = 50;

export default function BlackspotAnalysis() {
  const [result, setResult] = useState({
    jumlah_rekod: 0,
    ambang_tinggi: 0,
    ambang_sederhana: 0,
    ringkasan: { Tinggi: 0, Sederhana: 0, Rendah: 0 },
    data: [],
  });
  const [daerahList, setDaerahList] = useState([]);
  const [kategoriList, setKategoriList] = useState([]);
  const [jenisAduanList, setJenisAduanList] = useState([]);
  const [filters, setFilters] = useState({});
  const [halaman, setHalaman] = useState(1);
  const [loading, setLoading] = useState(true);
  const [lokasiDipilih, setLokasiDipilih] = useState(null);

  useEffect(() => {
    api.get("/api/daerah-senarai").then((r) => setDaerahList(r.data));
    api.get("/api/kategori-senarai").then((r) => setKategoriList(r.data));
    api.get("/api/jenis-aduan-senarai").then((r) => setJenisAduanList(r.data));
  }, []);

  useEffect(() => {
    setHalaman(1);
  }, [filters]);

  useEffect(() => {
    setLoading(true);
    api
      .get("/api/blackspot", { params: { ...filters, halaman, saiz: SAIZ } })
      .then((r) => setResult(r.data))
      .finally(() => setLoading(false));
  }, [filters, halaman]);

  const jumlahHalaman = Math.max(1, Math.ceil(result.jumlah_rekod / SAIZ));

  return (
    <div className="space-y-6">
      <FilterBar
        daerahList={daerahList}
        kategoriList={kategoriList}
        jenisAduanList={jenisAduanList}
        value={filters}
        onChange={setFilters}
      />

      <div className="grid grid-cols-3 gap-4">
        {["Tinggi", "Sederhana", "Rendah"].map((r) => (
          <div key={r} className="card p-4 flex items-center gap-3">
            <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${RISIKO_STYLE[r]}`}>
              <Flame size={18} />
            </div>
            <div>
              <p className="text-[12px] text-ink-500">Risiko {r}</p>
              <p className="text-xl font-display font-bold text-ink-900">{fmt.format(result.ringkasan[r] || 0)}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="card p-5">
        <div className="flex flex-wrap items-start justify-between gap-2 mb-1">
          <h3 className="text-[15px] font-bold text-ink-900">Kedudukan Blackspot</h3>
          <p className="text-[12px] text-ink-500">{fmt.format(result.jumlah_rekod)} lokasi dijumpai</p>
        </div>
        <p className="text-[12px] text-ink-500 mb-4">
          Lokasi disusun mengikut kekerapan aduan berulang. Klasifikasi risiko dikira secara dinamik daripada taburan
          persentil semasa (bukan nombor tetap): Tinggi (&ge;{fmt.format(result.ambang_tinggi)} aduan), Sederhana
          ({fmt.format(result.ambang_sederhana)}–{fmt.format(Math.max(result.ambang_tinggi - 1, result.ambang_sederhana))}),
          Rendah (&lt;{fmt.format(result.ambang_sederhana)}). Klik mana-mana baris untuk butiran penuh.
        </p>
        <div className="overflow-auto">
          <table className="w-full text-[13px]">
            <thead>
              <tr className="text-left text-ink-500 border-b border-paip-100">
                <th className="py-2 pr-3">#</th>
                <th className="py-2 pr-3">Lokasi</th>
                <th className="py-2 pr-3">Daerah</th>
                <th className="py-2 pr-3">Kategori Dominan</th>
                <th className="py-2 pr-3 text-right">Jumlah Aduan</th>
                <th className="py-2 pr-3">Klasifikasi Risiko</th>
              </tr>
            </thead>
            <tbody>
              {result.data.map((r) => (
                <tr
                  key={r.kedudukan}
                  className="border-b border-paip-50 hover:bg-paip-50/50 cursor-pointer"
                  onClick={() => setLokasiDipilih({ alamat: r.alamat, daerah: r.daerah })}
                >
                  <td className="py-2 pr-3 text-ink-500">{r.kedudukan}</td>
                  <td className="py-2 pr-3 text-ink-900 max-w-[280px] truncate" title={r.alamat}>{r.alamat}</td>
                  <td className="py-2 pr-3 text-ink-700">{r.daerah}</td>
                  <td className="py-2 pr-3 text-ink-700">{r.kategori_utama}</td>
                  <td className="py-2 pr-3 text-right font-semibold text-ink-900">{fmt.format(r.jumlah)}</td>
                  <td className="py-2 pr-3">
                    <span className={`px-2.5 py-1 rounded-full text-[11.5px] font-semibold ${RISIKO_STYLE[r.risiko]}`}>
                      {r.risiko}
                    </span>
                  </td>
                </tr>
              ))}
              {!loading && result.data.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-ink-500">Tiada rekod dijumpai.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between mt-4 pt-3 border-t border-paip-100">
          <p className="text-[12px] text-ink-500">Halaman {fmt.format(halaman)} daripada {fmt.format(jumlahHalaman)}</p>
          <div className="flex gap-2">
            <button
              disabled={halaman <= 1}
              onClick={() => setHalaman((h) => h - 1)}
              className="p-2 rounded-lg border border-paip-100 disabled:opacity-40 hover:bg-paip-50"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              disabled={halaman >= jumlahHalaman}
              onClick={() => setHalaman((h) => h + 1)}
              className="p-2 rounded-lg border border-paip-100 disabled:opacity-40 hover:bg-paip-50"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {lokasiDipilih && (
        <LocationDetailPanel
          alamat={lokasiDipilih.alamat}
          daerah={lokasiDipilih.daerah}
          onClose={() => setLokasiDipilih(null)}
        />
      )}
    </div>
  );
}
