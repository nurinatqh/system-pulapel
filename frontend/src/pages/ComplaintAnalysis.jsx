import { useEffect, useState } from "react";
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  BarChart, Bar,
} from "recharts";
import { api, fmt } from "../lib/api.js";
import FilterBar from "../components/FilterBar.jsx";

const KATEGORI_WARNA = {
  "Paip Bocor": "#0B5FA5",
  "Terputus Bekalan": "#C0473E",
  "Paip Pecah": "#C98A2B",
  "Tekanan Rendah": "#4FB6D6",
  "Lain-Lain": "#A8B6C3",
};

export default function ComplaintAnalysis() {
  const [data, setData] = useState(null);
  const [daerahList, setDaerahList] = useState([]);
  const [jenisAduanList, setJenisAduanList] = useState([]);
  const [filters, setFilters] = useState({});

  useEffect(() => {
    api.get("/api/daerah-senarai").then((r) => setDaerahList(r.data));
    api.get("/api/jenis-aduan-senarai").then((r) => setJenisAduanList(r.data));
  }, []);

  useEffect(() => {
    api.get("/api/analisis-aduan", { params: filters }).then((r) => setData(r.data));
  }, [filters]);

  if (!data) return <div className="card p-8 text-center text-ink-500">Memuatkan analisis...</div>;

  // pivot trend_bulanan_kategori into rows per month with a column per category
  const months = [...new Set(data.trend_bulanan_kategori.map((d) => d.label))].sort();
  const kategoris = [...new Set(data.trend_bulanan_kategori.map((d) => d.kategori))];
  const pivoted = months.map((m) => {
    const row = { label: m };
    kategoris.forEach((k) => {
      const hit = data.trend_bulanan_kategori.find((d) => d.label === m && d.kategori === k);
      row[k] = hit ? hit.jumlah : 0;
    });
    return row;
  });

  const chartHeight = Math.max(340, data.jenis_aduan.length * 24);

  return (
    <div className="space-y-6">
      <FilterBar daerahList={daerahList} jenisAduanList={jenisAduanList} value={filters} onChange={setFilters} />

      <p className="text-[12px] text-ink-500 -mt-2">
        Tapis mengikut <b>Jenis Aduan</b> di atas untuk mengasingkan kategori "Lain-Lain" daripada 4 kategori utama —
        jumlah semasa penapis ini: <b className="text-ink-900">{fmt.format(data.jumlah_rekod)}</b> aduan.
      </p>

      <div className="card p-5">
        <h3 className="text-[15px] font-bold text-ink-900 mb-1">Trend Bulanan Mengikut Kategori</h3>
        <p className="text-[12px] text-ink-500 mb-3">Corak aduan bagi 4 kategori utama + Lain-Lain dari semasa ke semasa</p>
        <ResponsiveContainer width="100%" height={320}>
          <LineChart data={pivoted} margin={{ left: -12, right: 12 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E7F3FA" />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#647285" }} minTickGap={30} />
            <YAxis tick={{ fontSize: 11, fill: "#647285" }} tickFormatter={(v) => fmt.format(v)} />
            <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #E7F3FA", fontSize: 12 }} formatter={(v) => fmt.format(v)} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            {kategoris.map((k) => (
              <Line key={k} type="monotone" dataKey={k} stroke={KATEGORI_WARNA[k] || "#647285"} strokeWidth={2} dot={false} />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-5">
          <h3 className="text-[15px] font-bold text-ink-900 mb-1">Pecahan Mengikut Jenis Aduan (Semua)</h3>
          <p className="text-[12px] text-ink-500 mb-3">
            Semua {fmt.format(data.jenis_aduan.length)} jenis aduan sebenar — tidak dihadkan kepada senarai teratas sahaja
          </p>
          <ResponsiveContainer width="100%" height={chartHeight}>
            <BarChart data={data.jenis_aduan} layout="vertical" margin={{ left: 10, right: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E7F3FA" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 11, fill: "#647285" }} tickFormatter={(v) => fmt.format(v)} />
              <YAxis type="category" dataKey="jenis_aduan" tick={{ fontSize: 11, fill: "#1B2733" }} width={170} />
              <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #E7F3FA", fontSize: 12 }} formatter={(v) => fmt.format(v)} />
              <Bar dataKey="jumlah" fill="#1272BE" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card p-5">
          <h3 className="text-[15px] font-bold text-ink-900 mb-3">Kategori Aduan Mengikut Daerah</h3>
          <div className="overflow-auto max-h-[340px]">
            <table className="w-full text-[12.5px]">
              <thead className="sticky top-0 bg-white">
                <tr className="text-left text-ink-500 border-b border-paip-100">
                  <th className="py-2 pr-2">Daerah</th>
                  <th className="py-2 pr-2">Kategori</th>
                  <th className="py-2 text-right">Jumlah</th>
                </tr>
              </thead>
              <tbody>
                {data.daerah_kategori
                  .sort((a, b) => b.jumlah - a.jumlah)
                  .map((r, i) => (
                    <tr key={i} className="border-b border-paip-50">
                      <td className="py-1.5 pr-2 text-ink-900">{r.daerah}</td>
                      <td className="py-1.5 pr-2 text-ink-700">{r.kategori}</td>
                      <td className="py-1.5 text-right font-semibold text-ink-900">{fmt.format(r.jumlah)}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
