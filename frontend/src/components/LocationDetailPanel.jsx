import { useEffect, useState } from "react";
import { X, MapPin, Flame, CalendarRange, ListTree } from "lucide-react";
import { api, fmt } from "../lib/api.js";

const RISIKO_STYLE = {
  Tinggi: "bg-red-50 text-status-high border border-red-100",
  Sederhana: "bg-amber-50 text-status-mid border border-amber-100",
  Rendah: "bg-green-50 text-status-low border border-green-100",
};

/**
 * Slide-in "location details" panel — aggregates every complaint recorded at
 * a single address so a click on the map / blackspot table surfaces the
 * full picture (total, category split, jenis_aduan split, latest entries)
 * instead of just one pin's info.
 */
export default function LocationDetailPanel({ alamat, lokasiUtama, daerah, onClose }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!alamat && !lokasiUtama) return;
    setLoading(true);
    setData(null);
    const permintaan = lokasiUtama
      ? api.get("/api/lokasi-utama-detail", { params: { daerah, lokasi_utama: lokasiUtama } })
      : api.get("/api/lokasi-detail", { params: { alamat, daerah } });
    permintaan.then((r) => setData(r.data)).finally(() => setLoading(false));
  }, [alamat, lokasiUtama, daerah]);

  if (!alamat && !lokasiUtama) return null;

  return (
    <div className="fixed inset-0 z-[1000] flex justify-end">
      <div className="flex-1 bg-black/30" onClick={onClose} />
      <div className="w-full sm:w-[420px] h-full bg-white shadow-2xl overflow-y-auto border-l border-paip-100">
        <div className="sticky top-0 bg-white border-b border-paip-100 p-4 flex items-start justify-between gap-3 z-10">
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-wide text-paip-700 font-semibold">Butiran Lokasi</p>
            <h3 className="text-[15px] font-bold text-ink-900 leading-snug mt-0.5">{daerah || data?.daerah}</h3>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-paip-50 text-ink-500 shrink-0">
            <X size={18} />
          </button>
        </div>

        {loading && <div className="p-6 text-center text-ink-500 text-[13px]">Memuatkan butiran...</div>}

        {!loading && data && !data.jumpa && (
          <div className="p-6 text-center text-ink-500 text-[13px]">Tiada rekod dijumpai untuk lokasi ini.</div>
        )}

        {!loading && data?.jumpa && (
          <div className="p-4 space-y-5">
            <div className="flex items-start gap-2 text-[12.5px] text-ink-700">
              <MapPin size={15} className="mt-0.5 shrink-0 text-paip-700" />
              <span>{data.alamat}</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="card p-3">
                <p className="text-[11px] text-ink-500">Jumlah Aduan</p>
                <p className="text-xl font-display font-bold text-ink-900 mt-0.5">{fmt.format(data.jumlah_aduan)}</p>
              </div>
              <div className="card p-3 flex flex-col justify-between">
                <p className="text-[11px] text-ink-500">Tahap Risiko</p>
                <span className={`inline-flex w-fit mt-1 px-2.5 py-1 rounded-full text-[11.5px] font-semibold ${RISIKO_STYLE[data.risiko]}`}>
                  <Flame size={12} className="mr-1 mt-0.5" /> {data.risiko}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 text-[12px] text-ink-500">
              <CalendarRange size={14} />
              {data.tarikh_pertama} &ndash; {data.tarikh_terakhir}
            </div>

            <p className="text-[11px] text-ink-400">
              Klasifikasi risiko dikira secara dinamik (persentil taburan aduan seluruh sistem): Tinggi &ge; {fmt.format(data.ambang_tinggi)} aduan,
              Sederhana &ge; {fmt.format(data.ambang_sederhana)} aduan.
            </p>

            <div>
              <p className="text-[12.5px] font-bold text-ink-900 mb-2 flex items-center gap-1.5">
                <ListTree size={14} /> Pecahan Mengikut Kategori
              </p>
              <div className="space-y-1.5">
                {data.kategori_pecahan.map((k) => {
                  const pct = Math.round((k.jumlah / data.jumlah_aduan) * 100);
                  return (
                    <div key={k.kategori}>
                      <div className="flex items-center justify-between text-[12px] text-ink-700 mb-0.5">
                        <span>{k.kategori}</span>
                        <span className="font-semibold text-ink-900">{fmt.format(k.jumlah)}</span>
                      </div>
                      <div className="h-1.5 bg-paip-50 rounded-full overflow-hidden">
                        <div className="h-full bg-paip-700 rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-[12.5px] font-bold text-ink-900 mb-2">Pecahan Mengikut Jenis Aduan</p>
              <div className="space-y-1 max-h-[160px] overflow-y-auto pr-1">
                {data.jenis_aduan_pecahan.map((j) => (
                  <div key={j.jenis_aduan} className="flex items-center justify-between text-[12px] py-1 border-b border-paip-50 last:border-0">
                    <span className="text-ink-700">{j.jenis_aduan}</span>
                    <span className="font-semibold text-ink-900">{fmt.format(j.jumlah)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <p className="text-[12.5px] font-bold text-ink-900 mb-2">Aduan Terkini</p>
              <div className="space-y-2">
                {data.aduan_terkini.map((a, i) => (
                  <div key={i} className="text-[12px] flex items-center justify-between border-b border-paip-50 pb-1.5 last:border-0">
                    <span className="text-ink-900 font-medium">{a.jenis_aduan}</span>
                    <span className="text-ink-500">{a.tarikh}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
