import React, { useState, useMemo, useRef } from "react";
import {
  Trash2, AlertTriangle, HardHat, MapPin, Camera, Clock, CheckCircle2,
  ArrowUpCircle, Building2, Users, TrendingUp, ChevronRight, AlertOctagon,
  Radio, ClipboardList, LayoutGrid, BarChart3, X, Send, Flame, Scale,
  Trees, Star, Navigation, Search, Loader2, PawPrint
} from "lucide-react";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell
} from "recharts";
import { GoogleMap, Marker, InfoWindow, useJsApiLoader } from "@react-google-maps/api";

// Must be a stable reference (defined once, outside any component) or the
// Google Maps loader will reinitialize and throw on every render.
const GOOGLE_MAP_LIBRARIES = ["places"];

/* ---------------------------------- palette ---------------------------------- */
const INK = "#1B2620";
const PAPER = "#EDEEE7";
const PAPER_RAISED = "#F6F6F1";
const GREEN = "#1F5D3A";
const GREEN_DARK = "#123D26";
const AMBER = "#C97F1E";
const RED = "#A93E2B";
const BLUE = "#2C5A73";
const LINE = "#CFCFC2";

const STATUS_COLORS = {
  FILED: { fg: "#5F5E5A", bg: "#E4E3DA" },
  ROUTED: { fg: BLUE, bg: "#DCE6EB" },
  IN_PROGRESS: { fg: AMBER, bg: "#F5E6CE" },
  RESOLVED: { fg: GREEN, bg: "#DCE9DF" },
  ESCALATED: { fg: RED, bg: "#F1DAD3" },
};
const STATUS_LABEL = {
  FILED: "Filed", ROUTED: "Routed", IN_PROGRESS: "In progress",
  RESOLVED: "Resolved", ESCALATED: "Escalated",
};

const TYPE_META = {
  overflow: { label: "Overflowing bin", icon: Trash2, color: AMBER },
  dumping: { label: "Illegal dumping", icon: AlertTriangle, color: RED },
  construction: { label: "Construction waste", icon: HardHat, color: BLUE },
  environment: { label: "Environmental disparity", icon: Scale, color: "#6B4C9A" },
  animal: { label: "Unusual animal activity", icon: PawPrint, color: "#8A5A2B" },
};

/* ---------------------------------- seed world ---------------------------------- */
const WARDS = [
  { id: "W-01", name: "Old Quarter", row: 0, col: 0, contractor: "Clean City Corp", officer: "R. Malhotra" },
  { id: "W-02", name: "Market District", row: 0, col: 1, contractor: "EcoSweep Pvt Ltd", officer: "S. Bhatia" },
  { id: "W-03", name: "Station Road", row: 0, col: 2, contractor: "Urban Sanitation Svc", officer: "N. Iyer" },
  { id: "W-04", name: "Riverside", row: 1, col: 0, contractor: "SwachhTech Solutions", officer: "P. Deshmukh" },
  { id: "W-05", name: "Green Park", row: 1, col: 1, contractor: "Clean City Corp", officer: "A. Kapoor" },
  { id: "W-06", name: "Industrial Belt", row: 1, col: 2, contractor: "Urban Sanitation Svc", officer: "V. Rao" },
  { id: "W-07", name: "Lake View", row: 2, col: 0, contractor: "EcoSweep Pvt Ltd", officer: "M. Chauhan" },
  { id: "W-08", name: "Ashok Nagar", row: 2, col: 1, contractor: "SwachhTech Solutions", officer: "T. Sen" },
  { id: "W-09", name: "Hill Colony", row: 2, col: 2, contractor: "Clean City Corp", officer: "K. Nair" },
];

const SUBSPOTS = ["Bus stop", "Market lane", "School corner", "Park gate", "Main junction", "Colony entrance"];
const TYPES = Object.keys(TYPE_META);
const BASE_LAT = 28.6139, BASE_LNG = 77.2090;

/* India state -> district lookup for the parks search feature.
   Coordinates are the approximate district headquarters, used as the search
   center. This is a representative set of major districts per state, not an
   exhaustive list of all ~770 Indian districts — "Use my location" covers
   anywhere else. */
const INDIA_LOCATIONS = {
  "Delhi": { "New Delhi": { lat: 28.6139, lng: 77.2090 }, "North Delhi": { lat: 28.7041, lng: 77.1025 }, "South Delhi": { lat: 28.5245, lng: 77.1855 } },
  "Maharashtra": { "Mumbai": { lat: 19.0760, lng: 72.8777 }, "Pune": { lat: 18.5204, lng: 73.8567 }, "Nagpur": { lat: 21.1458, lng: 79.0882 }, "Nashik": { lat: 19.9975, lng: 73.7898 } },
  "Karnataka": { "Bengaluru Urban": { lat: 12.9716, lng: 77.5946 }, "Mysuru": { lat: 12.2958, lng: 76.6394 }, "Mangaluru": { lat: 12.9141, lng: 74.8560 } },
  "Tamil Nadu": { "Chennai": { lat: 13.0827, lng: 80.2707 }, "Coimbatore": { lat: 11.0168, lng: 76.9558 }, "Madurai": { lat: 9.9252, lng: 78.1198 } },
  "West Bengal": { "Kolkata": { lat: 22.5726, lng: 88.3639 }, "Howrah": { lat: 22.5958, lng: 88.2636 }, "Darjeeling": { lat: 27.0410, lng: 88.2663 } },
  "Telangana": { "Hyderabad": { lat: 17.3850, lng: 78.4867 }, "Warangal": { lat: 17.9784, lng: 79.6006 } },
  "Gujarat": { "Ahmedabad": { lat: 23.0225, lng: 72.5714 }, "Surat": { lat: 21.1702, lng: 72.8311 }, "Vadodara": { lat: 22.3072, lng: 73.1812 } },
  "Rajasthan": { "Jaipur": { lat: 26.9124, lng: 75.7873 }, "Udaipur": { lat: 24.5854, lng: 73.7125 }, "Jodhpur": { lat: 26.2389, lng: 73.0243 } },
  "Uttar Pradesh": { "Lucknow": { lat: 26.8467, lng: 80.9462 }, "Kanpur": { lat: 26.4499, lng: 80.3319 }, "Varanasi": { lat: 25.3176, lng: 82.9739 }, "Noida (Gautam Buddh Nagar)": { lat: 28.5355, lng: 77.3910 } },
  "Punjab": { "Ludhiana": { lat: 30.9010, lng: 75.8573 }, "Amritsar": { lat: 31.6340, lng: 74.8723 } },
  "Kerala": { "Thiruvananthapuram": { lat: 8.5241, lng: 76.9366 }, "Kochi (Ernakulam)": { lat: 9.9312, lng: 76.2673 }, "Kozhikode": { lat: 11.2588, lng: 75.7804 } },
  "Madhya Pradesh": { "Bhopal": { lat: 23.2599, lng: 77.4126 }, "Indore": { lat: 22.7196, lng: 75.8577 } },
  "Bihar": { "Patna": { lat: 25.5941, lng: 85.1376 }, "Gaya": { lat: 24.7955, lng: 85.0002 } },
  "Haryana": { "Gurugram": { lat: 28.4595, lng: 77.0266 }, "Faridabad": { lat: 28.4089, lng: 77.3178 }, "Panchkula": { lat: 30.6942, lng: 76.8606 } },
  "Odisha": { "Bhubaneswar": { lat: 20.2961, lng: 85.8245 }, "Cuttack": { lat: 20.4625, lng: 85.8830 } },
  "Assam": { "Guwahati (Kamrup)": { lat: 26.1445, lng: 91.7362 } },
  "Chandigarh": { "Chandigarh": { lat: 30.7333, lng: 76.7794 } },
  "Andhra Pradesh": { "Visakhapatnam": { lat: 17.6868, lng: 83.2185 }, "Vijayawada": { lat: 16.5062, lng: 80.6480 } },
};

