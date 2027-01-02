"use client";

import "leaflet/dist/leaflet.css";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type {
  LatLngExpression,
  LayerGroup,
  Map as LeafletMap,
  Marker,
  Polygon,
  TileLayer,
} from "leaflet";
import {
  Compass,
  Crosshair,
  Loader2,
  MapPin,
  Pentagon,
  Search,
  Sun,
  Sunrise,
  Sunset,
  Trash2,
  Undo2,
} from "lucide-react";
import {
  computePolygonAreaSqm,
  computeSolarPosition,
  computeSunPathForDate,
  dateToDayOfYear,
  directionLabelTh,
  estimateMaxPanelsFromRoofArea,
  estimateRoofOrientationSummary,
  formatLocalHourTh,
  getThaiProvinceCoordinates,
  THAI_PROVINCE_COORDS,
  type GeoCoord,
  type SunPathPoint,
} from "@thai-energy-planner/calculation-engine";
import { cn } from "@/lib/utils";

type MapMode = "pin" | "polygon";
type BaseLayerId = "satellite" | "street";
type SeasonKey = "summer" | "equinox" | "winter";

type NominatimResult = {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
};

const PROVINCE_NAMES = Object.keys(THAI_PROVINCE_COORDS);

const QUICK_DIRECTIONS: Array<{ deg: number; label: string; tag?: string }> = [
  { deg: 180, label: "ใต้", tag: "แนะนำ" },
  { deg: 135, label: "ตอ.เฉียงใต้" },
  { deg: 225, label: "ตต.เฉียงใต้" },
  { deg: 90, label: "ตะวันออก" },
  { deg: 270, label: "ตะวันตก" },
  { deg: 45, label: "ตอ.เฉียงเหนือ" },
  { deg: 315, label: "ตต.เฉียงเหนือ" },
  { deg: 0, label: "เหนือ" },
];

const QUICK_TILTS: Array<{ deg: number; label: string }> = [
  { deg: 5, label: "5° เมทัลชีท" },
  { deg: 12, label: "12° ปั้นหยา" },
  { deg: 20, label: "20° ซีแพค" },
  { deg: 30, label: "30° ชัน" },
];

const SEASON_META: Record<
  SeasonKey,
  { dayOfYear: number; label: string; color: string }
> = {
  summer: { dayOfYear: 172, label: "ฤดูร้อน (21 มิ.ย.)", color: "#f59e0b" },
  equinox: { dayOfYear: 80, label: "เฉลี่ย (มี.ค./ก.ย.)", color: "#38bdf8" },
  winter: { dayOfYear: 355, label: "ฤดูหนาว (21 ธ.ค.)", color: "#a78bfa" },
};

const DEFAULT_FALLBACK_COORD: GeoCoord = { lat: 13.7563, lon: 100.5018 };

