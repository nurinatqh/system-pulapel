import { SlidersHorizontal } from "lucide-react";

export default function FilterBar({
  daerahList = [],
  kategoriList = [],
  jenisAduanList = [],
  value,
  onChange,
  showSearch = false,
}) {
  const set = (key) => (e) => onChange({ ...value, [key]: e.target.value });

  return (
    <div className="card p-4 flex flex-wrap items-center gap-3">
      <div className="flex items-center gap-2 text-paip-800 font-semibold text-[13px] pr-2">
        <SlidersHorizontal size={16} />
        Penapis
      </div>

      <select
        className="text-[13px] border border-paip-100 rounded-lg px-3 py-2 bg-paip-50 text-ink-700 focus:outline-none focus:ring-2 focus:ring-paip-600"
        value={value.daerah || "Semua"}
        onChange={set("daerah")}
      >
        <option value="Semua">Semua Daerah</option>
        {daerahList.map((d) => (
          <option key={d} value={d}>{d}</option>
        ))}
      </select>

      <select
        className="text-[13px] border border-paip-100 rounded-lg px-3 py-2 bg-paip-50 text-ink-700 focus:outline-none focus:ring-2 focus:ring-paip-600"
        value={value.kategori || "Semua"}
        onChange={set("kategori")}
      >
        <option value="Semua">Semua Kategori Aduan</option>
        {kategoriList.map((k) => (
          <option key={k} value={k}>{k}</option>
        ))}
      </select>

      {jenisAduanList.length > 0 && (
        <select
          className="text-[13px] border border-paip-100 rounded-lg px-3 py-2 bg-paip-50 text-ink-700 focus:outline-none focus:ring-2 focus:ring-paip-600"
          value={value.jenis_aduan || "Semua"}
          onChange={set("jenis_aduan")}
        >
          <option value="Semua">Semua Jenis Aduan</option>
          {jenisAduanList.map((j) => (
            <option key={j} value={j}>{j}</option>
          ))}
        </select>
      )}

      <input
        type="date"
        className="text-[13px] border border-paip-100 rounded-lg px-3 py-2 bg-paip-50 text-ink-700 focus:outline-none focus:ring-2 focus:ring-paip-600"
        value={value.start || ""}
        onChange={set("start")}
      />
      <span className="text-ink-300 text-[13px]">hingga</span>
      <input
        type="date"
        className="text-[13px] border border-paip-100 rounded-lg px-3 py-2 bg-paip-50 text-ink-700 focus:outline-none focus:ring-2 focus:ring-paip-600"
        value={value.end || ""}
        onChange={set("end")}
      />

      {showSearch && (
        <input
          type="text"
          placeholder="Cari alamat, jenis aduan, daerah..."
          className="flex-1 min-w-[200px] text-[13px] border border-paip-100 rounded-lg px-3 py-2 bg-paip-50 text-ink-700 focus:outline-none focus:ring-2 focus:ring-paip-600"
          value={value.carian || ""}
          onChange={set("carian")}
        />
      )}
    </div>
  );
}
