import { useEffect, useState } from "react";
import { api, fmt } from "../lib/api.js";
import FilterBar from "../components/FilterBar.jsx";
import { ChevronLeft, ChevronRight } from "lucide-react";

const SAIZ = 20;

export default function ComplaintRecords() {
  const [result, setResult] = useState({ jumlah_rekod: 0, data: [] });
  const [daerahList, setDaerahList] = useState([]);
  const [kategoriList, setKategoriList] = useState([]);
  const [jenisAduanList, setJenisAduanList] = useState([]);
  const [filters, setFilters] = useState({});
  const [halaman, setHalaman] = useState(1);

  useEffect(() => {
    api.get("/api/daerah-senarai").then((r) => setDaerahList(r.data));
    api.get("/api/kategori-senarai").then((r) => setKategoriList(r.data));
    api.get("/api/jenis-aduan-senarai").then((r) => setJenisAduanList(r.data));
  }, []);

  useEffect(() => {
    setHalaman(1);
  }, [filters]);

  useEffect(() => {
    api.get("/api/rekod", { params: { ...filters, halaman, saiz: SAIZ } }).then((r) => setResult(r.data));
  }, [filters, halaman]);

  const jumlahHalaman = Math.max(1, Math.ceil(result.jumlah_rekod / SAIZ));

  return (
    <div className="space-y-6">
      <FilterBar daerahList={daerahList} kategoriList={kategoriList} jenisAduanList={jenisAduanList} value={filters} onChange={setFilters} showSearch />

      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-[15px] font-bold text-ink-900">Rekod Aduan</h3>
          <p className="text-[12.5px] text-ink-500">{fmt.format(result.jumlah_rekod)} rekod dijumpai</p>
        </div>

        <div className="overflow-auto">
          <table className="w-full text-[12.5px]">
            <thead>
              <tr className="text-left text-ink-500 border-b border-paip-100">
                <th className="py-2 pr-3">Tarikh</th>
                <th className="py-2 pr-3">Jenis Aduan</th>
                <th className="py-2 pr-3">Kategori</th>
                <th className="py-2 pr-3">Daerah</th>
                <th className="py-2 pr-3">Alamat</th>
                <th className="py-2 pr-3">Ketepatan Lokasi</th>
              </tr>
            </thead>
            <tbody>
              {result.data.map((r, i) => (
                <tr key={i} className="border-b border-paip-50 hover:bg-paip-50/50">
                  <td className="py-2 pr-3 whitespace-nowrap text-ink-700">{r.tarikh}</td>
                  <td className="py-2 pr-3 font-medium text-ink-900">{r.jenis_aduan}</td>
                  <td className="py-2 pr-3 text-ink-700">{r.kategori}</td>
                  <td className="py-2 pr-3 text-ink-700">{r.daerah}</td>
                  <td className="py-2 pr-3 text-ink-700 max-w-[320px] truncate" title={r.alamat}>{r.alamat}</td>
                  <td className="py-2 pr-3 text-ink-500">{r.ketepatan}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between mt-4 pt-3 border-t border-paip-100">
          <p className="text-[12px] text-ink-500">Halaman {halaman} daripada {fmt.format(jumlahHalaman)}</p>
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
    </div>
  );
}