function wardLatLng(ward, seedOffset) {
  const lat = (BASE_LAT + ward.row * 0.028 + seedOffset * 0.002).toFixed(4);
  const lng = (BASE_LNG + ward.col * 0.031 + seedOffset * 0.0017).toFixed(4);
  return `${lat}°N, ${lng}°E`;
}
// Numeric center point per ward, for plotting real map markers.
function wardCenter(ward) {
  return {
    lat: BASE_LAT + ward.row * 0.028,
    lng: BASE_LNG + ward.col * 0.031,
  };
}

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildSeed() {
  const rnd = mulberry32(20260719);
  const reports = [];
  const complaints = [];
  let rid = 1, cid = 1;
  const now = Date.now();

  WARDS.forEach((ward) => {
    // 2-3 chronic clusters guaranteed, plus scattered singles
    const clusterCount = 1 + Math.floor(rnd() * 2);
    for (let c = 0; c < clusterCount; c++) {
      const type = TYPES[Math.floor(rnd() * TYPES.length)];
      const spot = SUBSPOTS[Math.floor(rnd() * SUBSPOTS.length)];
      const clusterSize = 3 + Math.floor(rnd() * 3);
      for (let i = 0; i < clusterSize; i++) {
        const daysAgo = Math.floor(rnd() * 28) + 1;
        const filedAt = now - daysAgo * 86400000 - Math.floor(rnd() * 40000);
        const reportId = `R-${String(rid++).padStart(4, "0")}`;
        reports.push({
          id: reportId, ward: ward.id, type, spot,
          coords: wardLatLng(ward, i + c),
          note: "Reported via community group forward.",
          filedAt, clusterKey: `${ward.id}|${type}|${spot}`,
        });
      }
      const resolved = rnd() > 0.35;
      const escalated = clusterSize >= 5 && rnd() > 0.4;
      const filedAt = Math.min(...reports.filter(r => r.clusterKey === `${ward.id}|${type}|${spot}`).map(r => r.filedAt));
      const routedAt = filedAt + 1000 * 60 * (10 + Math.floor(rnd() * 90));
      const progressAt = routedAt + 3600000 * (2 + Math.floor(rnd() * 20));
      const resolvedAt = resolved ? progressAt + 3600000 * (4 + Math.floor(rnd() * 40)) : null;
      complaints.push({
        id: `C-${String(cid++).padStart(4, "0")}`,
        ward: ward.id, type, spot,
        reportIds: reports.filter(r => r.clusterKey === `${ward.id}|${type}|${spot}`).map(r => r.id),
        status: escalated ? "ESCALATED" : resolved ? "RESOLVED" : (rnd() > 0.5 ? "IN_PROGRESS" : "ROUTED"),
        filedAt, routedAt, progressAt, resolvedAt,
        assignedTo: ward.contractor, officer: ward.officer,
        history: [
          { at: filedAt, note: "Complaint filed from citizen report cluster." },
          { at: routedAt, note: `Auto-routed to ${ward.contractor}.` },
          ...(escalated ? [{ at: progressAt, note: "Escalated: chronic hotspot, repeated reports unresolved." }] : []),
        ],
      });
    }
    // a few one-off singles, mostly resolved fast
    const singles = 1 + Math.floor(rnd() * 2);
    for (let s = 0; s < singles; s++) {
      const type = TYPES[Math.floor(rnd() * TYPES.length)];
      const spot = SUBSPOTS[Math.floor(rnd() * SUBSPOTS.length)];
      const daysAgo = Math.floor(rnd() * 20) + 1;
      const filedAt = now - daysAgo * 86400000;
      const reportId = `R-${String(rid++).padStart(4, "0")}`;
      reports.push({ id: reportId, ward: ward.id, type, spot, coords: wardLatLng(ward, s), note: "Single citizen report.", filedAt, clusterKey: `${ward.id}|${type}|${spot}|single${s}` });
      const routedAt = filedAt + 1000 * 60 * (10 + Math.floor(rnd() * 60));
      const resolved = rnd() > 0.25;
      const resolvedAt = resolved ? routedAt + 3600000 * (3 + Math.floor(rnd() * 30)) : null;
      complaints.push({
        id: `C-${String(cid++).padStart(4, "0")}`, ward: ward.id, type, spot,
        reportIds: [reportId],
        status: resolved ? "RESOLVED" : "IN_PROGRESS",
        filedAt, routedAt, progressAt: routedAt, resolvedAt,
        assignedTo: ward.contractor, officer: ward.officer,
        history: [
          { at: filedAt, note: "Complaint filed." },
          { at: routedAt, note: `Auto-routed to ${ward.contractor}.` },
        ],
      });
    }
  });
  return { reports, complaints, nextR: rid, nextC: cid };
}

/* ---------------------------------- helpers ---------------------------------- */
function fmtAgo(ts) {
  if (!ts) return "—";
  const diff = Date.now() - ts;
  const h = diff / 3600000;
  if (h < 1) return `${Math.max(1, Math.round(diff / 60000))}m ago`;
  if (h < 48) return `${Math.round(h)}h ago`;
  return `${Math.round(h / 24)}d ago`;
}
function fmtDur(ms) {
  if (ms == null) return "—";
  const h = ms / 3600000;
  if (h < 1) return `${Math.round(ms / 60000)}m`;
  if (h < 48) return `${h.toFixed(1)}h`;
  return `${(h / 24).toFixed(1)}d`;
}

function Stamp({ status }) {
  const c = STATUS_COLORS[status];
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 4,
      fontFamily: "ui-monospace, Menlo, monospace", fontSize: 10.5, fontWeight: 700,
      letterSpacing: "0.06em", textTransform: "uppercase",
      color: c.fg, background: c.bg, border: `1px solid ${c.fg}55`,
      borderRadius: 3, padding: "3px 7px", whiteSpace: "nowrap",
    }}>
      {STATUS_LABEL[status]}
    </span>
  );
}