export function SolarRoofMapPicker({
  province,
  latitude,
  longitude,
  roofAzimuth,
  roofTilt,
  roofAreaSqm,
  onProvinceChange,
  onCoordsChange,
  onRoofAzimuthChange,
  onRoofTiltChange,
  onRoofAreaChange,
  onApplyRecommendedSize,
}: {
  province: string;
  latitude?: number | undefined;
  longitude?: number | undefined;
  roofAzimuth: number;
  roofTilt: number;
  roofAreaSqm: number;
  onProvinceChange: (province: string) => void;
  onCoordsChange: (lat: number, lon: number) => void;
  onRoofAzimuthChange: (deg: number) => void;
  onRoofTiltChange: (deg: number) => void;
  onRoofAreaChange: (sqm: number) => void;
  onApplyRecommendedSize?: ((kwp: number) => void) | undefined;
}) {
  const initialCoords = useMemo<GeoCoord>(() => {
    if (
      latitude !== undefined &&
      longitude !== undefined &&
      Number.isFinite(latitude) &&
      Number.isFinite(longitude)
    ) {
      return { lat: latitude, lon: longitude };
    }
    const p = getThaiProvinceCoordinates(province);
    return { lat: p.lat, lon: p.lon };
  }, [latitude, longitude, province]);

  const [mapMode, setMapMode] = useState<MapMode>("pin");
  const [baseLayer, setBaseLayer] = useState<BaseLayerId>("satellite");
  const [previewHour, setPreviewHour] = useState<number>(12.5);
  const [polygonPoints, setPolygonPoints] = useState<GeoCoord[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<NominatimResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [overlayCenter, setOverlayCenter] = useState<{
    x: number;
    y: number;
    width: number;
    height: number;
  }>({ x: 320, y: 210, width: 640, height: 420 });

  const hasExactCoords =
    latitude !== undefined &&
    longitude !== undefined &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const leafletRef = useRef<typeof import("leaflet") | null>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const markerRef = useRef<Marker | null>(null);
  const tileLayerRef = useRef<TileLayer | null>(null);
  const polygonRef = useRef<Polygon | null>(null);
  const vertexLayerRef = useRef<LayerGroup | null>(null);

  const mapModeRef = useRef<MapMode>(mapMode);
  mapModeRef.current = mapMode;
  const activeCoordsRef = useRef<GeoCoord>(initialCoords);
  activeCoordsRef.current = initialCoords;
  const onCoordsChangeRef = useRef(onCoordsChange);
  onCoordsChangeRef.current = onCoordsChange;
  const onRoofAreaChangeRef = useRef(onRoofAreaChange);
  onRoofAreaChangeRef.current = onRoofAreaChange;

  const updateOverlayPosition = useCallback(() => {
    const map = mapRef.current;
    const container = mapContainerRef.current;
    if (!map || !container) return;
    try {
      const pane = map.getPane("mapPane");
      if (!pane || !container.isConnected) return;
      const c = activeCoordsRef.current;
      const pt = map.latLngToContainerPoint([c.lat, c.lon]);
      const rect = container.getBoundingClientRect();
      setOverlayCenter({
        x: pt.x,
        y: pt.y,
        width: Math.max(200, rect.width),
        height: Math.max(200, rect.height),
      });
    } catch {
      // Ignore transient calls while Leaflet is tearing down
    }
  }, []);

  const flyToCoord = useCallback(
    (lat: number, lon: number, zoom = 18) => {
      const map = mapRef.current;
      if (!map) return;
      try {
        map.flyTo([lat, lon], zoom, { duration: 0.7 });
        if (markerRef.current) {
          markerRef.current.setLatLng([lat, lon]);
        }
      } catch {
        // Ignore transient map transition errors
      }
    },
    [],
  );

  // Initialize Leaflet map lazily on client
  useEffect(() => {
    let cancelled = false;
    let resizeTimer: number | undefined;
    const container = mapContainerRef.current;
    if (!container) return;

    void (async () => {
      const L = await import("leaflet");
      if (cancelled || !mapContainerRef.current) return;
      leafletRef.current = L;

      const start = activeCoordsRef.current ?? DEFAULT_FALLBACK_COORD;
      const startZoom = hasExactCoords ? 18 : 13;

      const map = L.map(mapContainerRef.current, {
        center: [start.lat, start.lon],
        zoom: startZoom,
        maxZoom: 20,
        zoomControl: true,
        attributionControl: true,
      });
      mapRef.current = map;

      const satLayer = L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
        {
          attribution: "Esri World Imagery",
          maxNativeZoom: 19,
          maxZoom: 20,
        },
      ).addTo(map);
      tileLayerRef.current = satLayer;

      const pinIcon = L.divIcon({
        className: "kidngai-roof-pin",
        html: `<div style="width:20px;height:20px;border-radius:9999px;background:#F17837;border:3px solid #fff;box-shadow:0 4px 12px rgba(0,0,0,0.45);"></div>`,
        iconSize: [20, 20],
        iconAnchor: [10, 10],
      });

      const marker = L.marker([start.lat, start.lon], {
        draggable: true,
        icon: pinIcon,
      }).addTo(map);
      markerRef.current = marker;

      marker.on("dragend", () => {
        const pos = marker.getLatLng();
        const lat = Number(pos.lat.toFixed(6));
        const lon = Number(pos.lng.toFixed(6));
        activeCoordsRef.current = { lat, lon };
        onCoordsChangeRef.current(lat, lon);
        setStatusMessage("อัปเดตพิกัดหลังคาแล้ว พร้อมดึงข้อมูลแดดดาวเทียม PVGIS");
        updateOverlayPosition();
      });

      vertexLayerRef.current = L.layerGroup().addTo(map);

      map.on("click", (event) => {
        const lat = Number(event.latlng.lat.toFixed(6));
        const lon = Number(event.latlng.lng.toFixed(6));
        if (mapModeRef.current === "pin") {
          marker.setLatLng([lat, lon]);
          activeCoordsRef.current = { lat, lon };
          onCoordsChangeRef.current(lat, lon);
          setStatusMessage("ปักหมุดหลังคาแล้ว พร้อมดึงข้อมูลแดดดาวเทียม PVGIS");
          updateOverlayPosition();
        } else {
          setPolygonPoints((prev) => [...prev, { lat, lon }]);
        }
      });

      map.on("move zoom resize moveend zoomend", updateOverlayPosition);
      setMapReady(true);
      resizeTimer = window.setTimeout(() => {
        if (cancelled || mapRef.current !== map) return;
        try {
          map.invalidateSize();
          updateOverlayPosition();
        } catch {
          // Ignore if map unmounted before timer fired
        }
      }, 150);
    })();

    return () => {
      cancelled = true;
      if (resizeTimer !== undefined) {
        window.clearTimeout(resizeTimer);
      }
      const map = mapRef.current;
      mapRef.current = null;
      markerRef.current = null;
      tileLayerRef.current = null;
      polygonRef.current = null;
      vertexLayerRef.current = null;
      if (map) {
        try {
          map.off();
          map.remove();
        } catch {
          // Ignore Leaflet cleanup errors
        }
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Switch tile base layer
  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    if (!L || !map || !mapReady) return;
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    const url =
      baseLayer === "satellite"
        ? "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
        : "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
    const attribution =
      baseLayer === "satellite" ? "Esri World Imagery" : "© OpenStreetMap";
    tileLayerRef.current = L.tileLayer(url, {
      attribution,
      maxNativeZoom: 19,
      maxZoom: 20,
    }).addTo(map);
  }, [baseLayer, mapReady]);

  // Sync marker position when coordinates update externally
  useEffect(() => {
    if (!mapReady || !markerRef.current) return;
    markerRef.current.setLatLng([initialCoords.lat, initialCoords.lon]);
    updateOverlayPosition();
  }, [initialCoords.lat, initialCoords.lon, mapReady, updateOverlayPosition]);

  // Draw roof measurement polygon & compute geodesic area
  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    const vertices = vertexLayerRef.current;
    if (!L || !map || !vertices) return;

    vertices.clearLayers();
    if (polygonRef.current) {
      map.removeLayer(polygonRef.current);
      polygonRef.current = null;
    }

    polygonPoints.forEach((pt, idx) => {
      L.circleMarker([pt.lat, pt.lon], {
        radius: 5,
        color: "#ffffff",
        weight: 2,
        fillColor: idx === 0 ? "#10b981" : "#F17837",
        fillOpacity: 1,
      }).addTo(vertices);
    });

    if (polygonPoints.length >= 2) {
      const latLngs: LatLngExpression[] = polygonPoints.map((p) => [
        p.lat,
        p.lon,
      ]);
      polygonRef.current = L.polygon(latLngs, {
        color: "#F17837",
        weight: 2.5,
        fillColor: "#F17837",
        fillOpacity: 0.25,
      }).addTo(map);
    }

    if (polygonPoints.length >= 3) {
      const sqm = Math.round(computePolygonAreaSqm(polygonPoints));
      const avgLat = Number(
        (
          polygonPoints.reduce((s, p) => s + p.lat, 0) / polygonPoints.length
        ).toFixed(6),
      );
      const avgLon = Number(
        (
          polygonPoints.reduce((s, p) => s + p.lon, 0) / polygonPoints.length
        ).toFixed(6),
      );
      activeCoordsRef.current = { lat: avgLat, lon: avgLon };
      markerRef.current?.setLatLng([avgLat, avgLon]);
      if (sqm > 0 && sqm <= 20_000) {
        onRoofAreaChangeRef.current(sqm);
        onCoordsChangeRef.current(avgLat, avgLon);
        setStatusMessage(
          `วัดพื้นที่หลังคาได้ ~${sqm.toLocaleString("th-TH")} ตร.ม. และยืนยันพิกัดหลังคาแล้ว`,
        );
      } else if (sqm > 20_000) {
        setStatusMessage(
          `พื้นที่ที่วาดใหญ่เกินไป (${sqm.toLocaleString("th-TH")} ตร.ม.) — กรุณาซูมเข้าที่หลังคาบ้านก่อนวาด`,
        );
      }
      updateOverlayPosition();
    }
  }, [polygonPoints, updateOverlayPosition]);

  // Astronomical sun paths for summer, equinox, winter & today
  const sunPaths = useMemo(() => {
    const todayDay = dateToDayOfYear(new Date().toISOString().slice(0, 10));
    return {
      summer: computeSunPathForDate({
        latitude: initialCoords.lat,
        longitude: initialCoords.lon,
        dayOfYear: SEASON_META.summer.dayOfYear,
      }),
      equinox: computeSunPathForDate({
        latitude: initialCoords.lat,
        longitude: initialCoords.lon,
        dayOfYear: SEASON_META.equinox.dayOfYear,
      }),
      winter: computeSunPathForDate({
        latitude: initialCoords.lat,
        longitude: initialCoords.lon,
        dayOfYear: SEASON_META.winter.dayOfYear,
      }),
      today: computeSunPathForDate({
        latitude: initialCoords.lat,
        longitude: initialCoords.lon,
        dayOfYear: todayDay,
      }),
      todayPos: computeSolarPosition({
        latitude: initialCoords.lat,
        longitude: initialCoords.lon,
        dayOfYear: todayDay,
        localHours: previewHour,
      }),
    };
  }, [initialCoords.lat, initialCoords.lon, previewHour]);

  const orientationSummary = useMemo(
    () =>
      estimateRoofOrientationSummary({
        latitude: initialCoords.lat,
        longitude: initialCoords.lon,
        roofAzimuthDeg: roofAzimuth,
        roofTiltDeg: roofTilt,
      }),
    [initialCoords.lat, initialCoords.lon, roofAzimuth, roofTilt],
  );

  const polygonAreaSqm = useMemo(
    () =>
      polygonPoints.length >= 3
        ? Math.round(computePolygonAreaSqm(polygonPoints) * 10) / 10
        : 0,
    [polygonPoints],
  );

  const effectiveAreaSqm = polygonAreaSqm > 0 ? polygonAreaSqm : roofAreaSqm;
  const panelEstimate = useMemo(
    () => estimateMaxPanelsFromRoofArea(effectiveAreaSqm, 550),
    [effectiveAreaSqm],
  );

  function handleProvinceSelect(nextProvince: string) {
    onProvinceChange(nextProvince);
    const coords = getThaiProvinceCoordinates(nextProvince);
    onCoordsChange(coords.lat, coords.lon);
    flyToCoord(coords.lat, coords.lon, 13);
    setStatusMessage(`ย้ายแผนที่ไปที่ ${nextProvince} แล้ว — ซูมและคลิกหลังคาบ้านของคุณได้เลย`);
  }

  function handleUseGps() {
    if (!navigator.geolocation) {
      setStatusMessage("เบราว์เซอร์นี้ไม่รองรับ GPS กรุณาค้นหาหรือคลิกบนแผนที่แทน");
      return;
    }
    setStatusMessage("กำลังขอตำแหน่ง GPS จากอุปกรณ์...");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lon = Number(pos.coords.longitude.toFixed(6));
        onCoordsChange(lat, lon);
        flyToCoord(lat, lon, 19);
        setStatusMessage("ปักหมุดตามตำแหน่ง GPS แล้ว — ลากหมุดให้ตรงหลังคาได้");
      },
      () =>
        setStatusMessage("ไม่ได้รับอนุญาตให้ใช้ GPS กรุณาค้นหาหรือคลิกบนแผนที่แทน"),
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 },
    );
  }

  async function handleSearchAddress() {
    const q = searchQuery.trim();
    if (!q) return;
    setIsSearching(true);
    setSearchResults([]);
    setStatusMessage(null);
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&countrycodes=th&limit=5&accept-language=th&q=${encodeURIComponent(q)}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("search failed");
      const data = (await res.json()) as NominatimResult[];
      setSearchResults(data);
      if (data.length === 0) {
        setStatusMessage("ไม่พบสถานที่ที่ค้นหา ลองพิมพ์ชื่อถนน ตำบล หรือจังหวัด");
      }
    } catch {
      setStatusMessage("ค้นหาไม่สำเร็จในขณะนี้ กรุณาเลือกจังหวัดหรือคลิกบนแผนที่โดยตรง");
    } finally {
      setIsSearching(false);
    }
  }

  // SVG Sun Path projection centered on roof pin
  const ringRadius = Math.min(130, Math.max(88, Math.min(overlayCenter.width, overlayCenter.height) * 0.34));
  const projectPolar = (azimuthDeg: number, altitudeDeg: number) => {
    const r = ringRadius * (1 - Math.max(0, Math.min(90, altitudeDeg)) / 120);
    const rad = ((azimuthDeg - 90) * Math.PI) / 180;
    return {
      x: overlayCenter.x + Math.cos(rad) * r,
      y: overlayCenter.y + Math.sin(rad) * r,
    };
  };

  const toPolylinePoints = (points: SunPathPoint[]) =>
    points
      .map((p) => {
        const pt = projectPolar(p.azimuthDeg, p.altitudeDeg);
        return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
      })
      .join(" ");

  const roofArrowRad = ((roofAzimuth - 90) * Math.PI) / 180;
  const arrowLen = ringRadius * 0.62;
  const arrowTipX = overlayCenter.x + Math.cos(roofArrowRad) * arrowLen;
  const arrowTipY = overlayCenter.y + Math.sin(roofArrowRad) * arrowLen;
  const currentSunPt =
    sunPaths.todayPos.altitudeDeg > 0
      ? projectPolar(sunPaths.todayPos.azimuthDeg, sunPaths.todayPos.altitudeDeg)
      : null;

  return (
    <div className="overflow-hidden rounded-2xl border border-cyan-500/25 bg-card shadow-panel dark:border-cyan-400/28 dark:bg-gradient-to-b dark:from-[#101a27] dark:to-[#0b131d] dark:shadow-[0_18px_44px_rgba(0,0,0,0.45)]">
      {/* Top Toolbar: Search / Province / GPS / Layer */}
      <div className="grid gap-3 border-b border-border/70 bg-muted/20 p-4 dark:border-cyan-400/18 dark:bg-[#0d1623]/90">
        <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-cyan-500/15 text-cyan-600 ring-1 ring-cyan-400/30 dark:bg-cyan-400/15 dark:text-cyan-300">
              <Compass className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-foreground">
                ปักหมุดหลังคาบนแผนที่ดาวเทียม + เส้นทางดวงอาทิตย์จริง
              </h3>
              <p className="text-xs text-muted-foreground">
                คลิกตำแหน่งบ้านเพื่อคำนวณละติจูด–ลองจิจูด ดูทิศทางแดดเช้า–เย็น และดึงข้อมูลแสงแดดดาวเทียม PVGIS อัตโนมัติ
              </p>
            </div>
          </div>
          <div className="inline-flex shrink-0 self-start rounded-xl border border-border bg-background p-1 text-xs dark:border-cyan-400/20 dark:bg-[#0a121d]">
            {(
              [
                { id: "satellite", label: "ภาพดาวเทียม" },
                { id: "street", label: "แผนที่ถนน" },
              ] as const
            ).map((layer) => (
              <button
                key={layer.id}
                type="button"
                onClick={() => setBaseLayer(layer.id)}
                className={cn(
                  "rounded-lg px-2.5 py-1 font-medium transition",
                  baseLayer === layer.id
                    ? "bg-gradient-to-r from-cyan-500 to-sky-500 font-semibold text-slate-950 shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {layer.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid items-start gap-2.5 md:grid-cols-[minmax(170px,220px)_1fr_auto]">
          <select
            aria-label="เลือกจังหวัด"
            value={PROVINCE_NAMES.includes(province) ? province : "กรุงเทพมหานคร"}
            onChange={(e) => handleProvinceSelect(e.target.value)}
            className="h-10 w-full min-w-0 rounded-lg border border-input bg-background px-3 text-sm dark:border-cyan-400/20 dark:bg-[#0d1623]"
          >
            {PROVINCE_NAMES.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>

          <div className="relative min-w-0">
            <div className="flex gap-2">
              <div className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      void handleSearchAddress();
                    }
                  }}
                  placeholder="ค้นหาชื่อหมู่บ้าน ถนน ซอย หรือตำบล..."
                  className="h-10 w-full min-w-0 rounded-lg border border-input bg-background pl-9 pr-3 text-sm dark:border-cyan-400/20 dark:bg-[#0d1623]"
                />
              </div>
              <button
                type="button"
                onClick={() => void handleSearchAddress()}
                disabled={isSearching}
                className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-border bg-background px-3.5 text-sm font-medium hover:bg-muted disabled:opacity-60 dark:border-cyan-400/20 dark:bg-[#0d1623] dark:hover:bg-[#142235]"
              >
                {isSearching ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  "ค้นหา"
                )}
              </button>
            </div>
            {searchResults.length > 0 ? (
              <ul className="absolute left-0 right-0 top-11 z-[1100] max-h-52 overflow-y-auto rounded-xl border border-border bg-card p-1 shadow-xl dark:border-cyan-400/25 dark:bg-[#0e1826]">
                {searchResults.map((item) => (
                  <li key={item.place_id}>
                    <button
                      type="button"
                      onClick={() => {
                        const lat = Number(Number(item.lat).toFixed(6));
                        const lon = Number(Number(item.lon).toFixed(6));
                        onCoordsChange(lat, lon);
                        flyToCoord(lat, lon, 18);
                        setSearchResults([]);
                        setStatusMessage(
                          `ย้ายไปที่ ${item.display_name.split(",")[0]} — คลิกหรือลากหมุดให้ตรงหลังคาได้เลย`,
                        );
                      }}
                      className="w-full rounded-lg px-3 py-2 text-left text-xs leading-5 hover:bg-muted"
                    >
                      {item.display_name}
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          <button
            type="button"
            onClick={handleUseGps}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-border bg-background px-3.5 text-sm font-medium hover:bg-muted dark:border-cyan-400/25 dark:bg-[#0d1623] dark:hover:bg-[#142235]"
          >
            <Crosshair className="h-4 w-4 text-cyan-500 dark:text-cyan-400" />
            ใช้ตำแหน่งปัจจุบัน
          </button>
        </div>

        {/* Mode toggle + Sun preview slider */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setMapMode("pin")}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition",
                mapMode === "pin"
                  ? "border-cyan-400/60 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300"
                  : "border-border bg-background text-muted-foreground hover:text-foreground dark:border-white/10 dark:bg-[#0a121d]",
              )}
            >
              <MapPin className="h-3.5 w-3.5" />
              ปักหมุดหลังคา
            </button>
            <button
              type="button"
              onClick={() => {
                setMapMode("polygon");
                const map = mapRef.current;
                if (map) {
                  try {
                    if (map.getZoom() < 16) {
                      map.flyTo(
                        [activeCoordsRef.current.lat, activeCoordsRef.current.lon],
                        18,
                        { duration: 0.6 },
                      );
                    }
                  } catch {
                    // Ignore transient map zoom error
                  }
                }
                setStatusMessage(
                  "คลิกมุมหลังคาบนภาพดาวเทียมอย่างน้อย 3 จุด เพื่อวัดพื้นที่ (ตร.ม.)",
                );
              }}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition",
                mapMode === "polygon"
                  ? "border-emerald-400/60 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  : "border-border bg-background text-muted-foreground hover:text-foreground dark:border-white/10 dark:bg-[#0a121d]",
              )}
            >
              <Pentagon className="h-3.5 w-3.5" />
              วาดกรอบวัดพื้นที่หลังคา (ตร.ม.)
            </button>
            {polygonPoints.length > 0 ? (
              <>
                <button
                  type="button"
                  onClick={() => setPolygonPoints((prev) => prev.slice(0, -1))}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-background px-2.5 text-xs hover:bg-muted"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                  ย้อนจุด
                </button>
                <button
                  type="button"
                  onClick={() => setPolygonPoints([])}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-background px-2.5 text-xs text-destructive hover:bg-destructive/10"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  ล้างกรอบ
                </button>
              </>
            ) : null}
          </div>

          <div className="flex items-center gap-2 text-xs">
            <Sun className="h-3.5 w-3.5 text-amber-500" />
            <span className="text-muted-foreground">จำลองเวลาแดด:</span>
            <input
              aria-label="จำลองเวลาดวงอาทิตย์"
              type="range"
              min={6}
              max={18}
              step={0.25}
              value={previewHour}
              onChange={(e) => setPreviewHour(Number(e.target.value))}
              className="w-28 accent-amber-500"
            />
            <span className="w-12 font-mono font-semibold tabular-nums">
              {formatLocalHourTh(previewHour)}
            </span>
          </div>
        </div>

        {statusMessage ? (
          <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
            {statusMessage}
          </p>
        ) : null}
      </div>

      {/* Map + Live SVG Sun Path Overlay */}
      <div
        className={cn(
          "relative h-[380px] w-full overflow-hidden bg-slate-900 sm:h-[440px]",
          mapMode === "polygon"
            ? "[&_.leaflet-container]:cursor-crosshair"
            : "[&_.leaflet-container]:cursor-pointer",
        )}
      >
        <div ref={mapContainerRef} className="h-full w-full" />

        {/* Synchronized Sun Path & Roof Azimuth SVG Overlay */}
        {mapReady ? (
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[500] h-full w-full"
          >
            {/* Outer compass ring */}
            <circle
              cx={overlayCenter.x}
              cy={overlayCenter.y}
              r={ringRadius}
              fill="none"
              stroke="rgba(255,255,255,0.45)"
              strokeWidth={1.25}
              strokeDasharray="4 4"
            />
            <circle
              cx={overlayCenter.x}
              cy={overlayCenter.y}
              r={ringRadius * 0.5}
              fill="none"
              stroke="rgba(255,255,255,0.22)"
              strokeWidth={1}
            />

            {/* Cardinal Labels */}
            {(
              [
                { deg: 0, text: "N เหนือ" },
                { deg: 90, text: "E ออก" },
                { deg: 180, text: "S ใต้" },
                { deg: 270, text: "W ตก" },
              ] as const
            ).map((c) => {
              const rad = ((c.deg - 90) * Math.PI) / 180;
              const lx = overlayCenter.x + Math.cos(rad) * (ringRadius + 20);
              const ly = overlayCenter.y + Math.sin(rad) * (ringRadius + 20);
              return (
                <text
                  key={c.deg}
                  x={lx}
                  y={ly + 4}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="700"
                  fill="#ffffff"
                  stroke="rgba(0,0,0,0.78)"
                  strokeWidth="3"
                  paintOrder="stroke"
                >
                  {c.text}
                </text>
              );
            })}

            {/* Seasonal Sun Path arcs */}
            <polyline
              points={toPolylinePoints(sunPaths.summer.points)}
              fill="none"
              stroke={SEASON_META.summer.color}
              strokeWidth={2}
              strokeOpacity={0.85}
            />
            <polyline
              points={toPolylinePoints(sunPaths.equinox.points)}
              fill="none"
              stroke={SEASON_META.equinox.color}
              strokeWidth={2}
              strokeDasharray="5 3"
              strokeOpacity={0.9}
            />
            <polyline
              points={toPolylinePoints(sunPaths.winter.points)}
              fill="none"
              stroke={SEASON_META.winter.color}
              strokeWidth={2}
              strokeOpacity={0.85}
            />

            {/* Roof Facing Direction Arrow */}
            <line
              x1={overlayCenter.x}
              y1={overlayCenter.y}
              x2={arrowTipX}
              y2={arrowTipY}
              stroke="#F17837"
              strokeWidth={3.5}
              strokeLinecap="round"
            />
            <circle
              cx={arrowTipX}
              cy={arrowTipY}
              r={5.5}
              fill="#F17837"
              stroke="#ffffff"
              strokeWidth={2}
            />

            {/* Live Sun Position Orb */}
            {currentSunPt ? (
              <>
                <line
                  x1={overlayCenter.x}
                  y1={overlayCenter.y}
                  x2={currentSunPt.x}
                  y2={currentSunPt.y}
                  stroke="rgba(251,191,36,0.65)"
                  strokeWidth={1.5}
                  strokeDasharray="3 3"
                />
                <circle
                  cx={currentSunPt.x}
                  cy={currentSunPt.y}
                  r={12}
                  fill="rgba(251,191,36,0.32)"
                />
                <circle
                  cx={currentSunPt.x}
                  cy={currentSunPt.y}
                  r={6.5}
                  fill="#fbbf24"
                  stroke="#ffffff"
                  strokeWidth={2}
                />
              </>
            ) : null}
          </svg>
        ) : null}

        {/* Legend pill */}
        <div className="pointer-events-none absolute bottom-3 left-3 z-[600] flex flex-wrap items-center gap-2 rounded-xl border border-white/15 bg-slate-950/80 px-3 py-1.5 text-[11px] text-white backdrop-blur-md">
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-amber-400" /> ฤดูร้อน
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-sky-400" /> เฉลี่ย
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-violet-400" /> ฤดูหนาว
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-[#F17837]" /> ทิศหลังคา {roofAzimuth}°
          </span>
        </div>

        {/* Mode hint */}
        <div className="pointer-events-none absolute right-3 top-3 z-[600] rounded-xl border border-white/15 bg-slate-950/80 px-3 py-1.5 text-[11px] text-white backdrop-blur-md">
          {mapMode === "pin"
            ? "คลิกหรือลากหมุดสีส้มให้ตรงหลังคาบ้าน"
            : `คลิกมุมหลังคา (${polygonPoints.length} จุด · อย่างน้อย 3 จุด)`}
        </div>
      </div>

      {/* Bottom Data & Roof Controls Panel */}
      <div className="grid gap-4 border-t border-border/70 p-4 dark:border-cyan-400/18 dark:bg-[#0c1420]/90">
        {/* Coordinates + Sunrise/Noon/Sunset summary */}
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-cyan-500/40 bg-cyan-500/[0.04] p-3 dark:border-cyan-400/45 dark:bg-gradient-to-br dark:from-[#0f222e]/95 dark:to-[#0d1520]">
            <p className="text-[11px] font-medium text-muted-foreground">
              พิกัดที่ปักหมุด (Lat, Lon)
            </p>
            <p className="mt-1 font-mono text-xs font-semibold tabular-nums text-cyan-700 dark:text-cyan-300">
              {initialCoords.lat.toFixed(5)}, {initialCoords.lon.toFixed(5)}
            </p>
            <p className="mt-1 text-[11px] text-emerald-700 dark:text-emerald-300">
              {hasExactCoords
                ? "พร้อมดึงค่ารังสีแดดดาวเทียม PVGIS"
                : "คลิกบนแผนที่เพื่อยืนยันพิกัดจริง"}
            </p>
          </div>

          <div className="rounded-xl border border-sky-500/40 bg-sky-500/[0.04] p-3 dark:border-sky-400/45 dark:bg-gradient-to-br dark:from-[#102132]/95 dark:to-[#0d1520]">
            <p className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
              <Sunrise className="h-3.5 w-3.5 text-sky-400" /> พระอาทิตย์ขึ้น (วันนี้)
            </p>
            <p className="mt-1 text-sm font-semibold tabular-nums text-sky-700 dark:text-sky-200">
              {formatLocalHourTh(sunPaths.today.sunriseLocalHour)} น.
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {directionLabelTh(sunPaths.today.sunriseAzimuthDeg)} (
              {Math.round(sunPaths.today.sunriseAzimuthDeg)}°)
            </p>
          </div>

          <div className="rounded-xl border border-amber-500/45 bg-amber-500/[0.04] p-3 dark:border-amber-400/50 dark:bg-gradient-to-br dark:from-[#261b14]/95 dark:to-[#0d1520]">
            <p className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
              <Sun className="h-3.5 w-3.5 text-amber-400" /> ดวงอาทิตย์สูงสุด
            </p>
            <p className="mt-1 text-sm font-semibold tabular-nums text-amber-700 dark:text-amber-300">
              {formatLocalHourTh(sunPaths.today.solarNoonLocalHour)} น.
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              มุมสูง {Math.round(sunPaths.today.maxAltitudeDeg)}° จากขอบฟ้า
            </p>
          </div>

          <div className="rounded-xl border border-violet-500/40 bg-violet-500/[0.04] p-3 dark:border-violet-400/45 dark:bg-gradient-to-br dark:from-[#1c162d]/95 dark:to-[#0d1520]">
            <p className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
              <Sunset className="h-3.5 w-3.5 text-violet-400" /> พระอาทิตย์ตก (วันนี้)
            </p>
            <p className="mt-1 text-sm font-semibold tabular-nums text-violet-700 dark:text-violet-300">
              {formatLocalHourTh(sunPaths.today.sunsetLocalHour)} น.
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {directionLabelTh(sunPaths.today.sunsetAzimuthDeg)} (
              {Math.round(sunPaths.today.sunsetAzimuthDeg)}°)
            </p>
          </div>
        </div>

        {/* Roof Direction & Tilt controls */}
        <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="grid gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/[0.02] p-3.5 dark:border-amber-400/30 dark:bg-gradient-to-br dark:from-[#1c1718]/90 dark:to-[#0d141f]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold">
                ทิศหลังคาที่หันแผงโซลาร์ (Azimuth):{" "}
                <span className="text-amber-600 dark:text-amber-300">
                  {roofAzimuth}° · {orientationSummary.directionLabel}
                </span>
              </span>
              <span className="rounded-full border border-emerald-500/35 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                ประสิทธิภาพ ~{orientationSummary.relativeYieldPercent}% ของทิศใต้
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_DIRECTIONS.map((dir) => {
                const active = Math.abs(roofAzimuth - dir.deg) <= 10 || (dir.deg === 0 && roofAzimuth >= 350);
                return (
                  <button
                    key={dir.deg}
                    type="button"
                    onClick={() => onRoofAzimuthChange(dir.deg)}
                    className={cn(
                      "rounded-lg border px-2.5 py-1 text-xs font-medium transition",
                      active
                        ? "border-amber-400 bg-amber-500/20 text-amber-800 ring-1 ring-amber-400/40 dark:text-amber-200"
                        : "border-border bg-muted/30 text-foreground hover:bg-muted dark:border-white/10 dark:bg-[#0d1623]",
                    )}
                  >
                    {dir.label} ({dir.deg}°)
                    {dir.tag ? (
                      <span className="ml-1 text-[10px] opacity-90">
                        · {dir.tag}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
            <input
              aria-label="มุมทิศหลังคา 0 ถึง 360 องศา"
              type="range"
              min={0}
              max={360}
              step={1}
              value={roofAzimuth}
              onChange={(e) => onRoofAzimuthChange(Number(e.target.value))}
              className="w-full accent-amber-400"
            />
            <p className="text-xs leading-5 text-muted-foreground">
              <strong className="text-foreground">
                ช่วงผลิตไฟเด่น: {orientationSummary.peakWindowLabel}
              </strong>{" "}
              — {orientationSummary.adviceTh}
            </p>
          </div>

          <div className="grid gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/[0.02] p-3.5 dark:border-emerald-400/30 dark:bg-gradient-to-br dark:from-[#0f231d]/90 dark:to-[#0d141f]">
            <div>
              <p className="text-xs font-semibold">
                ความเอียงหลังคา (Tilt):{" "}
                <span className="text-emerald-600 dark:text-emerald-300">{roofTilt}°</span>
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {QUICK_TILTS.map((t) => (
                  <button
                    key={t.deg}
                    type="button"
                    onClick={() => onRoofTiltChange(t.deg)}
                    className={cn(
                      "rounded-lg border px-2.5 py-1 text-xs font-medium transition",
                      roofTilt === t.deg
                        ? "border-emerald-400 bg-emerald-500/20 text-emerald-800 ring-1 ring-emerald-400/40 dark:text-emerald-200"
                        : "border-border bg-muted/30 hover:bg-muted dark:border-white/10 dark:bg-[#0d1623]",
                    )}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/[0.06] p-3 text-xs">
              <p className="font-semibold text-foreground">
                {polygonAreaSqm > 0
                  ? `พื้นที่หลังคาที่วาดได้: ~${polygonAreaSqm.toLocaleString("th-TH")} ตร.ม.`
                  : `ประเมินจากพื้นที่หลังคา: ${effectiveAreaSqm.toLocaleString("th-TH")} ตร.ม.`}
              </p>
              <p className="mt-1 text-muted-foreground">
                พื้นที่วางแผงจริง (~78%): {panelEstimate.usableAreaSqm} ตร.ม. ·
                ติดตั้งแผง 550W ได้สูงสุด{" "}
                <strong className="text-foreground">
                  {panelEstimate.maxPanels} แผง ({panelEstimate.maxKwp} kWp)
                </strong>
              </p>
              {onApplyRecommendedSize &&
              polygonAreaSqm > 0 &&
              panelEstimate.maxKwp >= 1 ? (
                <button
                  type="button"
                  onClick={() =>
                    onApplyRecommendedSize(
                      Math.min(10, Math.max(1, panelEstimate.maxKwp)),
                    )
                  }
                  className="mt-2 inline-flex h-8 items-center rounded-lg bg-gradient-to-r from-emerald-500 to-teal-400 px-3 text-xs font-semibold text-slate-950 hover:brightness-105"
                >
                  ใช้ขนาด {Math.min(10, Math.max(1, panelEstimate.maxKwp))} kWp
                  ตามหลังคาที่วาด
                </button>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
