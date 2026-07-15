import { Menu, Bell } from "lucide-react";

export default function Topbar({ title, subtitle, onMenu }) {
  return (
    <header className="sticky top-0 z-30 h-20 bg-white/90 backdrop-blur border-b border-paip-100 flex items-center justify-between px-4 lg:px-8">
      <div className="flex items-center gap-3">
        <button
          className="lg:hidden p-2 rounded-lg hover:bg-paip-50 text-paip-900"
          onClick={onMenu}
        >
          <Menu size={20} />
        </button>
        <div>
          <h1 className="text-lg lg:text-xl font-bold text-paip-900">{title}</h1>
          {subtitle && <p className="text-[13px] text-ink-500">{subtitle}</p>}
        </div>
      </div>

      <button className="relative p-2 rounded-lg hover:bg-paip-50 text-ink-500">
        <Bell size={19} />
        <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-status-high" />
      </button>
    </header>
  );
}
