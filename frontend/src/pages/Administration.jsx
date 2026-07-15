import { ShieldCheck, Users, UploadCloud, RefreshCw } from "lucide-react";

const kad = [
  { icon: Users, title: "Pengurusan Pengguna", desc: "Kawal akses staf mengikut peranan (Pentadbir, Pengurus, Pegawai)." },
  { icon: UploadCloud, title: "Muat Naik Data", desc: "Muat naik fail aduan Excel/CSV terkini untuk dikemaskini ke sistem." },
  { icon: RefreshCw, title: "Kemaskini Data", desc: "Jadualkan proses pembersihan dan penyegaran data automatik." },
];

export default function Administration() {
  return (
    <div className="space-y-6">
      <div className="card p-5 flex items-start gap-3 bg-paip-50 border-paip-100">
        <ShieldCheck className="text-paip-800 mt-0.5" size={20} />
        <p className="text-[13px] text-ink-700 leading-relaxed">
          Modul pentadbiran ini masih dalam bentuk rangka kerja (prototaip). Log masuk, kawalan peranan dan muat naik
          data akan disambungkan kepada backend sebenar pada fasa pembangunan seterusnya.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {kad.map(({ icon: Icon, title, desc }) => (
          <div key={title} className="card p-5">
            <div className="h-11 w-11 rounded-xl bg-paip-100 text-paip-800 flex items-center justify-center mb-3">
              <Icon size={20} />
            </div>
            <p className="text-[14px] font-bold text-ink-900 mb-1">{title}</p>
            <p className="text-[12.5px] text-ink-500 leading-relaxed">{desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