/* ---------------------------------- main app ---------------------------------- */
export default function LeanLoop() {
  const apiKey = import.meta.env?.VITE_GOOGLE_MAPS_API_KEY || "";
  const hasApiKey = Boolean(apiKey);
  const { isLoaded: mapsLoaded } = useJsApiLoader({
    id: "leanloop-google-maps-loader",
    googleMapsApiKey: apiKey,
    libraries: GOOGLE_MAP_LIBRARIES,
  });

  const [world, setWorld] = useState(() => buildSeed());
  const [reports, setReports] = useState(world.reports);
  const [complaints, setComplaints] = useState(world.complaints);
  const counters = useRef({ r: world.nextR, c: world.nextC });

  const [tab, setTab] = useState("report");
  const [selectedWard, setSelectedWard] = useState(null);
  const [toast, setToast] = useState(null);

  // report form state
  const [fType, setFType] = useState("overflow");
  const [fWard, setFWard] = useState(WARDS[0].id);
  const [fSpot, setFSpot] = useState(SUBSPOTS[0]);
  const [fNote, setFNote] = useState("");
  const [fPhoto, setFPhoto] = useState(false);
  const [fGps, setFGps] = useState(null);

  const [complaintFilter, setComplaintFilter] = useState("ALL");
  const [complaintWardFilter, setComplaintWardFilter] = useState("ALL");

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(null), 3600);
  }

  function detectGps() {
    const ward = WARDS.find(w => w.id === fWard);
    setFGps(wardLatLng(ward, Math.floor(Math.random() * 5)));
  }

  function submitReport(e) {
    e.preventDefault();
    const ward = WARDS.find(w => w.id === fWard);
    const reportId = `R-${String(counters.current.r++).padStart(4, "0")}`;
    const now = Date.now();
    const clusterKey = `${fWard}|${fType}|${fSpot}`;
    const newReport = {
      id: reportId, ward: fWard, type: fType, spot: fSpot,
      coords: fGps || wardLatLng(ward, 0),
      note: fNote || "No additional description provided.",
      filedAt: now, clusterKey,
    };
    const nextReports = [...reports, newReport];
    setReports(nextReports);

    // does an open complaint already exist for this exact cluster?
    const existing = complaints.find(c => c.clusterKey === clusterKey && c.status !== "RESOLVED");
    let nextComplaints;
    const clusterSize = nextReports.filter(r => r.clusterKey === clusterKey).length;

    if (existing) {
      nextComplaints = complaints.map(c => c.id === existing.id ? {
        ...c,
        reportIds: [...c.reportIds, reportId],
        history: [...c.history, { at: now, note: `New report ${reportId} added to evidence bundle (${clusterSize} total reports at this spot).` }],
      } : c);
      showToast(`Added to existing complaint ${existing.id} — now ${clusterSize} reports at this location.`);
    } else {
      const complaintId = `C-${String(counters.current.c++).padStart(4, "0")}`;
      const newComplaint = {
        id: complaintId, ward: fWard, type: fType, spot: fSpot,
        reportIds: [reportId], status: "ROUTED",
        filedAt: now, routedAt: now, progressAt: null, resolvedAt: null,
        assignedTo: ward.contractor, officer: ward.officer,
        history: [
          { at: now, note: "Complaint auto-generated from citizen report with photo and GPS evidence." },
          { at: now, note: `Auto-routed to ${ward.contractor} (${ward.officer}).` },
        ],
        clusterKey,
      };
      nextComplaints = [...complaints, newComplaint];
      showToast(`Complaint ${complaintId} filed and routed to ${ward.contractor}.`);
    }
    setComplaints(nextComplaints);
    setFNote(""); setFPhoto(false); setFGps(null);
    setTab("complaints");
  }

  function advanceStatus(complaintId) {
    setComplaints(prev => prev.map(c => {
      if (c.id !== complaintId) return c;
      const now = Date.now();
      if (c.status === "ROUTED") {
        return { ...c, status: "IN_PROGRESS", progressAt: now, history: [...c.history, { at: now, note: "Contractor crew dispatched, cleanup in progress." }] };
      }
      if (c.status === "IN_PROGRESS" || c.status === "ESCALATED") {
        return { ...c, status: "RESOLVED", resolvedAt: now, history: [...c.history, { at: now, note: "Site cleared and verified by ward officer." }] };
      }
      return c;
    }));
    showToast(`${complaintId} updated.`);
  }

  function escalate(complaintId) {
    setComplaints(prev => prev.map(c => c.id === complaintId ? {
      ...c, status: "ESCALATED",
      history: [...c.history, { at: Date.now(), note: "Escalated to municipal authority with full incident history — chronic hotspot, repeated reports unresolved." }],
    } : c));
    showToast(`${complaintId} escalated with full evidence history.`);
  }

  /* ---------------------------------- derived data ---------------------------------- */
  const clusterCounts = useMemo(() => {
    const m = {};
    reports.forEach(r => { m[r.clusterKey] = (m[r.clusterKey] || 0) + 1; });
    return m;
  }, [reports]);

  const hotspotClusters = useMemo(() =>
    Object.entries(clusterCounts).filter(([, n]) => n >= 3).map(([key, n]) => {
      const [ward, type, spot] = key.split("|");
      return { key, ward, type, spot, count: n };
    }), [clusterCounts]);

  const wardStats = useMemo(() => {
    return WARDS.map(ward => {
      const wc = complaints.filter(c => c.ward === ward.id);
      const resolved = wc.filter(c => c.status === "RESOLVED");
      const resolutionRate = wc.length ? resolved.length / wc.length : 0;
      const responseTimes = resolved.map(c => c.resolvedAt - c.filedAt);
      const avgResponseMs = responseTimes.length ? responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length : null;
      const avgHrs = avgResponseMs != null ? avgResponseMs / 3600000 : null;
      const wardHotspots = hotspotClusters.filter(h => h.ward === ward.id).length;
      const escalatedCount = wc.filter(c => c.status === "ESCALATED").length;
      const score = wc.length === 0 ? null :
        resolutionRate * 100 - Math.min(avgHrs ?? 0, 120) * 0.4 - wardHotspots * 8 - escalatedCount * 6;
      return {
        ...ward, total: wc.length, resolved: resolved.length, resolutionRate,
        avgHrs, wardHotspots, escalatedCount, score,
      };
    }).sort((a, b) => (b.score ?? -999) - (a.score ?? -999));
  }, [complaints, hotspotClusters]);

  const cityTotals = useMemo(() => {
    const total = complaints.length;
    const resolved = complaints.filter(c => c.status === "RESOLVED").length;
    const escalated = complaints.filter(c => c.status === "ESCALATED").length;
    return { total, resolved, escalated, hotspots: hotspotClusters.length };
  }, [complaints, hotspotClusters]);

  const filteredComplaints = useMemo(() => {
    return complaints
      .filter(c => complaintFilter === "ALL" || c.status === complaintFilter)
      .filter(c => complaintWardFilter === "ALL" || c.ward === complaintWardFilter)
      .sort((a, b) => b.filedAt - a.filedAt);
  }, [complaints, complaintFilter, complaintWardFilter]);

  const wardReports = selectedWard ? reports.filter(r => r.ward === selectedWard).sort((a, b) => b.filedAt - a.filedAt) : [];
  const wardComplaints = selectedWard ? complaints.filter(c => c.ward === selectedWard).sort((a, b) => b.filedAt - a.filedAt) : [];

  /* ---------------------------------- UI ---------------------------------- */
  const tabs = [
    { id: "report", label: "Report", icon: Camera },
    { id: "map", label: "Ward map", icon: LayoutGrid },
    { id: "complaints", label: "Complaints", icon: ClipboardList },
    { id: "dashboard", label: "City dashboard", icon: BarChart3 },
  ];

  return (
    <div style={{
      fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif",
      background: PAPER, color: INK, minHeight: "100vh", padding: "0 0 48px",
    }}>
      {/* header */}
      <div style={{ borderBottom: `2px solid ${INK}`, background: PAPER, position: "sticky", top: 0, zIndex: 20 }}>
        <div style={{ maxWidth: 1080, margin: "0 auto", padding: "18px 20px 14px", display: "flex", alignItems: "flex-end", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ width: 34, height: 34, background: GREEN, borderRadius: 4, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Radio size={18} color={PAPER} />
              </div>
              <h1 style={{
                margin: 0, fontSize: 26, fontWeight: 800, letterSpacing: "0.01em", textTransform: "uppercase",
              }}>leanLoop</h1>
            </div>
            <div style={{ fontSize: 12.5, color: "#5F5E5A", marginTop: 2, marginLeft: 44, fontFamily: "ui-monospace, Menlo, monospace" }}>
              CIVIC SANITATION INTELLIGENCE · MUNICIPAL WARD NETWORK
            </div>
          </div>
          <div style={{ display: "flex", gap: 14, fontFamily: "ui-monospace, Menlo, monospace", fontSize: 12 }}>
            <MiniStat label="OPEN" value={cityTotals.total - cityTotals.resolved} color={AMBER} />
            <MiniStat label="RESOLVED" value={cityTotals.resolved} color={GREEN} />
            <MiniStat label="ESCALATED" value={cityTotals.escalated} color={RED} />
            <MiniStat label="HOTSPOTS" value={cityTotals.hotspots} color={BLUE} />
          </div>
        </div>
        <div style={{ maxWidth: 1080, margin: "0 auto", display: "flex", gap: 2, padding: "0 20px" }}>
          {tabs.map(t => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button key={t.id} onClick={() => setTab(t.id)} style={{
                display: "flex", alignItems: "center", gap: 6, padding: "9px 16px",
                background: active ? INK : "transparent", color: active ? PAPER : INK,
                border: "none", borderRadius: "4px 4px 0 0", cursor: "pointer",
                fontSize: 13, fontWeight: 700, letterSpacing: "0.03em", textTransform: "uppercase",
              }}>
                <Icon size={14} /> {t.label}
              </button>
            );
          })}
        </div>
      </div>

      <div style={{ maxWidth: 1080, margin: "0 auto", padding: "24px 20px 0" }}>
        {tab === "report" && (
          <ReportForm
            fType={fType} setFType={setFType} fWard={fWard} setFWard={setFWard}
            fSpot={fSpot} setFSpot={setFSpot} fNote={fNote} setFNote={setFNote}
            fPhoto={fPhoto} setFPhoto={setFPhoto} fGps={fGps} detectGps={detectGps}
            submitReport={submitReport}
          />
        )}

        {tab === "map" && (
          <WardMap
            wardStats={wardStats} selectedWard={selectedWard} setSelectedWard={setSelectedWard}
            wardReports={wardReports} wardComplaints={wardComplaints}
            hotspotClusters={hotspotClusters} hasApiKey={hasApiKey} mapsLoaded={mapsLoaded}
          />
        )}

        {tab === "complaints" && (
          <ComplaintsList
            complaints={filteredComplaints} complaintFilter={complaintFilter} setComplaintFilter={setComplaintFilter}
            complaintWardFilter={complaintWardFilter} setComplaintWardFilter={setComplaintWardFilter}
            advanceStatus={advanceStatus} escalate={escalate} clusterCounts={clusterCounts}
          />
        )}

        {tab === "dashboard" && (
          <CityDashboard wardStats={wardStats} hotspotClusters={hotspotClusters} cityTotals={cityTotals} complaints={complaints} hasApiKey={hasApiKey} mapsLoaded={mapsLoaded} />
        )}
      </div>

      {toast && (
        <div style={{
          position: "fixed", bottom: 24, left: "50%", transform: "translateX(-50%)",
          background: INK, color: PAPER, padding: "12px 20px", borderRadius: 4,
          fontSize: 13.5, display: "flex", alignItems: "center", gap: 8, zIndex: 50,
          boxShadow: "0 4px 16px rgba(0,0,0,0.25)", maxWidth: 460,
        }}>
          <CheckCircle2 size={16} color={"#9FE1CB"} />
          {toast}
        </div>
      )}
    </div>
  );
}

