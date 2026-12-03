import { useEffect, useRef, useMemo, useState, useCallback } from "react";
import { AlertTriangle, ZoomIn, ZoomOut, Maximize2, Minimize2, Search, LocateFixed, BarChart3, X } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import logo from "@/assets/reallogo.png";

const GOOGLE_MAPS_API_KEY = "AIzaSyDuYDSHmJfHOwS-B-zfTxtOugiDyuE6pxA";

const RWANDA_CENTER = { lat: -1.9403, lng: 29.8739 };

const PROVINCE_COLORS: Record<string, string> = {
  "kigali city":       "#2478b8",
  "kigali":            "#2478b8",
  "northern province": "#7c3aed",
  "southern province": "#16a34a",
  "eastern province":  "#ea6d0a",
  "western province":  "#be185d",
};

const SECTOR_PALETTE = [
  "#2478b8",
  "#0284c7",
  "#0d9488",
  "#16a34a",
  "#ea580c",
  "#8b5cf6",
  "#d97706",
  "#e11d48",
  "#0891b2",
  "#4f46e5",
  "#059669",
  "#ca8a04",
];

function getProvinceColor(province?: string): string {
  if (!province) return "#6b7280";
  return PROVINCE_COLORS[province.toLowerCase()] ?? "#6b7280";
}

function getSectorColor(sector?: string): string {
  if (!sector) return "#2478b8";
  let hash = 0;
  for (let i = 0; i < sector.length; i++) {
    hash = sector.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % SECTOR_PALETTE.length;
  return SECTOR_PALETTE[index];
}

function normalizeProvince(province?: string): string {
  if (!province) return "Unknown";
  return province
    .split(" ")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");
}

// Matches the real API incident shape from IncidentManagement
interface GeoIncident {
  id: number;
  incident_number: string;
  incident_type: string;
  status: string;
  incident_location?: string;
  province?: string;
  district?: string;
  sector?: string;
  worker?: {
    first_name?: string;
    last_name?: string;
    phone?: string;
    user?: { name?: string; phone?: string; national_id?: string; profile_photo?: string | null } | null;
  } | null;
  employer?: {
    user?: { name?: string; phone?: string; profile_photo?: string | null } | null;
  } | null;
  reporter?: {
    name?: string;
    phone?: string;
    profile_photo?: string | null;
  } | null;
  geo?: {
    latitude: number;
    longitude: number;
    source: string;
    label: string;
    province?: string;
    district?: string;
    sector?: string;
  } | null;
}

const getMediaUrl = (path?: string | null): string => {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://") || path.startsWith("data:")) {
    return path;
  }
  const baseUrl = "http://localhost:5000";
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return `${baseUrl}${cleanPath}`;
};

