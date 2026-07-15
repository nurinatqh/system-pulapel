import { useEffect, useState } from "react";
import { api } from "../lib/api.js";
import FilterBar from "../components/FilterBar.jsx";
import { FileDown, FileSpreadsheet } from "lucide-react";

export default function Reports() {
  const [daerahList, setDaerahList] = useState([]);
  const [kategoriList, setKategoriList] = useState([]);
  const [jenisAduanList, setJenisAduanList] = useState([]);
  const [filters, setFilters] = useState({});

  useEffect(() => {
    api.get("/api/daerah-senarai").then((r) => setDaerahList(r.data));
    api.get("/api/kategori-senarai").then((r) => setKategoriList(r.data));
    api.get("/api/jenis-aduan-senarai").then((r) => setJenisAduanList(r.data));
  }, []);

  const muatTurun = () => {
    const params = new URLSearchParams(filters).toString();
    const url = `${api.defaults.baseURL}/api/eksport${params ? `?${params}` : ""}`;
    window.open(url, "_blank");
  };

  return (
    <div className="space-y-6">
      <FilterBar daerahList={daerahList} kategoriList={kategoriList} jenisAduanList={jenisAduanList} value={filters} onChange={setFilters} />

      <div className="card p-6">
        <h3 className="text-[15px] font-bold text-ink-900 mb-1">Jana Laporan</h3>
        <p className="text-[12.5px] text-ink-500 mb-5">
          Muat turun rekod aduan mengikut penapis yang dipilih di atas. Format CSV boleh dibuka terus dengan Excel.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl">
          <button
            onClick={muatTurun}
            className="flex items-center gap-3 p-4 rounded-xl border border-paip-100 bg-paip-50 hover:bg-paip-100 transition-colors text-left"
          >
            <FileSpreadsheet className="text-paip-800" size={22} />
            <div>
              <p className="text-[13.5px] font-semibold text-ink-900">Laporan Aduan (CSV)</p>
              <p className="text-[11.5px] text-ink-500">Ikut penapis semasa</p>
            </div>
          </button>

          <div className="flex items-center gap-3 p-4 rounded-xl border border-dashed border-paip-100 text-left opacity-60">
            <FileDown className="text-ink-500" size={22} />
            <div>
              <p className="text-[13.5px] font-semibold text-ink-700">Laporan PDF</p>
              <p className="text-[11.5px] text-ink-500">Akan datang</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
