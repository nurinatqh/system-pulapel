"""
Sistem Aduan PAIP - Backend API
Pengurusan Air Pahang Berhad (PAIP)

FastAPI service that reads the cleaned complaint dataset once at startup
and exposes aggregated + raw endpoints consumed by the React frontend.
"""

import json
import re
from datetime import date
from pathlib import Path
from typing import Optional

import numpy as np
import pandas as pd
from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
import io

DATA_PATH = Path(__file__).parent / "data" / "complaints.csv"
SEMPADAN_PATH = Path(__file__).parent / "data" / "pahang-districts.geojson"

app = FastAPI(title="Sistem Aduan PAIP API", version="0.4.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # tighten to your Vercel domain before going live
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Lokasi_Utama extraction — turns a full geocoded address into the named
# neighbourhood/scheme it belongs to (Kampung X, Taman Y, Felda Z, ...), so
# the map can aggregate by *place*, matching how government GIS systems
# (and Google Maps at low zoom) show a handful of named clusters instead of
# one pin per row. Rationale for the map switch: see README "pusingan 5".
# ---------------------------------------------------------------------------

# Segment-starting words that mark a *street* (Jalan/Lorong/...) rather than a
# named neighbourhood — skipped when scanning an address for its "place" part.
KATA_JALAN = {"jalan", "jln", "lorong", "lrg", "lebuh", "lebuhraya", "persiaran", "lingkaran"}

# Common Malaysian abbreviations normalised so "Kg Padang" and "Kampung Padang"
# collapse into the same group instead of being counted as two locations.
SINGKATAN_PERKATAAN = {
    "kg": "kampung", "kg.": "kampung", "jln": "jalan", "lrg": "lorong",
    "bt": "bukit", "sg": "sungai", "tmn": "taman", "bdr": "bandar",
}


def _kata_pertama(segmen: str) -> str:
    return segmen.strip().split(" ")[0].lower().strip(".")


def _normalize_frasa(frasa: str) -> str:
    perkataan = frasa.strip().split(" ")
    if perkataan:
        w0 = perkataan[0].lower().strip(".")
        if w0 in SINGKATAN_PERKATAAN:
            perkataan[0] = SINGKATAN_PERKATAAN[w0].capitalize()
    return " ".join(perkataan)


def extract_lokasi_utama(alamat, daerah=None):
    """Returns (lokasi_utama, lokasi_paparan) — an UPPERCASE grouping key and
    a Title Case display name — for one address string.

    Malaysian addresses here follow "no/lot, jalan, [neighbourhood,] poskod
    bandar, negeri, Malaysia". We split on commas, drop the state/country
    tail, locate the "poskod bandar" segment, then scan backwards from there
    for the first segment that isn't a bare house/lot number or a street
    name — that's almost always the actual neighbourhood/scheme. Falls back
    to the town (from the postcode segment) or the district when no named
    locality is present in the address at all (a fair number of rows here
    are geocoded only to district/town level)."""
    lalai = (daerah or "Tidak Diketahui")
    if not isinstance(alamat, str) or not alamat.strip():
        return lalai.upper(), lalai.title()

    parts = [p.strip() for p in alamat.split(",") if p.strip()]
    while parts and parts[-1].strip().lower() in ("malaysia", "pahang"):
        parts.pop()
    if not parts:
        return lalai.upper(), lalai.title()

    town = None
    poskod_idx = None
    for i, p in enumerate(parts):
        m = re.match(r"^\d{5}\s+(.+)$", p)
        if m:
            town = m.group(1).strip()
            poskod_idx = i
            break

    calon = parts[:poskod_idx] if poskod_idx is not None else parts[:-1]

    dipilih = None
    for seg in reversed(calon):
        if _kata_pertama(seg) in KATA_JALAN:
            continue
        # a bare house/lot number like "22" or "A-19 & A21" — not a place name
        if re.match(r"^[\d\-\s/&A-Za-z]{1,6}$", seg):
            continue
        dipilih = seg
        break

    if dipilih is None:
        dipilih = town or lalai

    dipilih = _normalize_frasa(dipilih)
    return dipilih.upper(), dipilih.title()

# ---------------------------------------------------------------------------
# Load data once
# ---------------------------------------------------------------------------
df = pd.read_csv(DATA_PATH, parse_dates=["tarikh"])

# Precompute the place-name grouping used by the map's marker layer (see
# extract_lokasi_utama above). One-time cost at startup (~3s for 171k rows)
# instead of per-request — this collapses 171k coordinates down to ~4,400
# named-location groups statewide, which is what actually gets sent to and
# rendered by the browser.
_lokasi_hasil = df.apply(lambda r: extract_lokasi_utama(r["alamat"], r["daerah"]), axis=1)
df["lokasi_utama"] = [r[0] for r in _lokasi_hasil]
df["lokasi_paparan"] = [r[1] for r in _lokasi_hasil]
del _lokasi_hasil

# 11 official Pahang district boundaries (JUPEM/CAMS sourced). Properties are
# normalised so DISTRICT spellings match this dataset's `daerah` column
# exactly (source file has "Bentung" — the map layer, zoom-to-district logic,
# and the Bentong/complaints.csv join all rely on this being "Bentong").
with open(SEMPADAN_PATH, encoding="utf-8") as f:
    sempadan_daerah = json.load(f)
MONTH_NAMES_MS = [
    "Januari", "Februari", "Mac", "April", "Mei", "Jun",
    "Julai", "Ogos", "September", "Oktober", "November", "Disember",
]

# Values that represent "unknown/blank" jenis_aduan in the source data —
# kept in the dataset (so totals stay correct) but hidden from filter dropdowns.
JENIS_ADUAN_TAK_SAH = {"\\N", "nan", ""}


def apply_filters(
    data: pd.DataFrame,
    daerah: Optional[str] = None,
    kategori: Optional[str] = None,
    start: Optional[str] = None,
    end: Optional[str] = None,
    jenis_aduan: Optional[str] = None,
) -> pd.DataFrame:
    out = data
    if daerah and daerah != "Semua":
        out = out[out["daerah"] == daerah]
    if kategori and kategori != "Semua":
        out = out[out["kategori"] == kategori]
    if jenis_aduan and jenis_aduan != "Semua":
        out = out[out["jenis_aduan"] == jenis_aduan]
    if start:
        out = out[out["tarikh"] >= pd.to_datetime(start)]
    if end:
        out = out[out["tarikh"] <= pd.to_datetime(end)]
    return out


def kira_ambang_risiko(bilangan: pd.Series) -> tuple[int, int]:
    """Compute dynamic (data-driven) risk thresholds instead of a hardcoded
    absolute number. Uses the 95th/75th percentile of complaint counts *per
    location* across the current group, so the classification stays
    meaningful whether the group has 50 locations or 42,000 — a fixed
    threshold like ">=30" either tags almost everything "Tinggi" once the
    dataset gets large, or almost nothing once it's filtered down small.
    Returns (ambang_tinggi, ambang_sederhana).
    """
    if len(bilangan) == 0:
        return 5, 2
    q95 = float(np.percentile(bilangan, 95))
    q75 = float(np.percentile(bilangan, 75))
    ambang_tinggi = max(round(q95), 5)
    ambang_sederhana = max(round(q75), 2)
    if ambang_sederhana >= ambang_tinggi:
        ambang_sederhana = max(2, ambang_tinggi - 1)
    return int(ambang_tinggi), int(ambang_sederhana)


def klasifikasi_risiko(n: int, ambang_tinggi: int, ambang_sederhana: int) -> str:
    if n >= ambang_tinggi:
        return "Tinggi"
    if n >= ambang_sederhana:
        return "Sederhana"
    return "Rendah"


def saiz_grid_mengikut_zoom(zoom: int) -> float:
    """Grid cell size (in degrees) used to cluster points server-side for the
    map marker layer. Sized so adjacent cluster bubbles land roughly ~110px
    apart on screen at every zoom level (verified against this dataset — see
    README) — wide enough that bubbles never overlap, matching the clean,
    legible spacing of a proper marker-cluster library instead of the
    overlapping-blob look a naive fixed-degree grid produces at low zoom."""
    jadual = {
        0: 5.0, 1: 5.0, 2: 4.0, 3: 3.0, 4: 2.2, 5: 1.7, 6: 1.3, 7: 0.68,
        8: 0.36, 9: 0.18, 10: 0.09, 11: 0.045, 12: 0.023, 13: 0.0115,
        14: 0.0058, 15: 0.0029, 16: 0.00145, 17: 0.00072, 18: 0.00036,
    }
    if zoom in jadual:
        return jadual[zoom]
    return 0.00018 if zoom > 18 else 5.0


@app.get("/api/health")
def health():
    return {"status": "ok", "rekod": int(len(df))}


@app.get("/api/dashboard")
def dashboard(daerah: Optional[str] = None, kategori: Optional[str] = None,
              jenis_aduan: Optional[str] = None,
              start: Optional[str] = None, end: Optional[str] = None):
    d = apply_filters(df, daerah, kategori, start, end, jenis_aduan)

    trend_bulanan = (
        d.groupby([d["tarikh"].dt.to_period("M")]).size().reset_index(name="jumlah")
    )
    trend_bulanan["label"] = trend_bulanan["tarikh"].astype(str)
    trend_bulanan = trend_bulanan[["label", "jumlah"]].to_dict("records")

    trend_tahunan = d.groupby("tahun").size().reset_index(name="jumlah").to_dict("records")

    kategori_dist = (
        d.groupby("kategori").size().reset_index(name="jumlah")
        .sort_values("jumlah", ascending=False).to_dict("records")
    )

    top_daerah = (
        d.groupby("daerah").size().reset_index(name="jumlah")
        .sort_values("jumlah", ascending=False).head(10).to_dict("records")
    )

    recent = (
        d.sort_values("tarikh", ascending=False)
        .head(5)[["tarikh", "jenis_aduan", "kategori", "daerah", "alamat"]]
        .assign(tarikh=lambda x: x["tarikh"].dt.strftime("%d/%m/%Y"))
        .to_dict("records")
    )

    return {
        "kpi": {
            "jumlah_aduan": int(len(d)),
            "jumlah_daerah": int(d["daerah"].nunique()),
            "jenis_aduan": int(d["jenis_aduan"].nunique()),
            "tempoh_data": {
                "mula": d["tarikh"].min().strftime("%b %Y") if len(d) else None,
                "akhir": d["tarikh"].max().strftime("%b %Y") if len(d) else None,
            },
        },
        "trend_bulanan": trend_bulanan,
        "trend_tahunan": trend_tahunan,
        "kategori_dist": kategori_dist,
        "top_daerah": top_daerah,
        "aduan_terkini": recent,
    }


@app.get("/api/daerah-senarai")
def daerah_senarai():
    return sorted(df["daerah"].unique().tolist())


@app.get("/api/sempadan-daerah")
def sempadan_daerah_endpoint():
    """Pahang's 11 district boundary polygons, used by the frontend map to
    fit/zoom to a selected district and to draw the boundary outline layer."""
    return sempadan_daerah


@app.get("/api/kategori-senarai")
def kategori_senarai():
    return sorted(df["kategori"].unique().tolist())


@app.get("/api/jenis-aduan-senarai")
def jenis_aduan_senarai():
    nilai = [
        v for v in df["jenis_aduan"].dropna().unique().tolist()
        if str(v).strip() not in JENIS_ADUAN_TAK_SAH
    ]
    return sorted(nilai)


@app.get("/api/prestasi-daerah")
def prestasi_daerah(kategori: Optional[str] = None, jenis_aduan: Optional[str] = None,
                     start: Optional[str] = None, end: Optional[str] = None):
    d = apply_filters(df, None, kategori, start, end, jenis_aduan)
    total = d.groupby("daerah").size().reset_index(name="jumlah_aduan")
    top_kategori = (
        d.groupby(["daerah", "kategori"]).size().reset_index(name="n")
        .sort_values("n", ascending=False)
        .drop_duplicates("daerah")[["daerah", "kategori"]]
        .rename(columns={"kategori": "kategori_utama"})
    )
    out = total.merge(top_kategori, on="daerah", how="left")
    out = out.sort_values("jumlah_aduan", ascending=False)
    out["kedudukan"] = range(1, len(out) + 1)
    return out.to_dict("records")


@app.get("/api/analisis-aduan")
def analisis_aduan(daerah: Optional[str] = None, jenis_aduan: Optional[str] = None,
                    start: Optional[str] = None, end: Optional[str] = None):
    d = apply_filters(df, daerah, None, start, end, jenis_aduan)

    trend_bulanan = (
        d.groupby([d["tarikh"].dt.to_period("M"), "kategori"]).size()
        .reset_index(name="jumlah")
    )
    trend_bulanan["label"] = trend_bulanan["tarikh"].astype(str)
    trend_bulanan = trend_bulanan[["label", "kategori", "jumlah"]].to_dict("records")

    # Full breakdown — every jenis_aduan value, not just a "top N" sample.
    jenis_aduan_semua = (
        d.groupby("jenis_aduan").size().reset_index(name="jumlah")
        .sort_values("jumlah", ascending=False).to_dict("records")
    )

    daerah_kategori = (
        d.groupby(["daerah", "kategori"]).size().reset_index(name="jumlah").to_dict("records")
    )

    return {
        "jumlah_rekod": int(len(d)),
        "trend_bulanan_kategori": trend_bulanan,
        "jenis_aduan": jenis_aduan_semua,
        "daerah_kategori": daerah_kategori,
    }


@app.get("/api/blackspot")
def blackspot(daerah: Optional[str] = None, kategori: Optional[str] = None,
              jenis_aduan: Optional[str] = None,
              start: Optional[str] = None, end: Optional[str] = None,
              halaman: int = Query(1, ge=1), saiz: int = Query(50, ge=1, le=500)):
    d = apply_filters(df, daerah, kategori, start, end, jenis_aduan)
    g = (
        d.groupby(["alamat", "daerah"]).agg(
            jumlah=("alamat", "size"),
            lat=("lat", "mean"),
            lng=("lng", "mean"),
            kategori_utama=("kategori", lambda s: s.value_counts().idxmax()),
        ).reset_index()
    )
    g = g.sort_values("jumlah", ascending=False).reset_index(drop=True)

    ambang_tinggi, ambang_sederhana = kira_ambang_risiko(g["jumlah"])
    g["risiko"] = g["jumlah"].apply(lambda n: klasifikasi_risiko(n, ambang_tinggi, ambang_sederhana))
    g["kedudukan"] = range(1, len(g) + 1)

    ringkasan = g["risiko"].value_counts().to_dict()
    jumlah_rekod = int(len(g))

    start_idx = (halaman - 1) * saiz
    page = g.iloc[start_idx:start_idx + saiz]

    return {
        "jumlah_rekod": jumlah_rekod,
        "halaman": halaman,
        "saiz": saiz,
        "ambang_tinggi": ambang_tinggi,
        "ambang_sederhana": ambang_sederhana,
        "ringkasan": {
            "Tinggi": int(ringkasan.get("Tinggi", 0)),
            "Sederhana": int(ringkasan.get("Sederhana", 0)),
            "Rendah": int(ringkasan.get("Rendah", 0)),
        },
        "data": page.to_dict("records"),
    }


@app.get("/api/lokasi-detail")
def lokasi_detail(alamat: str, daerah: Optional[str] = None):
    """Aggregated detail for a single location — used by the map / blackspot
    table "click for details" panel."""
    d = df[df["alamat"] == alamat]
    if daerah:
        d = d[d["daerah"] == daerah]
    if len(d) == 0:
        return {"jumpa": False}

    # Risk classification relative to the *entire* dataset's location
    # distribution, so a single location's risk label is stable no matter
    # what filters are active elsewhere in the UI.
    semua_g = df.groupby(["alamat", "daerah"]).size()
    ambang_tinggi, ambang_sederhana = kira_ambang_risiko(semua_g)
    jumlah = int(len(d))
    risiko = klasifikasi_risiko(jumlah, ambang_tinggi, ambang_sederhana)

    kategori_pecahan = (
        d.groupby("kategori").size().reset_index(name="jumlah")
        .sort_values("jumlah", ascending=False).to_dict("records")
    )
    jenis_aduan_pecahan = (
        d.groupby("jenis_aduan").size().reset_index(name="jumlah")
        .sort_values("jumlah", ascending=False).to_dict("records")
    )
    aduan_terkini = (
        d.sort_values("tarikh", ascending=False)
        .head(8)[["tarikh", "jenis_aduan", "kategori"]]
        .assign(tarikh=lambda x: x["tarikh"].dt.strftime("%d/%m/%Y"))
        .to_dict("records")
    )

    return {
        "jumpa": True,
        "alamat": alamat,
        "daerah": d["daerah"].iloc[0],
        "lat": float(d["lat"].mean()),
        "lng": float(d["lng"].mean()),
        "jumlah_aduan": jumlah,
        "risiko": risiko,
        "ambang_tinggi": ambang_tinggi,
        "ambang_sederhana": ambang_sederhana,
        "tarikh_pertama": d["tarikh"].min().strftime("%d/%m/%Y"),
        "tarikh_terakhir": d["tarikh"].max().strftime("%d/%m/%Y"),
        "kategori_pecahan": kategori_pecahan,
        "jenis_aduan_pecahan": jenis_aduan_pecahan,
        "aduan_terkini": aduan_terkini,
    }


@app.get("/api/peta")
def peta(daerah: Optional[str] = None, kategori: Optional[str] = None,
         jenis_aduan: Optional[str] = None,
         start: Optional[str] = None, end: Optional[str] = None,
         had: Optional[int] = None):
    """Returns point data for the detailed marker layer. Returns the FULL
    matching dataset by default (no sampling) — the frontend renders these
    through a clustered marker layer (chunked loading) so it stays smooth
    even at 100k+ points. Pass `had` to cap/sample if ever needed."""
    d = apply_filters(df, daerah, kategori, start, end, jenis_aduan)
    jumlah_penuh = int(len(d))
    out_df = d if had is None or jumlah_penuh <= had else d.sample(had, random_state=42)
    cols = ["tarikh", "jenis_aduan", "kategori", "daerah", "alamat", "lat", "lng"]
    out_df = out_df[cols].copy()
    out_df["tarikh"] = out_df["tarikh"].dt.strftime("%d/%m/%Y")
    return {
        "jumlah_penuh": jumlah_penuh,
        "jumlah_dipaparkan": int(len(out_df)),
        "data": out_df.to_dict("records"),
    }


@app.get("/api/peta-heatmap")
def peta_heatmap(daerah: Optional[str] = None, kategori: Optional[str] = None,
                  jenis_aduan: Optional[str] = None,
                  start: Optional[str] = None, end: Optional[str] = None,
                  had: Optional[int] = None):
    """Coordinate-only feed for the heatmap layer. Capped at 25,000 points by
    default (override with ?had=) — leaflet.heat blurs points into a density
    surface, so a representative sample renders a visually identical heatmap
    to the full 170k+ rows while cutting payload size and browser work by
    ~85%. Pass a larger `had` (or omit the cap server-side) only if a report
    genuinely needs every point."""
    d = apply_filters(df, daerah, kategori, start, end, jenis_aduan)
    jumlah_penuh = int(len(d))
    had_efektif = had if had is not None else 25000
    out_df = d if jumlah_penuh <= had_efektif else d.sample(had_efektif, random_state=42)
    return {
        "jumlah_penuh": jumlah_penuh,
        "jumlah_dipaparkan": int(len(out_df)),
        "data": out_df[["lat", "lng"]].values.tolist(),
    }


@app.get("/api/peta-kluster")
def peta_kluster(daerah: Optional[str] = None, kategori: Optional[str] = None,
                  jenis_aduan: Optional[str] = None,
                  start: Optional[str] = None, end: Optional[str] = None,
                  zoom: int = Query(8, ge=0, le=20),
                  utara: Optional[float] = None, selatan: Optional[float] = None,
                  timur: Optional[float] = None, barat: Optional[float] = None):
    """Viewport + zoom aware clustering for the marker layer.

    Instead of shipping all matching rows (up to 171k) to the browser and
    letting a client-side cluster library chew through them — which is what
    made the old /api/peta marker mode lag — this groups points into a grid
    sized to the current zoom level, and only within the current map
    viewport (utara/selatan/timur/barat = bounds). Panning/zooming re-queries
    a fresh, small set of clusters instead of holding the whole dataset in
    the browser at once. A grid cell containing exactly one complaint is
    returned as a real point (jumlah=1) with its full details; a cell with
    more than one is a cluster bubble sized by count."""
    d = apply_filters(df, daerah, kategori, start, end, jenis_aduan)
    jumlah_penuh = int(len(d))

    if None not in (utara, selatan, timur, barat):
        d = d[
            (d["lat"] <= utara) & (d["lat"] >= selatan)
            & (d["lng"] <= timur) & (d["lng"] >= barat)
        ]

    jumlah_dalam_paparan = int(len(d))
    if jumlah_dalam_paparan == 0:
        return {
            "jumlah_penuh": jumlah_penuh,
            "jumlah_dalam_paparan": 0,
            "jumlah_kluster": 0,
            "data": [],
        }

    sel = saiz_grid_mengikut_zoom(zoom)
    dd = d.copy()
    dd["sel_lat"] = (dd["lat"] / sel).round() * sel
    dd["sel_lng"] = (dd["lng"] / sel).round() * sel

    g = (
        dd.groupby(["sel_lat", "sel_lng"])
        .agg(
            jumlah=("lat", "size"),
            lat=("lat", "mean"),
            lng=("lng", "mean"),
            kategori=("kategori", lambda s: s.value_counts().idxmax()),
            alamat=("alamat", "first"),
            daerah=("daerah", lambda s: s.value_counts().idxmax()),
            bil_daerah=("daerah", "nunique"),
            jenis_aduan=("jenis_aduan", "first"),
            tarikh=("tarikh", "max"),
        )
        .reset_index()
    )
    g["tarikh"] = g["tarikh"].dt.strftime("%d/%m/%Y")
    g = g[[
        "lat", "lng", "sel_lat", "sel_lng", "jumlah", "kategori", "alamat",
        "daerah", "bil_daerah", "jenis_aduan", "tarikh",
    ]]

    return {
        "jumlah_penuh": jumlah_penuh,
        "jumlah_dalam_paparan": jumlah_dalam_paparan,
        "jumlah_kluster": int(len(g)),
        "saiz_grid": sel,
        "data": g.to_dict("records"),
    }


@app.get("/api/peta-kluster-butiran")
def peta_kluster_butiran(daerah: Optional[str] = None, kategori: Optional[str] = None,
                          jenis_aduan: Optional[str] = None,
                          start: Optional[str] = None, end: Optional[str] = None,
                          zoom: int = Query(..., ge=0, le=20),
                          sel_lat: float = Query(...), sel_lng: float = Query(...)):
    """Full breakdown for a single cluster bubble — fetched lazily when the
    user clicks a cluster on the map (see 'Lihat butiran kawasan' on the
    marker layer). Re-derives the exact same grid cell that /api/peta-kluster
    grouped (using sel_lat/sel_lng, the cell's grid key — NOT the mean
    lat/lng shown for the bubble, so membership matches exactly), then breaks
    that cell down by daerah, lokasi (alamat), and kategori so a bubble that
    lumps several addresses/districts together can answer "kawasan mana,
    daerah mana" instead of just a single dominant category."""
    d = apply_filters(df, daerah, kategori, start, end, jenis_aduan)
    sel = saiz_grid_mengikut_zoom(zoom)
    setengah = sel / 2
    d = d[
        (d["lat"] >= sel_lat - setengah) & (d["lat"] < sel_lat + setengah)
        & (d["lng"] >= sel_lng - setengah) & (d["lng"] < sel_lng + setengah)
    ]
    jumlah = int(len(d))
    if jumlah == 0:
        return {"jumlah": 0, "bil_daerah": 0, "bil_lokasi": 0, "daerah": [], "lokasi": [], "kategori": [], "tarikh_terkini": None}

    daerah_pecahan = (
        d.groupby("daerah").size().reset_index(name="jumlah")
        .sort_values("jumlah", ascending=False).to_dict("records")
    )
    lokasi_pecahan = (
        d.groupby(["alamat", "daerah"]).size().reset_index(name="jumlah")
        .sort_values("jumlah", ascending=False).head(8).to_dict("records")
    )
    kategori_pecahan = (
        d.groupby("kategori").size().reset_index(name="jumlah")
        .sort_values("jumlah", ascending=False).to_dict("records")
    )

    return {
        "jumlah": jumlah,
        "bil_daerah": int(d["daerah"].nunique()),
        "bil_lokasi": int(d["alamat"].nunique()),
        "daerah": daerah_pecahan,
        "lokasi": lokasi_pecahan,
        "kategori": kategori_pecahan,
        "tarikh_terkini": d["tarikh"].max().strftime("%d/%m/%Y"),
    }


@app.get("/api/peta-lokasi")
def peta_lokasi(daerah: Optional[str] = None, kategori: Optional[str] = None,
                 jenis_aduan: Optional[str] = None,
                 start: Optional[str] = None, end: Optional[str] = None,
                 had: int = Query(500, ge=1, le=4500)):
    """Named-location marker layer — the replacement for the old grid-based
    /api/peta-kluster. Instead of a pixel/zoom-sized grid (which still ends
    up showing one pin per row once zoomed in enough), this groups every
    complaint by (daerah, lokasi_utama) — the actual neighbourhood/scheme
    name pulled out of the address (see extract_lokasi_utama) — so
    "Kampung Padang" is always ONE marker no matter how many house numbers
    or how far zoomed in, exactly like Google Maps / most government GIS
    dashboards represent named places rather than raw coordinates.

    This collapses the full 171k-row dataset to ~4,400 groups statewide, so
    unlike the old viewport+zoom-driven fetching, this can just return
    everything matching the filter in one shot — capped at `had` (sorted by
    complaint count) purely so an unfiltered "Semua Daerah" view doesn't ask
    the browser to render several thousand markers when the user hasn't
    narrowed things down yet."""
    d = apply_filters(df, daerah, kategori, start, end, jenis_aduan)
    jumlah_aduan_penuh = int(len(d))

    if jumlah_aduan_penuh == 0:
        return {
            "jumlah_aduan_penuh": 0, "jumlah_lokasi_penuh": 0,
            "jumlah_lokasi_dipaparkan": 0, "data": [],
        }

    g = (
        d.groupby(["daerah", "lokasi_utama"])
        .agg(
            jumlah=("lokasi_utama", "size"),
            lokasi_paparan=("lokasi_paparan", "first"),
            lat=("lat", "mean"),
            lng=("lng", "mean"),
            kategori_utama=("kategori", lambda s: s.value_counts().idxmax()),
            bil_alamat=("alamat", "nunique"),
            tarikh_terkini=("tarikh", "max"),
        )
        .reset_index()
        .sort_values("jumlah", ascending=False)
    )
    jumlah_lokasi_penuh = int(len(g))
    g = g.head(had).copy()
    g["tarikh_terkini"] = g["tarikh_terkini"].dt.strftime("%d/%m/%Y")

    return {
        "jumlah_aduan_penuh": jumlah_aduan_penuh,
        "jumlah_lokasi_penuh": jumlah_lokasi_penuh,
        "jumlah_lokasi_dipaparkan": int(len(g)),
        "data": g.to_dict("records"),
    }


@app.get("/api/peta-lokasi-butiran")
def peta_lokasi_butiran(daerah: str, lokasi_utama: str,
                         kategori: Optional[str] = None, jenis_aduan: Optional[str] = None,
                         start: Optional[str] = None, end: Optional[str] = None):
    """Category/type breakdown for a single named-location marker — fetched
    lazily when the user clicks the marker (mirrors the old cluster-bubble
    'lihat pecahan' flow, just keyed by place name instead of a grid cell)."""
    d = apply_filters(df, daerah, kategori, start, end, jenis_aduan)
    d = d[d["lokasi_utama"] == lokasi_utama]
    jumlah = int(len(d))
    if jumlah == 0:
        return {"jumlah": 0, "lokasi_paparan": lokasi_utama.title(), "bil_alamat": 0, "kategori": [], "tarikh_terkini": None}

    kategori_pecahan = (
        d.groupby("kategori").size().reset_index(name="jumlah")
        .sort_values("jumlah", ascending=False).to_dict("records")
    )

    return {
        "jumlah": jumlah,
        "lokasi_paparan": d["lokasi_paparan"].iloc[0],
        "bil_alamat": int(d["alamat"].nunique()),
        "kategori": kategori_pecahan,
        "tarikh_terkini": d["tarikh"].max().strftime("%d/%m/%Y"),
    }


@app.get("/api/lokasi-utama-detail")
def lokasi_utama_detail(daerah: str, lokasi_utama: str):
    """Full aggregated detail for a named location (all addresses grouped
    under it) — same response shape as /api/lokasi-detail (which is keyed to
    one exact address) so LocationDetailPanel can render either. This is
    what opens behind 'Klik untuk lihat semua aduan' on a map marker."""
    d = df[(df["daerah"] == daerah) & (df["lokasi_utama"] == lokasi_utama)]
    if len(d) == 0:
        return {"jumpa": False}

    semua_g = df.groupby(["daerah", "lokasi_utama"]).size()
    ambang_tinggi, ambang_sederhana = kira_ambang_risiko(semua_g)
    jumlah = int(len(d))
    risiko = klasifikasi_risiko(jumlah, ambang_tinggi, ambang_sederhana)

    kategori_pecahan = (
        d.groupby("kategori").size().reset_index(name="jumlah")
        .sort_values("jumlah", ascending=False).to_dict("records")
    )
    jenis_aduan_pecahan = (
        d.groupby("jenis_aduan").size().reset_index(name="jumlah")
        .sort_values("jumlah", ascending=False).to_dict("records")
    )
    aduan_terkini = (
        d.sort_values("tarikh", ascending=False)
        .head(8)[["tarikh", "jenis_aduan", "kategori"]]
        .assign(tarikh=lambda x: x["tarikh"].dt.strftime("%d/%m/%Y"))
        .to_dict("records")
    )

    return {
        "jumpa": True,
        "alamat": f"{d['lokasi_paparan'].iloc[0]} ({int(d['alamat'].nunique())} alamat unik)",
        "daerah": daerah,
        "lat": float(d["lat"].mean()),
        "lng": float(d["lng"].mean()),
        "jumlah_aduan": jumlah,
        "risiko": risiko,
        "ambang_tinggi": ambang_tinggi,
        "ambang_sederhana": ambang_sederhana,
        "tarikh_pertama": d["tarikh"].min().strftime("%d/%m/%Y"),
        "tarikh_terakhir": d["tarikh"].max().strftime("%d/%m/%Y"),
        "kategori_pecahan": kategori_pecahan,
        "jenis_aduan_pecahan": jenis_aduan_pecahan,
        "aduan_terkini": aduan_terkini,
    }


@app.get("/api/rekod")
def rekod(
    daerah: Optional[str] = None,
    kategori: Optional[str] = None,
    jenis_aduan: Optional[str] = None,
    carian: Optional[str] = None,
    start: Optional[str] = None,
    end: Optional[str] = None,
    halaman: int = Query(1, ge=1),
    saiz: int = Query(25, ge=1, le=200),
):
    d = apply_filters(df, daerah, kategori, start, end, jenis_aduan)
    if carian:
        mask = (
            d["alamat"].str.contains(carian, case=False, na=False)
            | d["jenis_aduan"].str.contains(carian, case=False, na=False)
            | d["daerah"].str.contains(carian, case=False, na=False)
        )
        d = d[mask]
    jumlah = len(d)
    d = d.sort_values("tarikh", ascending=False)
    start_idx = (halaman - 1) * saiz
    page = d.iloc[start_idx:start_idx + saiz].copy()
    page["tarikh"] = page["tarikh"].dt.strftime("%d/%m/%Y")
    return {
        "jumlah_rekod": int(jumlah),
        "halaman": halaman,
        "saiz": saiz,
        "data": page.to_dict("records"),
    }


@app.get("/api/eksport")
def eksport(daerah: Optional[str] = None, kategori: Optional[str] = None,
            jenis_aduan: Optional[str] = None,
            start: Optional[str] = None, end: Optional[str] = None):
    d = apply_filters(df, daerah, kategori, start, end, jenis_aduan).copy()
    d["tarikh"] = d["tarikh"].dt.strftime("%d/%m/%Y")
    buf = io.StringIO()
    d.to_csv(buf, index=False)
    buf.seek(0)
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=laporan_aduan_pulapel.csv"},
    )
