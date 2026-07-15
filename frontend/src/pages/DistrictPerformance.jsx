import { useEffect, useState } from "react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";
import { api, fmt } from "../lib/api.js";
import FilterBar from "../components/FilterBar.jsx";

export default function DistrictPerformance() {
  const [rows, setRows] = useState([]);
  const [kategoriList, setKategoriList] = useState([]);
  const [filters, setFilters] = useState({});

  useEffect(() => {
    api.get("/api/kategori-senarai").then((r) => setKategoriList(r.data));
  }, []);

  useEffect(() => {
    api.get("/api/prestasi-daerah", { params: filters }).then((r) => setRows(r.data));
  }, [filters]);

  return (
    <div className="space-y-6">
      <FilterBar kategoriList={kategoriList} value={filters} onChange={setFilters} />

      <div className="card p-5">
        <h3 className="text-[15px] font-bold text-ink-900 mb-1">Perbandingan Jumlah Aduan Mengikut Daerah</h3>
        <p className="text-[12px] text-ink-500 mb-3">Disusun daripada tertinggi ke terendah</p>
        <ResponsiveContainer width="100%" height={320}>
          <BarChart data={rows} margin={{ left: -12, right: 12 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E7F3FA" />
            <XAxis dataKey="daerah" tick={{ fontSize: 11, fill: "#647285" }} angle={-20} textAnchor="end" height={60} />
            <YAxis tick={{ fontSize: 11, fill: "#647285" }} tickFormatter={(v) => fmt.format(v)} />
            <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #E7F3FA", fontSize: 12 }} formatter={(v) => fmt.format(v)} />
            <Bar dataKey="jumlah_aduan" fill="#0B5FA5" radius={[6, 6, 0, 0]} name="Jumlah Aduan" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="card p-5">
        <h3 className="text-[15px] font-bold text-ink-900 mb-4">Kedudukan Prestasi Daerah</h3>
        <div className="overflow-auto">
          <table className="w-full text-[13px]">
            <thead>
              <tr className="text-left text-ink-500 border-b border-paip-100">
                <th className="py-2 pr-3">Kedudukan</th>
                <th className="py-2 pr-3">Daerah</th>
                <th className="py-2 pr-3">Kategori Utama</th>
                <th className="py-2 pr-3 text-right">Jumlah Aduan</th>
                <th className="py-2 pr-3">Nisbah Berbanding Tertinggi</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const maxVal = rows[0]?.jumlah_aduan || 1;
                const pct = Math.round((r.jumlah_aduan / maxVal) * 100);
                return (
                  <tr key={r.daerah} className="border-b border-paip-50">
                    <td className="py-2.5 pr-3 text-ink-500">#{r.kedudukan}</td>
                    <td className="py-2.5 pr-3 font-semibold text-ink-900">{r.daerah}</td>
                    <td className="py-2.5 pr-3 text-ink-700">{r.kategori_utama}</td>
                    <td className="py-2.5 pr-3 text-right font-semibold text-ink-900">{fmt.format(r.jumlah_aduan)}</td>
                    <td className="py-2.5 pr-3 w-[240px]">
                      <div className="h-2 bg-paip-100 rounded-full overflow-hidden">
                        <div className="h-full bg-paip-700 rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
