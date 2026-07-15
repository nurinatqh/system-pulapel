import { useState } from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import Sidebar from "./components/Sidebar.jsx";
import Topbar from "./components/Topbar.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import GisMap from "./pages/GisMap.jsx";
import ComplaintAnalysis from "./pages/ComplaintAnalysis.jsx";
import BlackspotAnalysis from "./pages/BlackspotAnalysis.jsx";
import DistrictPerformance from "./pages/DistrictPerformance.jsx";
import ComplaintRecords from "./pages/ComplaintRecords.jsx";
import Reports from "./pages/Reports.jsx";
import Administration from "./pages/Administration.jsx";

const TITLES = {
  "/": ["Papan Pemuka Utama", "Gambaran keseluruhan prestasi aduan bekalan air seluruh Pahang"],
  "/peta-gis": ["Peta GIS Blackspot", "Taburan aduan mengikut lokasi dan tahap risiko"],
  "/analisis-aduan": ["Analisis Aduan", "Trend, kategori dan corak aduan dari semasa ke semasa"],
  "/titik-hitam": ["Analisis Blackspot", "Kawasan aduan berulang dan tahap keutamaan tindakan"],
  "/prestasi-daerah": ["Prestasi Daerah", "Perbandingan prestasi aduan antara daerah"],
  "/rekod-aduan": ["Rekod Aduan", "Carian dan senarai penuh rekod aduan pelanggan"],
  "/laporan": ["Laporan & Muat Turun", "Jana dan muat turun laporan mengikut keperluan"],
  "/pentadbiran": ["Pentadbiran Sistem", "Tetapan pengguna dan penyelenggaraan data"],
};

export default function App() {
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen flex bg-paip-50">
      <Sidebar open={open} />
      {open && (
        <div
          className="fixed inset-0 bg-black/30 z-30 lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}
      <div className="flex-1 min-w-0 flex flex-col">
        <RoutedTopbar onMenu={() => setOpen((v) => !v)} />
        <main className="flex-1 p-4 lg:p-8 space-y-6">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/peta-gis" element={<GisMap />} />
            <Route path="/analisis-aduan" element={<ComplaintAnalysis />} />
            <Route path="/titik-hitam" element={<BlackspotAnalysis />} />
            <Route path="/prestasi-daerah" element={<DistrictPerformance />} />
            <Route path="/rekod-aduan" element={<ComplaintRecords />} />
            <Route path="/laporan" element={<Reports />} />
            <Route path="/pentadbiran" element={<Administration />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

function RoutedTopbar({ onMenu }) {
  const { pathname } = useLocation();
  const [title, subtitle] = TITLES[pathname] || TITLES["/"];
  return <Topbar title={title} subtitle={subtitle} onMenu={onMenu} />;
}