function MiniStat({ label, value, color }) {
  return (
    <div style={{ textAlign: "right" }}>
      <div style={{ color: "#5F5E5A", fontSize: 10 }}>{label}</div>
      <div style={{ color, fontWeight: 700, fontSize: 15 }}>{value}</div>
    </div>
  );
}

/* ---------------------------------- Report tab ---------------------------------- */
function ReportForm({ fType, setFType, fWard, setFWard, fSpot, setFSpot, fNote, setFNote, fPhoto, setFPhoto, fGps, detectGps, submitReport }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1.1fr 0.9fr", gap: 24 }}>
      <form onSubmit={submitReport} style={{
        background: PAPER_RAISED, border: `1px solid ${LINE}`, borderRadius: 8, padding: 24,
      }}>
        <h2 style={{ margin: "0 0 4px", fontSize: 18, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.02em" }}>File a report</h2>
        <p style={{ margin: "0 0 20px", fontSize: 13, color: "#5F5E5A" }}>
          Report overflowing bins, illegal dumping, or construction waste. Photo and location travel with the complaint as evidence.
        </p>

        <Label>What did you find</Label>
        <div style={{ display: "flex", gap: 8, marginBottom: 18, flexWrap: "wrap" }}>
          {Object.entries(TYPE_META).map(([key, meta]) => {
            const Icon = meta.icon;
            const active = fType === key;
            return (
              <button type="button" key={key} onClick={() => setFType(key)} style={{
                flex: "1 1 100px", display: "flex", flexDirection: "column", alignItems: "center", gap: 6,
                padding: "12px 8px", borderRadius: 6, cursor: "pointer",
                border: active ? `2px solid ${meta.color}` : `1px solid ${LINE}`,
                background: active ? `${meta.color}14` : "#fff",
                color: active ? meta.color : INK, fontSize: 12, fontWeight: 700,
              }}>
                <Icon size={20} />
                {meta.label}
              </button>
            );
          })}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 18 }}>
          <div>
            <Label>Ward</Label>
            <select value={fWard} onChange={e => setFWard(e.target.value)} style={selStyle}>
              {WARDS.map(w => <option key={w.id} value={w.id}>{w.id} — {w.name}</option>)}
            </select>
          </div>
          <div>
            <Label>Nearest landmark</Label>
            <select value={fSpot} onChange={e => setFSpot(e.target.value)} style={selStyle}>
              {SUBSPOTS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>

        <Label>GPS location</Label>
        <div style={{ display: "flex", gap: 8, marginBottom: 18 }}>
          <div style={{
            flex: 1, border: `1px dashed ${LINE}`, borderRadius: 6, padding: "9px 12px",
            fontFamily: "ui-monospace, Menlo, monospace", fontSize: 13, color: fGps ? INK : "#8A8980", display: "flex", alignItems: "center", gap: 8,
          }}>
            <MapPin size={14} color={fGps ? GREEN : "#8A8980"} />
            {fGps || "No location attached yet"}
          </div>
          <button type="button" onClick={detectGps} style={btnStyle}>Use current location</button>
        </div>

        <Label>Photo evidence</Label>
        <button type="button" onClick={() => setFPhoto(true)} style={{
          width: "100%", marginBottom: 18, borderRadius: 6, padding: "16px",
          border: fPhoto ? `2px solid ${GREEN}` : `1px dashed ${LINE}`,
          background: fPhoto ? "#DCE9DF" : "#fff", cursor: "pointer",
          display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
          color: fPhoto ? GREEN : "#5F5E5A", fontSize: 13, fontWeight: 600,
        }}>
          <Camera size={16} />
          {fPhoto ? "Photo attached" : "Attach a photo"}
        </button>

        <Label>Description (optional)</Label>
        <textarea value={fNote} onChange={e => setFNote(e.target.value)} rows={3}
          placeholder="Anything the crew should know — size of the pile, access blocked, repeat issue, etc."
          style={{ ...selStyle, resize: "vertical", marginBottom: 20 }} />

        <button type="submit" style={{
          width: "100%", background: GREEN, color: PAPER, border: "none", borderRadius: 6,
          padding: "13px", fontSize: 14, fontWeight: 800, letterSpacing: "0.03em", textTransform: "uppercase",
          cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
        }}>
          <Send size={15} /> Submit report
        </button>
      </form>

      <div>
        <div style={{ background: INK, color: PAPER, borderRadius: 8, padding: 20, marginBottom: 16 }}>
          <h3 style={{ margin: "0 0 10px", fontSize: 13, textTransform: "uppercase", letterSpacing: "0.05em", color: "#9FE1CB" }}>What happens next</h3>
          <Step n="1" text="Your report attaches its photo and GPS as evidence, timestamped." />
          <Step n="2" text="If it's a new spot, a complaint is filed and auto-routed to the ward's contractor and officer." />
          <Step n="3" text="If it's a repeat spot, your report joins the existing evidence bundle instead of creating a duplicate." />
          <Step n="4" text="Three or more reports at the same spot flag it as a chronic hotspot, eligible for escalation." />
        </div>
        <div style={{ background: PAPER_RAISED, border: `1px solid ${LINE}`, borderRadius: 8, padding: 20 }}>
          <h3 style={{ margin: "0 0 8px", fontSize: 13, textTransform: "uppercase", letterSpacing: "0.05em", color: "#5F5E5A" }}>Ward on file</h3>
          <div style={{ fontSize: 13, color: "#5F5E5A", lineHeight: 1.7 }}>
            {WARDS.find(w => w.id === fWard)?.name} is serviced by <b style={{ color: INK }}>{WARDS.find(w => w.id === fWard)?.contractor}</b>, overseen by ward officer <b style={{ color: INK }}>{WARDS.find(w => w.id === fWard)?.officer}</b>.
          </div>
        </div>
      </div>
    </div>
  );
}
function Step({ n, text }) {
  return (
    <div style={{ display: "flex", gap: 10, marginBottom: 10, fontSize: 13, lineHeight: 1.5 }}>
      <span style={{ fontFamily: "ui-monospace, Menlo, monospace", color: "#9FE1CB", flexShrink: 0 }}>{n}</span>
      <span style={{ color: "#D6D6CC" }}>{text}</span>
    </div>
  );
}
function Label({ children }) {
  return <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "#5F5E5A", marginBottom: 6 }}>{children}</div>;
}
const selStyle = { width: "100%", border: `1px solid ${LINE}`, borderRadius: 6, padding: "9px 10px", fontSize: 13.5, background: "#fff", color: INK, fontFamily: "inherit" };
const btnStyle = { border: `1px solid ${INK}`, background: "#fff", color: INK, borderRadius: 6, padding: "0 14px", fontSize: 12.5, fontWeight: 700, cursor: "pointer" };