const getInitials = (name?: string): string => {
  if (!name || name === "—") return "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

interface IncidentGeoMapProps {
  incidents: GeoIncident[];
  onSelectIncident?: (incidentId: number) => void;
}

const DISTRICT_COORDS: Record<string, { lat: number; lng: number; province: string }> = {
  // Kigali City
  gasabo: { lat: -1.9167, lng: 30.1167, province: "Kigali City" },
  kicukiro: { lat: -1.9833, lng: 30.1000, province: "Kigali City" },
  nyarugenge: { lat: -1.9536, lng: 30.0606, province: "Kigali City" },

  // Northern Province
  burera: { lat: -1.4667, lng: 29.8333, province: "Northern Province" },
  gakenke: { lat: -1.7000, lng: 29.7833, province: "Northern Province" },
  gicumbi: { lat: -1.6167, lng: 30.1167, province: "Northern Province" },
  musanze: { lat: -1.4998, lng: 29.6350, province: "Northern Province" },
  rulindo: { lat: -1.7333, lng: 30.0000, province: "Northern Province" },

  // Southern Province
  gisagara: { lat: -2.6167, lng: 29.8333, province: "Southern Province" },
  huye: { lat: -2.5967, lng: 29.7394, province: "Southern Province" },
  kamonyi: { lat: -1.9967, lng: 29.9706, province: "Southern Province" },
  muhanga: { lat: -2.0833, lng: 29.7500, province: "Southern Province" },
  nyamagabe: { lat: -2.4667, lng: 29.4667, province: "Southern Province" },
  nyanza: { lat: -2.3500, lng: 29.7500, province: "Southern Province" },
  nyaruguru: { lat: -2.7000, lng: 29.5333, province: "Southern Province" },
  ruhango: { lat: -2.2167, lng: 29.7833, province: "Southern Province" },

  // Eastern Province
  bugesera: { lat: -2.2167, lng: 30.2500, province: "Eastern Province" },
  gatsibo: { lat: -1.6000, lng: 30.4500, province: "Eastern Province" },
  kayonza: { lat: -1.9333, lng: 30.5667, province: "Eastern Province" },
  kirehe: { lat: -2.2667, lng: 30.6500, province: "Eastern Province" },
  ngoma: { lat: -2.1833, lng: 30.5333, province: "Eastern Province" },
  nyagatare: { lat: -1.3000, lng: 30.3333, province: "Eastern Province" },
  rwamagana: { lat: -1.9500, lng: 30.4333, province: "Eastern Province" },

  // Western Province
  karongi: { lat: -2.1500, lng: 29.3500, province: "Western Province" },
  ngororero: { lat: -1.8667, lng: 29.6167, province: "Western Province" },
  nyabihu: { lat: -1.6500, lng: 29.5000, province: "Western Province" },
  nyamasheke: { lat: -2.3833, lng: 29.1333, province: "Western Province" },
  rubavu: { lat: -1.6761, lng: 29.2667, province: "Western Province" },
  rusizi: { lat: -2.4833, lng: 28.9000, province: "Western Province" },
  rutsiro: { lat: -1.9333, lng: 29.3167, province: "Western Province" },
};

const PROVINCE_COORDS: Record<string, { lat: number; lng: number }> = {
  "kigali city": { lat: -1.9441, lng: 30.0619 },
  "kigali": { lat: -1.9441, lng: 30.0619 },
  "northern province": { lat: -1.5500, lng: 29.8000 },
  "northern": { lat: -1.5500, lng: 29.8000 },
  "southern province": { lat: -2.3000, lng: 29.7000 },
  "southern": { lat: -2.3000, lng: 29.7000 },
  "eastern province": { lat: -1.9500, lng: 30.4300 },
  "eastern": { lat: -1.9500, lng: 30.4300 },
  "western province": { lat: -2.1000, lng: 29.3000 },
  "western": { lat: -2.1000, lng: 29.3000 },
};

const SECTOR_COORDS: Record<string, { lat: number; lng: number }> = {
  // Gasabo sectors
  remera: { lat: -1.9610, lng: 30.1127 },
  kimironko: { lat: -1.9482, lng: 30.1265 },
  kacyiru: { lat: -1.9324, lng: 30.0827 },
  gisozi: { lat: -1.9211, lng: 30.0682 },
  kinyinya: { lat: -1.9123, lng: 30.0984 },
  ndera: { lat: -1.9567, lng: 30.1742 },
  rusororo: { lat: -1.9654, lng: 30.2081 },
  bumbogo: { lat: -1.8974, lng: 30.1652 },
  gikomero: { lat: -1.8654, lng: 30.1983 },
  jabana: { lat: -1.8741, lng: 30.0512 },
  jali: { lat: -1.8512, lng: 30.0211 },
  nduba: { lat: -1.8421, lng: 30.0912 },
  rutunga: { lat: -1.8021, lng: 30.2215 },
  gatsata: { lat: -1.9312, lng: 30.0521 },
  kimihurura: { lat: -1.9542, lng: 30.0841 },

  // Kicukiro sectors
  kanombe: { lat: -1.9833, lng: 30.1333 },
  kicukiro: { lat: -1.9833, lng: 30.1000 },
  niboye: { lat: -1.9721, lng: 30.0912 },
  gikondo: { lat: -1.9654, lng: 30.0782 },
  gatenga: { lat: -1.9812, lng: 30.0845 },
  kagarama: { lat: -1.9892, lng: 30.1054 },

  // Nyarugenge sectors
  nyarugenge: { lat: -1.9536, lng: 30.0606 },
  nyamirambo: { lat: -1.9821, lng: 30.0512 },
  kigali: { lat: -1.9441, lng: 30.0619 },
  muhima: { lat: -1.9421, lng: 30.0582 },
  kimisagara: { lat: -1.9562, lng: 30.0432 },
  rwezamenyo: { lat: -1.9682, lng: 30.0541 },
};

function resolveIncidentGeo(incident: GeoIncident, supervisorDistrict?: string | null) {
  if (incident.geo?.latitude && incident.geo?.longitude) {
    return incident.geo;
  }
  const textToSearch = `${incident.sector || ""} ${incident.district || ""} ${incident.province || ""} ${incident.incident_location || ""}`.toLowerCase();
  
  // 1. Try matching sector first for accurate local plotting
  for (const [secName, coords] of Object.entries(SECTOR_COORDS)) {
    if (textToSearch.includes(secName)) {
      const offsetLat = (((Number(incident.id) || 1) * 17) % 100 - 50) * 0.0002;
      const offsetLng = (((Number(incident.id) || 1) * 31) % 100 - 50) * 0.0002;
      const cleanSec = secName.charAt(0).toUpperCase() + secName.slice(1);
      return {
        latitude: coords.lat + offsetLat,
        longitude: coords.lng + offsetLng,
        source: "Sector Resolved",
        label: incident.incident_location || `${cleanSec} Sector, ${incident.district || supervisorDistrict || "Gasabo"}`,
        district: incident.district || supervisorDistrict || "Gasabo",
        sector: cleanSec,
      };
    }
  }

  // 2. Try matching district
  for (const [distName, info] of Object.entries(DISTRICT_COORDS)) {
    if (textToSearch.includes(distName)) {
      const offsetLat = (((Number(incident.id) || 1) * 17) % 100 - 50) * 0.0003;
      const offsetLng = (((Number(incident.id) || 1) * 31) % 100 - 50) * 0.0003;
      return {
        latitude: info.lat + offsetLat,
        longitude: info.lng + offsetLng,
        source: "District Resolved",
        label: incident.incident_location || `${distName.charAt(0).toUpperCase() + distName.slice(1)} District`,
        district: distName.charAt(0).toUpperCase() + distName.slice(1),
        sector: incident.sector || undefined,
      };
    }
  }

  // 3. Fallback for supervisor district
  if (supervisorDistrict && DISTRICT_COORDS[supervisorDistrict.toLowerCase()]) {
    const distInfo = DISTRICT_COORDS[supervisorDistrict.toLowerCase()];
    const offsetLat = (((Number(incident.id) || 1) * 23) % 100 - 50) * 0.0004;
    const offsetLng = (((Number(incident.id) || 1) * 41) % 100 - 50) * 0.0004;
    return {
      latitude: distInfo.lat + offsetLat,
      longitude: distInfo.lng + offsetLng,
      source: "District Fallback",
      label: incident.incident_location || `${supervisorDistrict} District`,
      district: supervisorDistrict,
      sector: incident.sector || undefined,
    };
  }

  // 4. Default for admin
  const offsetLat = (((Number(incident.id) || 1) * 23) % 100 - 50) * 0.0004;
  const offsetLng = (((Number(incident.id) || 1) * 41) % 100 - 50) * 0.0004;
  return {
    latitude: RWANDA_CENTER.lat + offsetLat,
    longitude: RWANDA_CENTER.lng + offsetLng,
    source: "Rwanda Resolved",
    label: incident.incident_location || "Rwanda",
  };
}

export default function IncidentGeoMap({ incidents, onSelectIncident }: IncidentGeoMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapObj = useRef<google.maps.Map | null>(null);
  const infoWindowRef = useRef<google.maps.InfoWindow | null>(null);
  const markersRef = useRef<any[]>([]);
  const openInfoMapRef = useRef<Record<number, () => void>>({});
  const onSelectIncidentRef = useRef(onSelectIncident);
  onSelectIncidentRef.current = onSelectIncident;

  const { user } = useAuth();
  const isSupervisor = user?.role?.toLowerCase() === "supervisor";
  const supervisorDistrict = user?.district || (isSupervisor ? "Gasabo" : null);

  const [mapReady, setMapReady] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [mapType, setMapType] = useState<"roadmap" | "hybrid">("hybrid");
  const [sidebarSearch, setSidebarSearch] = useState("");
  const [selectedIncidentId, setSelectedIncidentId] = useState<number | null>(null);
  const [showBreakdown, setShowBreakdown] = useState(false);

  const mapCenter = useMemo(() => {
    if (isSupervisor && supervisorDistrict && DISTRICT_COORDS[supervisorDistrict.toLowerCase()]) {
      const d = DISTRICT_COORDS[supervisorDistrict.toLowerCase()];
      return { lat: d.lat, lng: d.lng };
    }
    return RWANDA_CENTER;
  }, [isSupervisor, supervisorDistrict]);

  const defaultZoom = isSupervisor ? 12 : 9;

  const mappedIncidents = useMemo(() => {
    return incidents.map((inc) => ({
      ...inc,
      geo: resolveIncidentGeo(inc, supervisorDistrict),
    }));
  }, [incidents, supervisorDistrict]);

  const mappable = useMemo(
    () => mappedIncidents.filter((i) => i.geo?.latitude && i.geo?.longitude),
    [mappedIncidents]
  );

  const sidebarIncidents = useMemo(() => {
    const q = sidebarSearch.trim().toLowerCase();
    if (!q) return mappable;
    return mappable.filter((inc) => {
      const workerName =
        inc.worker?.user?.name ||
        [inc.worker?.first_name, inc.worker?.last_name].filter(Boolean).join(" ") ||
        "";
      const district = inc.district || inc.geo?.district || "";
      const sector = inc.sector || inc.geo?.sector || "";
      const province = inc.province || inc.geo?.province || "";
      const haystack = `${inc.incident_number} ${inc.incident_type} ${inc.status} ${workerName} ${district} ${sector} ${province}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [mappable, sidebarSearch]);

  const breakdownStats = useMemo(() => {
    const map: Record<string, { count: number; color: string; label: string }> = {};
    mappable.forEach((inc) => {
      if (isSupervisor) {
        const sector = inc.sector || inc.geo?.sector || `${supervisorDistrict} Area`;
        const cleanSector = sector.charAt(0).toUpperCase() + sector.slice(1);
        const color = getSectorColor(cleanSector);
        if (!map[cleanSector]) map[cleanSector] = { count: 0, color, label: cleanSector };
        map[cleanSector].count += 1;
      } else {
        const raw = inc.geo?.province ?? "Unknown";
        const label = normalizeProvince(raw);
        const color = getProvinceColor(raw);
        if (!map[label]) map[label] = { count: 0, color, label };
        map[label].count += 1;
      }
    });
    return Object.values(map).sort((a, b) => b.count - a.count);
  }, [mappable, isSupervisor, supervisorDistrict]);

  const totalMappable = mappable.length;

  // Initialize Google Map once cleanly
  useEffect(() => {
    if (!mapRef.current) return;

    const initMap = () => {
      if (mapObj.current) {
        setMapReady(true);
        return;
      }
      mapObj.current = new window.google.maps.Map(mapRef.current!, {
        center: mapCenter,
        zoom: defaultZoom,
        minZoom: 2,
        mapTypeId: mapType,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false,
        zoomControl: false,
        styles: [
          { featureType: "poi", elementType: "labels", stylers: [{ visibility: "off" }] },
          { featureType: "transit", elementType: "all", stylers: [{ visibility: "off" }] },
        ],
      });
      infoWindowRef.current = new window.google.maps.InfoWindow();
      setMapReady(true);
    };

    if (window.google?.maps) {
      initMap();
      return;
    }

    const existing = document.getElementById("gmaps-script");
    if (existing) {
      existing.addEventListener("load", initMap);
      return () => existing.removeEventListener("load", initMap);
    }

    const script = document.createElement("script");
    script.id = "gmaps-script";
    script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_API_KEY}`;
    script.async = true;
    script.defer = true;
    script.onload = initMap;
    document.head.appendChild(script);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync mapType & center changes cleanly without tearing down map instance
  useEffect(() => {
    if (!mapObj.current) return;
    mapObj.current.setMapTypeId(mapType);
  }, [mapType]);

  // Sync markers whenever filtered incidents change
  useEffect(() => {
    if (!mapReady || !mapObj.current || !window.google?.maps) return;

    class ReporterAvatarOverlay extends window.google.maps.OverlayView {
      private pos: google.maps.LatLng;
      private container: HTMLDivElement;

      constructor(pos: google.maps.LatLng, html: string, map: google.maps.Map, onClick: () => void) {
        super();
        this.pos = pos;
        this.container = document.createElement("div");
        this.container.style.position = "absolute";
        this.container.style.cursor = "pointer";
        this.container.style.zIndex = "10";
        this.container.innerHTML = html;
        this.container.addEventListener("click", (e) => {
          e.stopPropagation();
          onClick();
        });
        this.setMap(map);
      }

      onAdd() {
        const panes = this.getPanes();
        panes?.overlayMouseTarget.appendChild(this.container);
      }

      draw() {
        const projection = this.getProjection();
        if (!projection) return;
        const point = projection.fromLatLngToDivPixel(this.pos);
        if (point) {
          this.container.style.left = `${point.x - 20}px`;
          this.container.style.top = `${point.y - 48}px`;
        }
      }

      onRemove() {
        if (this.container && this.container.parentNode) {
          this.container.parentNode.removeChild(this.container);
        }
      }
    }

    markersRef.current.forEach((m) => m.setMap(null));
    markersRef.current = [];
    openInfoMapRef.current = {};

    const infoWindow = infoWindowRef.current || new window.google.maps.InfoWindow();
    infoWindowRef.current = infoWindow;

    sidebarIncidents.forEach((incident) => {
      const sectorName = incident.sector || incident.geo?.sector || (isSupervisor ? `${supervisorDistrict} Sector` : "");
      const color = isSupervisor ? getSectorColor(sectorName || "Sector") : getProvinceColor(incident.geo?.province);
      const badgeLabel = isSupervisor ? (sectorName || `${supervisorDistrict} District`) : normalizeProvince(incident.geo?.province);
      const workerName =
        incident.worker?.user?.name ||
        [incident.worker?.first_name, incident.worker?.last_name].filter(Boolean).join(" ") ||
        "Worker";
      const workerPhone = incident.worker?.user?.phone || incident.worker?.phone || null;
      const workerPhoto = incident.worker?.user?.profile_photo || null;
      const workerPhotoUrl = getMediaUrl(workerPhoto);
      const workerInitials = getInitials(workerName);

      const reporterName = incident.employer?.user?.name || incident.reporter?.name || "—";
      const reporterPhone = incident.employer?.user?.phone || incident.reporter?.phone || null;
      const isReporterWorker =
        (incident.reporter as any)?.id &&
        (incident.worker?.user as any)?.id &&
        String((incident.reporter as any).id) === String((incident.worker?.user as any).id);
      const reporterPhoto = incident.employer?.user
        ? incident.employer.user.profile_photo
        : isReporterWorker
          ? null
          : incident.reporter?.profile_photo || null;
      const reporterPhotoUrl = getMediaUrl(reporterPhoto);
      const reporterInitials = getInitials(reporterName);

      const pos = new window.google.maps.LatLng(incident.geo!.latitude, incident.geo!.longitude);

      const markerHtml = `
        <div style="display:flex;flex-direction:column;align-items:center;transition:transform 0.2s ease;filter:drop-shadow(0 3px 6px rgba(0,0,0,0.45));" onmouseover="this.style.transform='scale(1.15)';" onmouseout="this.style.transform='scale(1)';">
          <div style="width:40px;height:40px;border-radius:50%;border:3px solid ${color};background:#ffffff;overflow:hidden;display:flex;align-items:center;justify-content:center;box-sizing:border-box;">
            ${
              reporterPhotoUrl
                ? `<img src="${reporterPhotoUrl}" alt="${reporterName}" style="width:100%;height:100%;object-fit:cover;" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';" /><div style="display:none;width:100%;height:100%;align-items:center;justify-content:center;background:${color}22;color:${color};font-weight:700;font-size:12px;font-family:sans-serif;">${reporterInitials}</div>`
                : `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:${color}22;color:${color};font-weight:700;font-size:12px;font-family:sans-serif;">${reporterInitials}</div>`
            }
          </div>
          <div style="width:0;height:0;border-left:6px solid transparent;border-right:6px solid transparent;border-top:7px solid ${color};margin-top:-1px;"></div>
        </div>
      `;

      const openInfo = () => {
        setSelectedIncidentId(incident.id);
        mapObj.current?.panTo(pos);
        if ((mapObj.current?.getZoom() ?? 0) < 12) {
          mapObj.current?.setZoom(13);
        }
        const actionBtnId = `inc-map-view-${incident.id}`;
        infoWindow.setPosition(pos);
        infoWindow.setContent(`
          <div style="font-family:system-ui,sans-serif;padding:6px 2px;min-width:245px">
            <div style="font-weight:700;font-size:12px;color:#0f172a;margin-bottom:6px;padding-bottom:5px;border-bottom:1px solid #e2e8f0;display:flex;justify-content:space-between;align-items:center;gap:8px">
              <span>${incident.incident_number}</span>
              <span style="background:${color}18;color:${color};font-size:9px;font-weight:700;padding:2px 6px;border-radius:99px">${badgeLabel}</span>
            </div>
            <div style="display:grid;gap:6px">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <span style="color:#64748b;font-size:10px">Type</span>
                <span style="font-weight:600;color:#1e293b;font-size:10px;text-transform:capitalize">${incident.incident_type.replace(/_/g, " ")}</span>
              </div>
              <div style="display:flex;justify-content:space-between;align-items:center">
                <span style="color:#64748b;font-size:10px">Status</span>
                <span style="font-weight:600;color:#1e293b;font-size:10px;text-transform:capitalize">${incident.status.replace(/_/g, " ")}</span>
              </div>
              <div style="display:flex;justify-content:space-between;align-items:flex-start">
                <span style="color:#64748b;font-size:10px">Worker</span>
                <div style="display:flex;align-items:center;gap:6px">
                  <div style="width:22px;height:22px;border-radius:50%;background:#e2e8f0;overflow:hidden;flex-shrink:0;display:flex;align-items:center;justify-content:center;font-size:9px;font-weight:700;color:#334155;">
                    ${workerPhotoUrl ? `<img src="${workerPhotoUrl}" style="width:100%;height:100%;object-fit:cover;" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';" /><span style="display:none">${workerInitials}</span>` : workerInitials}
                  </div>
                  <div style="text-align:right">
                    <div style="font-weight:600;color:#1e293b;font-size:10px">${workerName}</div>
                    ${workerPhone ? `<div style="font-size:9px;color:#2563eb;font-weight:600">${workerPhone}</div>` : ""}
                  </div>
                </div>
              </div>
              <div style="display:flex;justify-content:space-between;align-items:flex-start">
                <span style="color:#64748b;font-size:10px">Reported By</span>
                <div style="display:flex;align-items:center;gap:6px">
                  <div style="width:22px;height:22px;border-radius:50%;background:#e2e8f0;overflow:hidden;flex-shrink:0;display:flex;align-items:center;justify-content:center;font-size:9px;font-weight:700;color:#334155;">
                    ${reporterPhotoUrl ? `<img src="${reporterPhotoUrl}" style="width:100%;height:100%;object-fit:cover;" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';" /><span style="display:none">${reporterInitials}</span>` : reporterInitials}
                  </div>
                  <div style="text-align:right">
                    <div style="font-weight:600;color:#1e293b;font-size:10px">${reporterName}</div>
                    ${reporterPhone ? `<div style="font-size:9px;color:#2563eb;font-weight:600">${reporterPhone}</div>` : ""}
                  </div>
                </div>
              </div>
              ${(incident.sector || incident.geo?.sector) ? `
              <div style="display:flex;justify-content:space-between;align-items:center">
                <span style="color:#64748b;font-size:10px">Sector</span>
                <span style="font-weight:600;color:#1e293b;font-size:10px">${incident.sector || incident.geo?.sector}</span>
              </div>` : ""}
              ${(supervisorDistrict || incident.geo?.district) ? `
              <div style="display:flex;justify-content:space-between;align-items:center">
                <span style="color:#64748b;font-size:10px">District</span>
                <span style="font-weight:600;color:#1e293b;font-size:10px">${supervisorDistrict || incident.geo?.district}</span>
              </div>` : ""}
              <div style="display:flex;justify-content:space-between;align-items:center;margin-top:2px;padding-top:4px;border-top:1px solid #f1f5f9">
                <span style="color:#64748b;font-size:10px">Location</span>
                <span style="font-weight:600;color:#1e293b;font-size:10px">${incident.geo!.label}</span>
              </div>
              ${onSelectIncidentRef.current ? `
              <button id="${actionBtnId}" style="margin-top:4px;width:100%;background:#1a73e8;color:#ffffff;border:none;border-radius:6px;padding:6px 10px;font-size:11px;font-weight:600;cursor:pointer;">
                View Incident Details
              </button>` : ""}
            </div>
          </div>
        `);
        infoWindow.open(mapObj.current);
        if (onSelectIncidentRef.current) {
          window.google.maps.event.addListenerOnce(infoWindow, "domready", () => {
            const btn = document.getElementById(actionBtnId);
            if (btn) {
              btn.onclick = () => onSelectIncidentRef.current?.(incident.id);
            }
          });
        }
      };

      openInfoMapRef.current[incident.id] = openInfo;
      const overlay = new ReporterAvatarOverlay(pos, markerHtml, mapObj.current!, openInfo);
      markersRef.current.push(overlay);
    });
  }, [mapReady, sidebarIncidents, isSupervisor, supervisorDistrict]);

  useEffect(() => {
    if (!mapObj.current || !window.google?.maps?.event) return;
    const timer = setTimeout(() => {
      window.google.maps.event.trigger(mapObj.current!, "resize");
    }, 180);
    return () => clearTimeout(timer);
  }, [expanded]);

  const handleSelectSidebarIncident = useCallback((incident: GeoIncident) => {
    setSelectedIncidentId(incident.id);
    const opener = openInfoMapRef.current[incident.id];
    if (opener) opener();
  }, []);

  const zoomIn = () => mapObj.current?.setZoom((mapObj.current?.getZoom() ?? defaultZoom) + 1);
  const zoomOut = () => mapObj.current?.setZoom((mapObj.current?.getZoom() ?? defaultZoom) - 1);
  const resetView = () => {
    setSelectedIncidentId(null);
    infoWindowRef.current?.close();
    mapObj.current?.setCenter(mapCenter);
    mapObj.current?.setZoom(defaultZoom);
  };

  return (
    <div
      className={
        expanded
          ? "fixed inset-3 z-50 rounded-2xl border border-slate-200 bg-[#f8fafc] shadow-2xl flex flex-col overflow-hidden"
          : "w-full rounded-2xl border border-slate-200 bg-[#f8fafc] overflow-hidden flex flex-col"
      }
      style={!expanded ? { height: "560px" } : undefined}
    >
      {/* Top Locations Hub Header Bar */}
      <div className="px-4 py-2.5 bg-white border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-6 h-6 rounded-full bg-[#e8f0fe] text-[#1a73e8] flex items-center justify-center shrink-0">
            <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M12 21s-6-5.3-6-10a6 6 0 1 1 12 0c0 4.7-6 10-6 10z" />
              <circle cx="12" cy="11" r="2.2" fill="currentColor" stroke="none" />
            </svg>
          </div>
          <h3 className="text-[13px] font-semibold text-slate-900 truncate">
            {isSupervisor ? "District Incident Locations Hub" : "Ekaze Incident Locations Hub"}
          </h3>
          <span className="hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#f1f5f9] text-slate-600 text-[11px] font-medium whitespace-nowrap">
            {incidents.length} Incidents &bull; {totalMappable} Plotted &bull; {breakdownStats.length}{" "}
            {isSupervisor ? "Sectors" : "Provinces"}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowBreakdown((v) => !v)}
            className={`px-2.5 py-1 rounded-full text-[11px] font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              showBreakdown
                ? "bg-[#e8f0fe] text-[#1a73e8]"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
            }`}
          >
            <BarChart3 className="w-3 h-3" />
            <span>{isSupervisor ? "Sectors" : "Provinces"}</span>
          </button>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            title={expanded ? "Exit Fullscreen" : "Expand Map"}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            {expanded ? <X className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Main Split Content: Left Sidebar + Right Satellite/Road Map */}
      <div className="flex-1 flex flex-col md:flex-row gap-2.5 p-2.5 bg-[#f8fafc] min-h-0">
        {/* Left Sidebar Panel — matching reference typography, spacing, and sizing */}
        <aside className="w-full md:w-[300px] shrink-0 bg-white rounded-2xl border border-slate-200/80 p-3 flex flex-col min-h-[220px] max-h-[240px] md:max-h-full overflow-hidden">
          {/* Featured Live Incident Map Banner Card */}
          <button
            type="button"
            onClick={resetView}
            className="w-full text-left rounded-xl bg-[#e8f0fe] hover:bg-[#dce8fc] transition-colors p-3 mb-2.5 flex items-center gap-3 cursor-pointer shrink-0"
          >
            <div className="w-9 h-9 rounded-full bg-white shadow-xs flex items-center justify-center shrink-0 text-[#1a73e8]">
              <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none">
                <circle cx="12" cy="12" r="9" stroke="#1a73e8" strokeWidth="1.8" opacity="0.25" />
                <path
                  d="M12 6.5a4 4 0 0 0-4 4c0 2.9 4 7 4 7s4-4.1 4-7a4 4 0 0 0-4-4Z"
                  fill="#1a73e8"
                />
                <circle cx="12" cy="10.5" r="1.4" fill="#ffffff" />
              </svg>
            </div>
            <div className="min-w-0">
              <div className="text-[13px] font-semibold text-slate-900 leading-snug truncate">
                {isSupervisor ? "Live District Incident Map" : "Live Incident Map"}
              </div>
              <div className="text-[11px] text-slate-600 leading-tight mt-0.5 truncate">
                {incidents.length} incidents &bull; {totalMappable} mapped ({breakdownStats.length}{" "}
                {isSupervisor ? "sectors" : "provinces"})
              </div>
            </div>
          </button>

          {/* Sidebar Inline Search */}
          <div className="flex items-center gap-2 px-2 py-1.5 mb-2 border-b border-slate-100 shrink-0">
            <Search className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <input
              type="text"
              value={sidebarSearch}
              onChange={(e) => setSidebarSearch(e.target.value)}
              placeholder="Search"
              className="w-full bg-transparent text-[13px] text-slate-800 placeholder:text-slate-500 outline-none"
            />
            {sidebarSearch && (
              <button
                type="button"
                onClick={() => setSidebarSearch("")}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Scrollable Incident Location Cards */}
          <div className="flex-1 overflow-y-auto pr-1 space-y-1">
            {sidebarIncidents.length === 0 ? (
              <div className="py-10 px-3 text-center">
                <p className="text-[12px] font-medium text-slate-600">No mapped incidents found</p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Incidents with province, district, or sector appear here.
                </p>
              </div>
            ) : (
              sidebarIncidents.map((inc) => {
                const isSelected = selectedIncidentId === inc.id;
                const workerName =
                  inc.worker?.user?.name ||
                  [inc.worker?.first_name, inc.worker?.last_name].filter(Boolean).join(" ") ||
                  inc.incident_number;
                const districtLabel = inc.district || inc.geo?.district || inc.geo?.label || "Rwanda";
                const sectorLabel = inc.sector || inc.geo?.sector || "";
                const locationLine = sectorLabel ? `${districtLabel}, ${sectorLabel}` : districtLabel;
                const typeLabel = inc.incident_type.replace(/_/g, " ");
                const statusLabel = inc.status.replace(/_/g, " ");
                const provinceLabel = inc.geo?.province ? normalizeProvince(inc.geo.province) : "";

                return (
                  <button
                    key={inc.id}
                    type="button"
                    onClick={() => handleSelectSidebarIncident(inc)}
                    className={`w-full text-left px-2.5 py-2.5 rounded-xl transition-colors flex items-start gap-3 cursor-pointer ${
                      isSelected ? "bg-[#eef2f7]" : "bg-white hover:bg-slate-50"
                    }`}
                  >
                    <div className="w-8 h-8 rounded-lg border border-slate-200 bg-white flex items-center justify-center shrink-0 mt-0.5 text-slate-600">
                      <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none">
                        <rect x="4" y="4" width="16" height="16" rx="3.2" stroke="currentColor" strokeWidth="1.9" />
                        <path d="M4.5 16h15" stroke="currentColor" strokeWidth="1.8" />
                        <path
                          fill="currentColor"
                          fillRule="evenodd"
                          clipRule="evenodd"
                          d="M11.1 7.6Q12 6.1 12.9 7.6L15.3 11.8Q16.1 13.1 14.5 13.1H9.5Q7.9 13.1 8.7 11.8ZM10.8 10.1H13.2L12 12Z"
                        />
                      </svg>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[13px] font-medium text-slate-900 truncate leading-snug">
                        {workerName}
                      </div>
                      <div className="text-[11.5px] text-slate-500 truncate leading-tight mt-0.5">
                        {locationLine}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate leading-tight mt-0.5 capitalize">
                        {typeLabel} &bull; {statusLabel}
                        {provinceLabel ? ` \u2022 ${provinceLabel}` : ""}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Right Map Viewport */}
        <div className="flex-1 relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 min-h-[320px]">
          <div ref={mapRef} style={{ width: "100%", height: "100%" }} />

          {/* Optional Floating Province/Sector Breakdown Overlay */}
          {showBreakdown && (
            <div className="absolute top-3 left-3 z-20 w-56 rounded-xl bg-white/95 backdrop-blur-sm border border-slate-200 shadow-lg p-3 space-y-2">
              <div className="flex items-center justify-between pb-1.5 border-b border-slate-100">
                <span className="text-[12px] font-semibold text-slate-900">
                  {isSupervisor ? "Sector Breakdown" : "Province Breakdown"}
                </span>
                <button
                  type="button"
                  onClick={() => setShowBreakdown(false)}
                  className="text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {breakdownStats.length > 0 ? (
                  breakdownStats.map(({ label, color, count }) => {
                    const pct = totalMappable > 0 ? Math.round((count / totalMappable) * 100) : 0;
                    return (
                      <div key={label} className="space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="w-2 h-2 rounded-full shrink-0" style={{ background: color }} />
                            <span className="text-slate-700 font-medium truncate">{label}</span>
                          </div>
                          <span className="font-semibold text-slate-900 shrink-0">{count} ({pct}%)</span>
                        </div>
                        <div className="w-full h-1 bg-slate-100 rounded-full overflow-hidden">
                          <div className="h-full rounded-full" style={{ width: `${pct}%`, background: color }} />
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <p className="text-[11px] text-slate-500">No mapped incidents</p>
                )}
              </div>
            </div>
          )}

          {/* Top-Right Controls: Expand + Map/Satellite Toggle */}
          <div className="absolute top-3 right-3 z-10 flex flex-col items-end gap-2">
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              title={expanded ? "Collapse Map" : "Fullscreen Map"}
              className="w-8 h-8 rounded-md bg-white shadow-md border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              {expanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
            <div className="bg-white rounded-md shadow-md border border-slate-200 overflow-hidden flex text-[12px]">
              <button
                type="button"
                onClick={() => setMapType("roadmap")}
                className={`px-3 py-1.5 transition-colors cursor-pointer ${
                  mapType === "roadmap"
                    ? "bg-white text-slate-900 font-semibold"
                    : "bg-slate-50 text-slate-500 hover:text-slate-800 font-normal"
                }`}
              >
                Map
              </button>
              <button
                type="button"
                onClick={() => setMapType("hybrid")}
                className={`px-3 py-1.5 border-l border-slate-200 transition-colors cursor-pointer ${
                  mapType === "hybrid"
                    ? "bg-white text-slate-900 font-semibold"
                    : "bg-slate-50 text-slate-500 hover:text-slate-800 font-normal"
                }`}
              >
                Satellite
              </button>
            </div>
          </div>

          {/* Bottom-Left Attribution Pill */}
          <div className="absolute bottom-3 left-3 z-10 bg-white/95 px-2.5 py-1 rounded-md shadow-sm border border-slate-200/80 flex items-center gap-1.5 text-[11px] font-medium text-slate-600 pointer-events-none">
            <span>Powered by</span>
            <img src={logo} alt="Ekaze" className="h-3.5 w-auto object-contain" />
            <span className="font-semibold text-slate-900">Ekaze</span>
          </div>

          {/* Bottom-Right Recenter & Zoom Controls */}
          <div className="absolute bottom-5 right-3 z-10 flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={resetView}
              title="Reset Rwanda View"
              className="w-8 h-8 rounded-full bg-white shadow-md border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <LocateFixed className="w-4 h-4" />
            </button>
            <div className="bg-white rounded-lg shadow-md border border-slate-200 flex flex-col overflow-hidden">
              <button
                type="button"
                onClick={zoomIn}
                title="Zoom In"
                className="w-8 h-8 flex items-center justify-center text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={zoomOut}
                title="Zoom Out"
                className="w-8 h-8 border-t border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Zero coordinates notice */}
      {totalMappable === 0 && (
        <div className="px-4 py-2 bg-orange-50 border-t border-orange-200 flex items-center gap-2 shrink-0">
          <AlertTriangle className="w-3.5 h-3.5 text-orange-600 shrink-0" />
          <p className="text-[11px] text-orange-700">
            {isSupervisor
              ? `No district incidents have location coordinates. Make sure sector is set when creating incidents in ${supervisorDistrict || "the"} district.`
              : "No incidents have location coordinates. Make sure province, district, or sector is set when creating incidents."}
          </p>
        </div>
      )}
    </div>
  );
}