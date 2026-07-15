import { useEffect, useState } from "react";
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  BarChart, Bar, PieChart, Pie, Cell,
} from "recharts";
import { ClipboardList, MapPinned, Layers, CalendarRange } from "lucide-react";
import { api, fmt } from "../lib/api.js";
import KpiCard from "../components/KpiCard.jsx";

const KATEGORI_WARNA = {
  "Paip Bocor": "#0B5FA5",
  "Terputus Bekalan": "#C0473E",
  "Paip Pecah": "#C98A2B",
  "Tekanan Rendah": "#4FB6D6",
  "Lain-Lain": "#A8B6C3",
};

export default function Dashboard() {
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get("/api/dashboard").then((r) => setData(r.data));
  }, []);

  if (!data) return <SkeletonState />;

  const { kpi, trend_bulanan, trend_tahunan, kategori_dist, top_daerah, aduan_terkini } = data;

  return (
    <div className="space-y-6">
      {/* KPI ROW */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard icon={ClipboardList} label="Jumlah Aduan" value={fmt.format(kpi.jumlah_aduan)} hint="Keseluruhan rekod" />
        <KpiCard icon={Layers} label="Jenis Aduan" value={fmt.format(kpi.jenis_aduan)} hint="Kategori berbeza" tone="mid" />
        <KpiCard icon={MapPinned} label="Jumlah Daerah" value={fmt.format(kpi.jumlah_daerah)} hint="Liputan seluruh Pahang" tone="low" />
        <KpiCard icon={CalendarRange} label="Tempoh Data" value={`${kpi.tempoh_data.mula} – ${kpi.tempoh_data.akhir}`} hint="Julat rekod aduan" tone="paip" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* TREND CHART - hero */}
        <div className="xl:col-span-2 card p-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-[15px] font-bold text-ink-900">Trend Aduan Bulanan</h3>
              <p className="text-[12px] text-ink-500">Jumlah aduan direkodkan setiap bulan</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={trend_bulanan} margin={{ left: -12, right: 12 }}>
              <defs>
                <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0B5FA5" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#0B5FA5" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#E7F3FA" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#647285" }} minTickGap={30} />
              <YAxis tick={{ fontSize: 11, fill: "#647285" }} tickFormatter={(v) => fmt.format(v)} />
              <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #E7F3FA", fontSize: 12 }} formatter={(v) => fmt.format(v)} />
              <Area type="monotone" dataKey="jumlah" stroke="#0B5FA5" strokeWidth={2} fill="url(#trendFill)" name="Jumlah Aduan" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* CATEGORY DISTRIBUTION */}
        <div className="card p-5">
          <h3 className="text-[15px] font-bold text-ink-900 mb-1">Taburan Kategori Aduan</h3>
          <p className="text-[12px] text-ink-500 mb-3">4 kategori utama difokuskan pengurusan</p>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={kategori_dist} dataKey="jumlah" nameKey="kategori" innerRadius={55} outerRadius={80} paddingAngle={2}>
                {kategori_dist.map((entry) => (
                  <Cell key={entry.kategori} fill={KATEGORI_WARNA[entry.kategori] || "#A8B6C3"} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #E7F3FA", fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
          <div className="space-y-1.5 mt-2">
            {kategori_dist.map((k) => (
              <div key={k.kategori} className="flex items-center justify-between text-[12.5px]">
                <span className="flex items-center gap-2 text-ink-700">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: KATEGORI_WARNA[k.kategori] || "#A8B6C3" }} />
                  {k.kategori}
                </span>
                <span className="font-semibold text-ink-900">{fmt.format(k.jumlah)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* TOP DISTRICTS */}
        <div className="xl:col-span-2 card p-5">
          <h3 className="text-[15px] font-bold text-ink-900 mb-1">10 Daerah Teratas Mengikut Aduan</h3>
          <p className="text-[12px] text-ink-500 mb-3">Daerah yang memerlukan perhatian operasi segera</p>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={top_daerah} layout="vertical" margin={{ left: 20, right: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E7F3FA" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 11, fill: "#647285" }} tickFormatter={(v) => fmt.format(v)} />
              <YAxis type="category" dataKey="daerah" tick={{ fontSize: 12, fill: "#1B2733" }} width={110} />
              <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #E7F3FA", fontSize: 12 }} formatter={(v) => fmt.format(v)} />
              <Bar dataKey="jumlah" fill="#0B5FA5" radius={[0, 6, 6, 0]} name="Jumlah Aduan" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* RECENT COMPLAINTS */}
        <div className="card p-5">
          <h3 className="text-[15px] font-bold text-ink-900 mb-3">Aduan Terkini</h3>
          <div className="space-y-3">
            {aduan_terkini.map((a, i) => (
              <div key={i} className="pb-3 border-b border-paip-100 last:border-0 last:pb-0">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-semibold text-ink-900">{a.jenis_aduan}</span>
                  <span className="text-[11px] text-ink-500">{a.tarikh}</span>
                </div>
                <p className="text-[12px] text-ink-500 mt-0.5">{a.daerah} &middot; {a.alamat}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function SkeletonState() {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {[...Array(4)].map((_, i) => (
        <div key={i} className="card p-5 h-24 animate-pulse bg-paip-50" />
      ))}
    </div>
  );
}
