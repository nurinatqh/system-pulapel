import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  MapPinned,
  BarChart3,
  Flame,
  Building2,
  Table2,
  FileDown,
  ShieldCheck,
} from "lucide-react";

const items = [
  { to: "/", label: "Papan Pemuka", icon: LayoutDashboard, end: true },
  { to: "/peta-gis", label: "Peta GIS Blackspot", icon: MapPinned },
  { to: "/analisis-aduan", label: "Analisis Aduan", icon: BarChart3 },
  { to: "/titik-hitam", label: "Analisis Blackspot", icon: Flame },
  { to: "/prestasi-daerah", label: "Prestasi Daerah", icon: Building2 },
  { to: "/rekod-aduan", label: "Rekod Aduan", icon: Table2 },
  { to: "/laporan", label: "Laporan & Muat Turun", icon: FileDown },
  { to: "/pentadbiran", label: "Pentadbiran", icon: ShieldCheck },
];

export default function Sidebar({ open }) {
  return (
    <aside
      className={`fixed lg:sticky top-0 z-40 h-screen bg-white border-r border-paip-100 transition-all duration-200
      ${open ? "left-0" : "-left-64 lg:left-0"} w-64 flex flex-col`}
    >
      <div className="h-20 flex items-center justify-center px-5 border-b border-paip-100">
        <img src="/logo-paip.png" alt="PAIP" className="h-12 w-auto object-contain" />
      </div>

      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
        {items.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13.5px] font-medium transition-colors ${
                isActive
                  ? "bg-paip-800 text-white shadow-card"
                  : "text-ink-700 hover:bg-paip-50 hover:text-paip-900"
              }`
            }
          >
            <Icon size={18} strokeWidth={2} />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-paip-100 text-[11px] text-ink-500 leading-relaxed">
        Pengurusan Air Pahang Berhad
        <br />© {new Date().getFullYear()} PAIP. Hak cipta terpelihara.
      </div>
    </aside>
  );
}