/* ---------------------------------- Ward map tab ---------------------------------- */
function scoreColor(score) {
  if (score == null) return "#B4B2A9";
  if (score >= 60) return GREEN;
  if (score >= 30) return AMBER;
  return RED;
}
function WardMap({ wardStats, selectedWard, setSelectedWard, wardReports, wardComplaints, hotspotClusters, hasApiKey, mapsLoaded }) {
  const byId = Object.fromEntries(wardStats.map(w => [w.id, w]));
  const sel = selectedWard ? byId[selectedWard] : null;
  const [view, setView] = useState(hasApiKey ? "map" : "grid");

  return (
    <div style={{ display: "grid", gridTemplateColumns: sel ? "1.3fr 1fr" : "1fr", gap: 24 }}>
      <div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 10, marginBottom: 4 }}>
          <div>
            <h2 style={{ margin: "0 0 4px", fontSize: 18, fontWeight: 800, textTransform: "uppercase" }}>Ward map</h2>
            <p style={{ margin: 0, fontSize: 13, color: "#5F5E5A" }}>
              {view === "map" ? "Pins are colored by cleanliness score. Click one to see its reports and complaints." : "Tiles are colored by cleanliness score. Click a ward to see its open reports and complaints."}
            </p>
          </div>
          <div style={{ display: "flex", gap: 4, background: "#fff", border: `1px solid ${LINE}`, borderRadius: 6, padding: 3 }}>
            <button onClick={() => setView("map")} style={{
              padding: "6px 12px", borderRadius: 4, fontSize: 12, fontWeight: 700, cursor: "pointer", border: "none",
              background: view === "map" ? INK : "transparent", color: view === "map" ? PAPER : "#5F5E5A",
            }}>Map</button>
            <button onClick={() => setView("grid")} style={{
              padding: "6px 12px", borderRadius: 4, fontSize: 12, fontWeight: 700, cursor: "pointer", border: "none",
              background: view === "grid" ? INK : "transparent", color: view === "grid" ? PAPER : "#5F5E5A",
            }}>Grid</button>
          </div>
        </div>

        <div style={{ marginTop: 16 }}>
          {view === "map"
            ? <GoogleWardMapView wardStats={wardStats} selectedWard={selectedWard} setSelectedWard={setSelectedWard} hasApiKey={hasApiKey} mapsLoaded={mapsLoaded} />
            : <SchematicWardGrid wardStats={wardStats} selectedWard={selectedWard} setSelectedWard={setSelectedWard} />}
        </div>
      </div>

      {sel && (
        <WardDetailPanel sel={sel} setSelectedWard={setSelectedWard} wardReports={wardReports} wardComplaints={wardComplaints} hotspotClusters={hotspotClusters} />
      )}
    </div>
  );
}
function WardDetailPanel({ sel, setSelectedWard, wardReports, wardComplaints, hotspotClusters }) {
  return (
    <div style={{ background: PAPER_RAISED, border: `1px solid ${LINE}`, borderRadius: 8, padding: 20, alignSelf: "start" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 4 }}>
        <div>
          <div style={{ fontFamily: "ui-monospace, Menlo, monospace", fontSize: 11, color: "#8A8980" }}>{sel.id}</div>
          <h3 style={{ margin: "0 0 2px", fontSize: 17, fontWeight: 800 }}>{sel.name}</h3>
          <div style={{ fontSize: 12.5, color: "#5F5E5A" }}>{sel.contractor} · Officer {sel.officer}</div>
        </div>
        <button onClick={() => setSelectedWard(null)} style={{ background: "none", border: "none", cursor: "pointer", color: "#8A8980" }}><X size={18} /></button>
      </div>

      <div style={{ display: "flex", gap: 16, margin: "14px 0 18px", fontSize: 12 }}>
        <Metric label="Complaints" value={sel.total} />
        <Metric label="Resolution rate" value={`${Math.round(sel.resolutionRate * 100)}%`} />
        <Metric label="Avg response" value={sel.avgHrs != null ? fmtDur(sel.avgHrs * 3600000) : "—"} />
      </div>

      <h4 style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.05em", color: "#5F5E5A", margin: "0 0 8px" }}>Recent reports ({wardReports.length})</h4>
      <div style={{ maxHeight: 220, overflowY: "auto", marginBottom: 16 }}>
        {wardReports.slice(0, 12).map(r => {
          const meta = TYPE_META[r.type];
          const Icon = meta.icon;
          const isHotspot = hotspotClusters.some(h => h.key === r.clusterKey);
          return (
            <div key={r.id} style={{ display: "flex", gap: 8, alignItems: "center", padding: "6px 0", borderBottom: `1px solid ${LINE}`, fontSize: 12.5 }}>
              <Icon size={13} color={meta.color} />
              <span style={{ flex: 1 }}>{meta.label} · {r.spot}</span>
              {isHotspot && <Flame size={12} color={RED} />}
              <span style={{ color: "#8A8980", fontFamily: "ui-monospace, Menlo, monospace", fontSize: 11 }}>{fmtAgo(r.filedAt)}</span>
            </div>
          );
        })}
      </div>

      <h4 style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.05em", color: "#5F5E5A", margin: "0 0 8px" }}>Complaints</h4>
      <div>
        {wardComplaints.slice(0, 8).map(c => (
          <div key={c.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 0", borderBottom: `1px solid ${LINE}`, fontSize: 12.5 }}>
            <span style={{ fontFamily: "ui-monospace, Menlo, monospace", fontSize: 11 }}>{c.id}</span>
            <span style={{ flex: 1 }}>{TYPE_META[c.type].label} · {c.spot}</span>
            <Stamp status={c.status} />
          </div>
        ))}
      </div>
    </div>
  );
}

function SchematicWardGrid({ wardStats, selectedWard, setSelectedWard }) {
  const byId = Object.fromEntries(wardStats.map(w => [w.id, w]));
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10 }}>
      {WARDS.map(w => {
        const s = byId[w.id];
        const c = scoreColor(s.score);
        const active = selectedWard === w.id;
        return (
          <button key={w.id} onClick={() => setSelectedWard(active ? null : w.id)} style={{
            textAlign: "left", cursor: "pointer", padding: "14px", borderRadius: 6,
            border: active ? `2px solid ${INK}` : `1px solid ${LINE}`,
            background: PAPER_RAISED, position: "relative",
          }}>
            <div style={{ position: "absolute", top: 10, right: 10, width: 10, height: 10, borderRadius: "50%", background: c }} />
            <div style={{ fontFamily: "ui-monospace, Menlo, monospace", fontSize: 11, color: "#8A8980" }}>{w.id}</div>
            <div style={{ fontSize: 14.5, fontWeight: 700, marginBottom: 8 }}>{w.name}</div>
            <div style={{ fontSize: 11.5, color: "#5F5E5A", display: "flex", gap: 10 }}>
              <span>{s.total} filed</span>
              <span>{Math.round(s.resolutionRate * 100)}% resolved</span>
            </div>
            {s.wardHotspots > 0 && (
              <div style={{ marginTop: 8, display: "flex", alignItems: "center", gap: 4, fontSize: 11, color: RED, fontWeight: 700 }}>
                <Flame size={12} /> {s.wardHotspots} hotspot{s.wardHotspots > 1 ? "s" : ""}
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}

/* ---------------------------------- Google Maps ward view ---------------------------------- */
function GoogleWardMapView({ wardStats, selectedWard, setSelectedWard, hasApiKey, mapsLoaded }) {
  const byId = Object.fromEntries(wardStats.map(w => [w.id, w]));

  if (!hasApiKey) {
    return (
      <div style={{
        border: `1px dashed ${LINE}`, borderRadius: 8, padding: 28, textAlign: "center",
        background: PAPER_RAISED, color: "#5F5E5A", fontSize: 13, lineHeight: 1.6,
      }}>
        <MapPin size={22} color="#8A8980" style={{ marginBottom: 8 }} />
        <div style={{ fontWeight: 700, color: INK, marginBottom: 4 }}>No Google Maps API key set</div>
        Add <code style={{ background: "#E4E3DA", padding: "1px 5px", borderRadius: 3 }}>VITE_GOOGLE_MAPS_API_KEY</code> to a <code style={{ background: "#E4E3DA", padding: "1px 5px", borderRadius: 3 }}>.env.local</code> file
        at the project root, then restart <code style={{ background: "#E4E3DA", padding: "1px 5px", borderRadius: 3 }}>npm run dev</code>. Switch to the Grid view above in the meantime.
      </div>
    );
  }

  if (!mapsLoaded) {
    return (
      <div style={{ border: `1px solid ${LINE}`, borderRadius: 8, height: 460, display: "flex", alignItems: "center", justifyContent: "center", color: "#8A8980", fontSize: 13, gap: 8 }}>
        <Loader2 size={16} /> Loading map…
      </div>
    );
  }

  const center = { lat: BASE_LAT + 0.03, lng: BASE_LNG + 0.03 };
  const sel = selectedWard ? byId[selectedWard] : null;

  return (
    <div style={{ borderRadius: 8, overflow: "hidden", border: `1px solid ${LINE}` }}>
      <GoogleMap
        mapContainerStyle={{ width: "100%", height: 460 }}
        center={center}
        zoom={12}
        options={{ streetViewControl: false, mapTypeControl: false, fullscreenControl: false }}
      >
        {wardStats.map(w => {
          const pos = wardCenter(w);
          const color = scoreColor(w.score);
          return (
            <Marker
              key={w.id}
              position={pos}
              onClick={() => setSelectedWard(selectedWard === w.id ? null : w.id)}
              icon={{
                path: window.google.maps.SymbolPath.CIRCLE,
                scale: selectedWard === w.id ? 13 : 10,
                fillColor: color,
                fillOpacity: 1,
                strokeColor: "#1B2620",
                strokeWeight: 2,
              }}
              label={{ text: w.id.replace("W-", ""), color: "#fff", fontSize: "10px", fontWeight: "700" }}
            >
              {selectedWard === w.id && sel && (
                <InfoWindow onCloseClick={() => setSelectedWard(null)} position={pos}>
                  <div style={{ fontFamily: "inherit", fontSize: 12.5, minWidth: 140 }}>
                    <b>{sel.name}</b><br />
                    {sel.total} complaints · {Math.round(sel.resolutionRate * 100)}% resolved
                    {sel.wardHotspots > 0 && <div style={{ color: RED, fontWeight: 700, marginTop: 4 }}>{sel.wardHotspots} chronic hotspot(s)</div>}
                  </div>
                </InfoWindow>
              )}
            </Marker>
          );
        })}
      </GoogleMap>
    </div>
  );
}

function Metric({ label, value }) {
  return (
    <div>
      <div style={{ color: "#8A8980", fontSize: 10.5, textTransform: "uppercase", letterSpacing: "0.04em" }}>{label}</div>
      <div style={{ fontWeight: 800, fontSize: 16 }}>{value}</div>
    </div>
  );
}

/* ---------------------------------- Complaints tab ---------------------------------- */
function ComplaintsList({ complaints, complaintFilter, setComplaintFilter, complaintWardFilter, setComplaintWardFilter, advanceStatus, escalate, clusterCounts }) {
  const [expanded, setExpanded] = useState(null);
  const statuses = ["ALL", "ROUTED", "IN_PROGRESS", "ESCALATED", "RESOLVED"];
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12, marginBottom: 16 }}>
        <div>
          <h2 style={{ margin: "0 0 4px", fontSize: 18, fontWeight: 800, textTransform: "uppercase" }}>Complaints</h2>
          <p style={{ margin: 0, fontSize: 13, color: "#5F5E5A" }}>Evidence-backed complaints routed to contractors and ward officers.</p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <select value={complaintWardFilter} onChange={e => setComplaintWardFilter(e.target.value)} style={{ ...selStyle, width: "auto" }}>
            <option value="ALL">All wards</option>
            {WARDS.map(w => <option key={w.id} value={w.id}>{w.id} — {w.name}</option>)}
          </select>
        </div>
      </div>

      <div style={{ display: "flex", gap: 6, marginBottom: 16 }}>
        {statuses.map(s => (
          <button key={s} onClick={() => setComplaintFilter(s)} style={{
            padding: "6px 12px", borderRadius: 5, fontSize: 12, fontWeight: 700, cursor: "pointer",
            border: complaintFilter === s ? `1px solid ${INK}` : `1px solid ${LINE}`,
            background: complaintFilter === s ? INK : "#fff", color: complaintFilter === s ? PAPER : "#5F5E5A",
          }}>
            {s === "ALL" ? "All" : STATUS_LABEL[s]}
          </button>
        ))}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {complaints.length === 0 && (
          <div style={{ padding: 30, textAlign: "center", color: "#8A8980", fontSize: 13 }}>No complaints match this filter.</div>
        )}
        {complaints.map(c => {
          const meta = TYPE_META[c.type];
          const Icon = meta.icon;
          const isOpen = expanded === c.id;
          const ward = WARDS.find(w => w.id === c.ward);
          const isHotspotClaim = (clusterCounts[`${c.ward}|${c.type}|${c.spot}`] || 0) >= 3;
          return (
            <div key={c.id} style={{ background: PAPER_RAISED, border: `1px solid ${LINE}`, borderRadius: 8, overflow: "hidden" }}>
              <button onClick={() => setExpanded(isOpen ? null : c.id)} style={{
                width: "100%", background: "none", border: "none", cursor: "pointer", textAlign: "left",
                padding: "13px 16px", display: "flex", alignItems: "center", gap: 12,
              }}>
                <Icon size={16} color={meta.color} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13.5, fontWeight: 700 }}>
                    <span style={{ fontFamily: "ui-monospace, Menlo, monospace", fontWeight: 400, color: "#8A8980", marginRight: 8 }}>{c.id}</span>
                    {meta.label} · {ward.name} · {c.spot}
                    {isHotspotClaim && <Flame size={12} color={RED} style={{ marginLeft: 8, verticalAlign: -1 }} />}
                  </div>
                  <div style={{ fontSize: 11.5, color: "#8A8980", marginTop: 2 }}>
                    {c.reportIds.length} report{c.reportIds.length > 1 ? "s" : ""} · filed {fmtAgo(c.filedAt)} · assigned to {c.assignedTo}
                  </div>
                </div>
                <Stamp status={c.status} />
                <ChevronRight size={16} style={{ transform: isOpen ? "rotate(90deg)" : "none", color: "#8A8980" }} />
              </button>

              {isOpen && (
                <div style={{ padding: "0 16px 16px", borderTop: `1px solid ${LINE}` }}>
                  <div style={{ display: "flex", gap: 20, margin: "14px 0", fontSize: 12 }}>
                    <Metric label="Officer" value={c.officer} />
                    <Metric label="Evidence" value={`${c.reportIds.join(", ")}`} />
                    <Metric label="Resolved in" value={c.resolvedAt ? fmtDur(c.resolvedAt - c.filedAt) : "Open"} />
                  </div>

                  <h5 style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.05em", color: "#5F5E5A", margin: "0 0 8px" }}>Incident history</h5>
                  <div style={{ marginBottom: 14 }}>
                    {c.history.map((h, i) => (
                      <div key={i} style={{ display: "flex", gap: 10, fontSize: 12, padding: "5px 0", borderBottom: i < c.history.length - 1 ? `1px dashed ${LINE}` : "none" }}>
                        <span style={{ fontFamily: "ui-monospace, Menlo, monospace", color: "#8A8980", flexShrink: 0, width: 66 }}>{fmtAgo(h.at)}</span>
                        <span>{h.note}</span>
                      </div>
                    ))}
                  </div>

                  <div style={{ display: "flex", gap: 8 }}>
                    {(c.status === "ROUTED" || c.status === "IN_PROGRESS" || c.status === "ESCALATED") && (
                      <button onClick={() => advanceStatus(c.id)} style={{ ...btnStyle, background: GREEN, color: PAPER, border: "none", display: "flex", alignItems: "center", gap: 6 }}>
                        <CheckCircle2 size={14} /> {c.status === "ROUTED" ? "Mark in progress" : "Mark resolved"}
                      </button>
                    )}
                    {c.status !== "RESOLVED" && c.status !== "ESCALATED" && isHotspotClaim && (
                      <button onClick={() => escalate(c.id)} style={{ ...btnStyle, background: RED, color: "#fff", border: "none", display: "flex", alignItems: "center", gap: 6 }}>
                        <ArrowUpCircle size={14} /> Escalate to authority
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ---------------------------------- Parks search (India-wide) ---------------------------------- */
function ParksSearch({ hasApiKey, mapsLoaded }) {
  const hiddenMapDiv = useRef(null);
  const [stateName, setStateName] = useState("Delhi");
  const [district, setDistrict] = useState(Object.keys(INDIA_LOCATIONS["Delhi"])[0]);
  const [source, setSource] = useState("district"); // "district" | "geo"
  const [geoLabel, setGeoLabel] = useState(null);
  const [status, setStatus] = useState("idle"); // idle | locating | searching | done | error
  const [error, setError] = useState(null);
  const [parks, setParks] = useState([]);

  const districts = INDIA_LOCATIONS[stateName] || {};

  function useMyLocation() {
    if (!navigator.geolocation) {
      setError("Your browser doesn't support geolocation.");
      return;
    }
    setStatus("locating");
    setError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setSource("geo");
        setGeoLabel(`${pos.coords.latitude.toFixed(3)}°N, ${pos.coords.longitude.toFixed(3)}°E`);
        setStatus("idle");
        runSearch({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      },
      (err) => {
        setStatus("error");
        setError(err.message || "Couldn't get your location — check your browser's location permission.");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  function runSearch(center) {
    if (!hasApiKey || !mapsLoaded || !window.google?.maps?.places) {
      setError("Google Places isn't available — check that VITE_GOOGLE_MAPS_API_KEY is set and the Places API is enabled.");
      setStatus("error");
      return;
    }
    setStatus("searching");
    setError(null);
    const service = new window.google.maps.places.PlacesService(hiddenMapDiv.current);
    service.nearbySearch(
      { location: center, radius: 5000, type: "park" },
      (results, placesStatus) => {
        const OK = window.google.maps.places.PlacesServiceStatus.OK;
        const ZERO = window.google.maps.places.PlacesServiceStatus.ZERO_RESULTS;
        if (placesStatus === OK) {
          setParks(results.slice(0, 12));
          setStatus("done");
        } else if (placesStatus === ZERO) {
          setParks([]);
          setStatus("done");
        } else {
          setError("Places search failed (" + placesStatus + ").");
          setStatus("error");
        }
      }
    );
  }

  function handleSearchClick() {
    if (source === "geo" && geoLabel) {
      const [latStr, lngStr] = geoLabel.replace(/°N|°E/g, "").split(",");
      runSearch({ lat: parseFloat(latStr), lng: parseFloat(lngStr) });
    } else {
      runSearch(districts[district]);
    }
  }

  return (
    <div style={{ background: PAPER_RAISED, border: `1px solid ${LINE}`, borderRadius: 8, padding: 20, marginBottom: 24 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
        <Trees size={16} color={GREEN} />
        <h3 style={{ margin: 0, fontSize: 14, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.02em" }}>Find parks near you — all over India</h3>
      </div>
      <p style={{ margin: "0 0 14px", fontSize: 12.5, color: "#5F5E5A" }}>
        Pick a state and district, or use your current location, to find nearby parks and green spaces.
      </p>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "flex-end", marginBottom: 12 }}>
        <div>
          <Label>State</Label>
          <select value={stateName} onChange={e => { setStateName(e.target.value); setDistrict(Object.keys(INDIA_LOCATIONS[e.target.value])[0]); setSource("district"); }} style={{ ...selStyle, width: 180 }}>
            {Object.keys(INDIA_LOCATIONS).sort().map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div>
          <Label>District</Label>
          <select value={district} onChange={e => { setDistrict(e.target.value); setSource("district"); }} style={{ ...selStyle, width: 200 }}>
            {Object.keys(districts).map(d => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>
        <button onClick={useMyLocation} style={{ ...btnStyle, display: "flex", alignItems: "center", gap: 6 }}>
          <Navigation size={13} /> {status === "locating" ? "Locating…" : "Use my location"}
        </button>
        <button onClick={handleSearchClick} style={{
          background: GREEN, color: PAPER, border: "none", borderRadius: 6, padding: "0 16px", height: 36,
          fontSize: 12.5, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", gap: 6,
        }}>
          <Search size={13} /> {status === "searching" ? "Searching…" : "Search parks"}
        </button>
      </div>

      {source === "geo" && geoLabel && (
        <div style={{ fontSize: 11.5, color: GREEN, fontFamily: "ui-monospace, Menlo, monospace", marginBottom: 10 }}>
          Using your location: {geoLabel}
        </div>
      )}

      {!hasApiKey && (
        <div style={{ fontSize: 12.5, color: "#5F5E5A", background: "#E4E3DA", borderRadius: 6, padding: "10px 12px" }}>
          Set <code>VITE_GOOGLE_MAPS_API_KEY</code> (with the Places API enabled) to search real parks. See the README.
        </div>
      )}
      {error && (
        <div style={{ fontSize: 12.5, color: RED, background: "#F1DAD3", borderRadius: 6, padding: "10px 12px" }}>{error}</div>
      )}

      {status === "done" && parks.length === 0 && (
        <div style={{ fontSize: 12.5, color: "#8A8980" }}>No parks found within 5km of that location.</div>
      )}

      {parks.length > 0 && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 10, marginTop: 4 }}>
          {parks.map(p => (
            <a
              key={p.place_id}
              href={`https://www.google.com/maps/place/?q=place_id:${p.place_id}`}
              target="_blank" rel="noopener noreferrer"
              style={{ display: "block", background: "#fff", border: `1px solid ${LINE}`, borderRadius: 6, padding: 12, textDecoration: "none", color: INK }}
            >
              <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
                <Trees size={14} color={GREEN} style={{ marginTop: 2, flexShrink: 0 }} />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.name}</div>
                  <div style={{ fontSize: 11.5, color: "#5F5E5A", marginTop: 2 }}>{p.vicinity || "Address unavailable"}</div>
                  {p.rating && (
                    <div style={{ display: "flex", alignItems: "center", gap: 4, marginTop: 4, fontSize: 11.5, color: "#5F5E5A" }}>
                      <Star size={11} color={AMBER} fill={AMBER} /> {p.rating} ({p.user_ratings_total || 0})
                    </div>
                  )}
                </div>
              </div>
            </a>
          ))}
        </div>
      )}

      {/* Hidden node required by the Places JS SDK; never rendered visibly. */}
      <div ref={hiddenMapDiv} style={{ display: "none" }} />
    </div>
  );
}

/* ---------------------------------- Dashboard tab ---------------------------------- */
function CityDashboard({ wardStats, hotspotClusters, cityTotals, complaints, hasApiKey, mapsLoaded }) {
  const chartData = wardStats.map(w => ({
    name: w.id, volume: w.total, rate: Math.round(w.resolutionRate * 100), fill: scoreColor(w.score),
  }));
  return (
    <div>
      <h2 style={{ margin: "0 0 4px", fontSize: 18, fontWeight: 800, textTransform: "uppercase" }}>City cleanliness dashboard</h2>
      <p style={{ margin: "0 0 20px", fontSize: 13, color: "#5F5E5A" }}>Wards ranked by resolution rate, response time, and chronic hotspot load.</p>

      <ParksSearch hasApiKey={hasApiKey} mapsLoaded={mapsLoaded} />

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, marginBottom: 24 }}>
        <StatCard label="Total complaints" value={cityTotals.total} />
        <StatCard label="Resolved" value={`${Math.round((cityTotals.resolved / Math.max(1, cityTotals.total)) * 100)}%`} />
        <StatCard label="Chronic hotspots" value={cityTotals.hotspots} color={RED} />
        <StatCard label="Escalated" value={cityTotals.escalated} color={RED} />
      </div>

      <div style={{ background: PAPER_RAISED, border: `1px solid ${LINE}`, borderRadius: 8, padding: "18px 18px 8px", marginBottom: 24 }}>
        <h4 style={{ margin: "0 0 12px", fontSize: 11, textTransform: "uppercase", letterSpacing: "0.05em", color: "#5F5E5A" }}>Complaint volume by ward</h4>
        <div style={{ width: "100%", height: 220 }}>
          <ResponsiveContainer>
            <BarChart data={chartData} margin={{ top: 4, right: 8, left: -20, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={LINE} vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#5F5E5A" }} axisLine={{ stroke: LINE }} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "#5F5E5A" }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 6, border: `1px solid ${LINE}` }} />
              <Bar dataKey="volume" radius={[4, 4, 0, 0]}>
                {chartData.map((d, i) => <Cell key={i} fill={d.fill} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div style={{ background: PAPER_RAISED, border: `1px solid ${LINE}`, borderRadius: 8, overflow: "hidden", marginBottom: 24 }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead>
            <tr style={{ background: INK, color: PAPER }}>
              <th style={thStyle}>Rank</th>
              <th style={thStyle}>Ward</th>
              <th style={thStyle}>Volume</th>
              <th style={thStyle}>Resolution rate</th>
              <th style={thStyle}>Avg response</th>
              <th style={thStyle}>Hotspots</th>
              <th style={thStyle}>Score</th>
            </tr>
          </thead>
          <tbody>
            {wardStats.map((w, i) => (
              <tr key={w.id} style={{ borderBottom: `1px solid ${LINE}` }}>
                <td style={{ ...tdStyle, fontFamily: "ui-monospace, Menlo, monospace", color: "#8A8980" }}>{i + 1}</td>
                <td style={tdStyle}><b>{w.name}</b> <span style={{ color: "#8A8980", fontFamily: "ui-monospace, Menlo, monospace", fontSize: 11 }}>{w.id}</span></td>
                <td style={tdStyle}>{w.total}</td>
                <td style={tdStyle}>{Math.round(w.resolutionRate * 100)}%</td>
                <td style={tdStyle}>{w.avgHrs != null ? fmtDur(w.avgHrs * 3600000) : "—"}</td>
                <td style={tdStyle}>{w.wardHotspots > 0 ? <span style={{ color: RED, fontWeight: 700 }}>{w.wardHotspots}</span> : "—"}</td>
                <td style={{ ...tdStyle, fontWeight: 800, color: scoreColor(w.score) }}>{w.score != null ? Math.round(w.score) : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div style={{ background: PAPER_RAISED, border: `1px solid ${LINE}`, borderRadius: 8, padding: 18 }}>
        <h4 style={{ margin: "0 0 12px", fontSize: 11, textTransform: "uppercase", letterSpacing: "0.05em", color: "#5F5E5A", display: "flex", alignItems: "center", gap: 6 }}>
          <Flame size={13} color={RED} /> Chronic hotspots requiring attention
        </h4>
        {hotspotClusters.length === 0 && <div style={{ fontSize: 13, color: "#8A8980" }}>No chronic hotspots right now.</div>}
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {hotspotClusters.sort((a, b) => b.count - a.count).map(h => {
            const ward = WARDS.find(w => w.id === h.ward);
            const meta = TYPE_META[h.type];
            const relatedComplaint = complaints.find(c => c.clusterKey === h.key);
            return (
              <div key={h.key} style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 12.5, padding: "7px 0", borderBottom: `1px solid ${LINE}` }}>
                <meta.icon size={13} color={meta.color} />
                <span style={{ flex: 1 }}>{ward.name} · {h.spot} · {meta.label}</span>
                <span style={{ fontFamily: "ui-monospace, Menlo, monospace", color: RED, fontWeight: 700 }}>{h.count} reports</span>
                {relatedComplaint && <Stamp status={relatedComplaint.status} />}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
function StatCard({ label, value, color = INK }) {
  return (
    <div style={{ background: PAPER_RAISED, border: `1px solid ${LINE}`, borderRadius: 8, padding: "14px 16px" }}>
      <div style={{ fontSize: 10.5, textTransform: "uppercase", letterSpacing: "0.05em", color: "#8A8980", marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 24, fontWeight: 800, color }}>{value}</div>
    </div>
  );
}
const thStyle = { textAlign: "left", padding: "9px 14px", fontSize: 10.5, textTransform: "uppercase", letterSpacing: "0.05em", fontWeight: 700 };
const tdStyle = { padding: "9px 14px" };
