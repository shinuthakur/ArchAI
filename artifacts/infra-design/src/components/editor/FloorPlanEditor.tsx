import { useState, useRef, useCallback, useEffect, useMemo, useLayoutEffect } from "react";
import { Trash2, Plus, RotateCcw, X, Move, ZoomIn, ZoomOut, Maximize2 } from "lucide-react";

export interface EditorRoom {
  id: string;
  name: string;
  x: number;
  y: number;
  width: number;
  length: number;
  height: number;
  color: string;
  type?: string;
}

interface FloorPlanEditorProps {
  rooms: EditorRoom[];
  plotWidth: number;
  plotLength: number;
  onChange: (rooms: EditorRoom[]) => void;
  onReset: () => void;
}

// ── Amenity Catalogue ────────────────────────────────────────────────────────

const AMENITY_GROUPS = [
  {
    label: "Outdoor Spaces",
    items: [
      { type: "garden",    name: "Garden / Lawn",      color: "#4ade80", w: 12, l: 10, emoji: "🌿" },
      { type: "pool",      name: "Swimming Pool",       color: "#38bdf8", w: 14, l: 8,  emoji: "🏊" },
      { type: "parking",   name: "Car Parking",         color: "#94a3b8", w: 10, l: 8,  emoji: "🚗" },
      { type: "garage",    name: "Garage",              color: "#78716c", w: 12, l: 8,  emoji: "🏠" },
      { type: "terrace",   name: "Open Terrace",        color: "#fde68a", w: 12, l: 8,  emoji: "☀️" },
      { type: "courtyard", name: "Courtyard / Chowk",  color: "#fed7aa", w: 14, l: 12, emoji: "🏛️" },
      { type: "balcony",   name: "Balcony",             color: "#d1fae5", w: 10, l: 4,  emoji: "🌅" },
    ],
  },
  {
    label: "Rooms & Indoor",
    items: [
      { type: "puja",      name: "Puja / Prayer Room",  color: "#fbbf24", w: 8,  l: 6,  emoji: "🙏" },
      { type: "study",     name: "Study / Library",     color: "#c4b5fd", w: 10, l: 8,  emoji: "📚" },
      { type: "gym",       name: "Home Gym",            color: "#fb923c", w: 12, l: 10, emoji: "💪" },
      { type: "servant",   name: "Servant Quarters",    color: "#9ca3af", w: 8,  l: 8,  emoji: "🏠" },
      { type: "theater",   name: "Home Theater",        color: "#6d28d9", w: 14, l: 10, emoji: "🎬" },
      { type: "guest",     name: "Guest Room",          color: "#bfdbfe", w: 10, l: 10, emoji: "🛏️" },
      { type: "store",     name: "Store Room",          color: "#a8a29e", w: 8,  l: 6,  emoji: "📦" },
      { type: "pooja_hall",name: "Pooja Hall (Large)",  color: "#fef3c7", w: 12, l: 10, emoji: "🪔" },
      { type: "basement",  name: "Basement Entry",      color: "#d6d3d1", w: 8,  l: 6,  emoji: "⬇️" },
    ],
  },
  {
    label: "Utilities",
    items: [
      { type: "generator", name: "Generator Room",      color: "#e5e7eb", w: 6,  l: 5,  emoji: "⚡" },
      { type: "water_tank",name: "Sump / Water Tank",   color: "#bae6fd", w: 6,  l: 5,  emoji: "💧" },
      { type: "cattle",    name: "Cattle Shed / Barn",  color: "#d97706", w: 14, l: 10, emoji: "🐄" },
      { type: "solar",     name: "Solar Panel Area",    color: "#fde047", w: 10, l: 6,  emoji: "☀️" },
    ],
  },
];

// ── helpers ───────────────────────────────────────────────────────────────────

function lighten(hex: string, amount = 0.75): string {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!m) return "#f8fafc";
  const blend = (c: number) => Math.round(c + (255 - c) * amount);
  return `rgb(${blend(parseInt(m[1],16))},${blend(parseInt(m[2],16))},${blend(parseInt(m[3],16))})`;
}

function uuid(): string { return Math.random().toString(36).slice(2, 10); }

// ── component ─────────────────────────────────────────────────────────────────

export default function FloorPlanEditor({
  rooms: initialRooms,
  plotWidth,
  plotLength,
  onChange,
  onReset,
}: FloorPlanEditorProps) {
  const [rooms, setRooms] = useState<EditorRoom[]>(() =>
    initialRooms.map(r => ({ ...r, id: r.id || uuid() }))
  );
  const [selectedId,     setSelectedId]     = useState<string | null>(null);
  const [showAmenity,    setShowAmenity]     = useState(false);
  const [zoomMul,        setZoomMul]         = useState(1);         // multiplier on auto-fit
  const [editingName,    setEditingName]     = useState<string | null>(null);
  const [nameInputVal,   setNameInputVal]    = useState("");
  const [fitPx,          setFitPx]           = useState(12);        // auto-fit px-per-foot

  const svgRef    = useRef<SVGSVGElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const dragRef   = useRef<{ id: string; offX: number; offY: number } | null>(null);
  const resizeRef = useRef<{ id: string; origW: number; origL: number; startX: number; startY: number } | null>(null);

  const PAD = 14; // viewBox padding in feet for dimension labels

  // ── auto-fit ResizeObserver ───────────────────────────────────────────────

  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const calc = () => {
      const { clientWidth: cw, clientHeight: ch } = el;
      const viewW = plotWidth  + PAD * 2;
      const viewH = plotLength + PAD * 2;
      // fill 90% of the smaller dimension, capped at 24px/ft for readability
      const scaleX = (cw  * 0.90) / viewW;
      const scaleY = (ch  * 0.90) / viewH;
      setFitPx(Math.min(scaleX, scaleY, 24));
    };
    calc();
    const obs = new ResizeObserver(calc);
    obs.observe(el);
    return () => obs.disconnect();
  }, [plotWidth, plotLength]);

  // reset zoom to 1 when plot changes
  useEffect(() => { setZoomMul(1); }, [plotWidth, plotLength]);

  // keep parent in sync
  useEffect(() => { onChange(rooms); }, [rooms]);

  // reset rooms when initialRooms change (new design loaded)
  const roomsKey = initialRooms.map(r => r.name + r.x + r.y).join(",");
  useEffect(() => {
    setRooms(initialRooms.map(r => ({ ...r, id: r.id || uuid() })));
    setSelectedId(null);
  }, [roomsKey]);

  // ── SVG pixel size ───────────────────────────────────────────────────────

  const pxPerFt = fitPx * zoomMul;
  const svgPixelW = (plotWidth  + PAD * 2) * pxPerFt;
  const svgPixelH = (plotLength + PAD * 2) * pxPerFt;

  // font size in viewBox-feet units — stay readable regardless of zoom
  const labelSize = Math.max(1.8, Math.min(3.5, 60 / pxPerFt));    // main label
  const dimSize   = Math.max(1.4, Math.min(2.8, 48 / pxPerFt));    // dimension text

  // ── coordinate helpers ────────────────────────────────────────────────────

  const getSVGCoords = useCallback((e: React.PointerEvent | React.MouseEvent): { x: number; y: number } => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width)  * (plotWidth  + PAD * 2) - PAD,
      y: ((e.clientY - rect.top)  / rect.height) * (plotLength + PAD * 2) - PAD,
    };
  }, [plotWidth, plotLength, PAD]);

  const snap = (v: number) => Math.round(v);

  // ── drag handlers ─────────────────────────────────────────────────────────

  function onRoomPointerDown(e: React.PointerEvent, room: EditorRoom) {
    e.stopPropagation();
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    setSelectedId(room.id);
    setShowAmenity(false);
    const c = getSVGCoords(e);
    dragRef.current = { id: room.id, offX: c.x - room.x, offY: c.y - room.y };
  }

  function onResizePointerDown(e: React.PointerEvent, room: EditorRoom) {
    e.stopPropagation();
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    const c = getSVGCoords(e);
    resizeRef.current = { id: room.id, origW: room.width, origL: room.length, startX: c.x, startY: c.y };
  }

  function onSVGPointerMove(e: React.PointerEvent<SVGSVGElement>) {
    if (dragRef.current) {
      const { id, offX, offY } = dragRef.current;
      const c = getSVGCoords(e);
      setRooms(prev => prev.map(r => {
        if (r.id !== id) return r;
        return {
          ...r,
          x: snap(Math.max(0, Math.min(plotWidth  - r.width,  c.x - offX))),
          y: snap(Math.max(0, Math.min(plotLength - r.length, c.y - offY))),
        };
      }));
    }
    if (resizeRef.current) {
      const { id, origW, origL, startX, startY } = resizeRef.current;
      const c = getSVGCoords(e);
      setRooms(prev => prev.map(r => {
        if (r.id !== id) return r;
        const nw = snap(Math.max(3, Math.min(origW + (c.x - startX), plotWidth  - r.x)));
        const nl = snap(Math.max(3, Math.min(origL + (c.y - startY), plotLength - r.y)));
        return { ...r, width: nw, length: nl };
      }));
    }
  }

  function onSVGPointerUp() {
    dragRef.current   = null;
    resizeRef.current = null;
  }

  // ── actions ───────────────────────────────────────────────────────────────

  function deleteSelected() {
    if (!selectedId) return;
    setRooms(prev => prev.filter(r => r.id !== selectedId));
    setSelectedId(null);
  }

  function addAmenity(item: { type: string; name: string; color: string; w: number; l: number }) {
    const r: EditorRoom = {
      id: uuid(),
      name: item.name,
      type: item.type,
      x: snap(Math.max(0, (plotWidth  - item.w) / 2)),
      y: snap(Math.max(0, (plotLength - item.l) / 2)),
      width:  Math.min(item.w, plotWidth),
      length: Math.min(item.l, plotLength),
      height: ["garden","pool","parking","terrace","courtyard","balcony"].includes(item.type) ? 0 : 10,
      color: item.color,
    };
    setRooms(prev => [...prev, r]);
    setSelectedId(r.id);
    setShowAmenity(false);
  }

  function startEditName(room: EditorRoom) {
    setEditingName(room.id);
    setNameInputVal(room.name);
  }

  function commitName() {
    if (!editingName) return;
    setRooms(prev => prev.map(r => r.id === editingName ? { ...r, name: nameInputVal } : r));
    setEditingName(null);
  }

  // ── derived ───────────────────────────────────────────────────────────────

  const selectedRoom = useMemo(() => rooms.find(r => r.id === selectedId) ?? null, [rooms, selectedId]);
  const totalArea    = useMemo(() => rooms.reduce((s, r) => s + r.width * r.length, 0), [rooms]);

  // ── render ────────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col h-full overflow-hidden bg-gray-50">

      {/* ── Toolbar ──────────────────────────────────────────────────────── */}
      <div className="h-12 bg-white border-b border-gray-200 flex items-center gap-2 px-4 shrink-0 shadow-sm">
        <span className="text-xs font-bold text-gray-400 uppercase tracking-widest mr-1 hidden sm:block">Floor Plan Editor</span>
        <div className="h-4 w-px bg-gray-200 hidden sm:block" />

        <button
          onClick={() => { setShowAmenity(v => !v); setSelectedId(null); }}
          className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition-colors ${showAmenity ? "bg-primary text-white" : "bg-primary text-white hover:bg-primary/90"}`}
        >
          <Plus className="w-3.5 h-3.5" /> Add Room
        </button>

        {selectedRoom && (
          <>
            <div className="h-4 w-px bg-gray-200" />
            <span className="flex items-center gap-1.5 text-xs text-gray-600 font-medium max-w-40 truncate">
              <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: selectedRoom.color }} />
              {selectedRoom.name}
            </span>
            <button
              onClick={() => startEditName(selectedRoom)}
              className="px-2.5 py-1.5 text-xs text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Rename
            </button>
            <button
              onClick={deleteSelected}
              className="flex items-center gap-1 px-2.5 py-1.5 text-xs text-red-600 border border-red-200 rounded-lg hover:bg-red-50 transition-colors"
            >
              <Trash2 className="w-3 h-3" /> Delete
            </button>
          </>
        )}

        {/* right side */}
        <div className="ml-auto flex items-center gap-1.5">
          <button onClick={() => setZoomMul(z => Math.min(3, +(z + 0.2).toFixed(1)))} className="p-2 rounded-md hover:bg-gray-100 transition-colors" title="Zoom In">
            <ZoomIn className="w-4 h-4 text-gray-600" />
          </button>
          <span className="text-xs text-gray-500 w-10 text-center tabular-nums">{Math.round(zoomMul * 100)}%</span>
          <button onClick={() => setZoomMul(z => Math.max(0.4, +(z - 0.2).toFixed(1)))} className="p-2 rounded-md hover:bg-gray-100 transition-colors" title="Zoom Out">
            <ZoomOut className="w-4 h-4 text-gray-600" />
          </button>
          <button onClick={() => setZoomMul(1)} className="p-2 rounded-md hover:bg-gray-100 transition-colors" title="Fit to screen">
            <Maximize2 className="w-4 h-4 text-gray-500" />
          </button>
          <div className="h-4 w-px bg-gray-200 mx-1" />
          <button
            onClick={() => { onReset(); setSelectedId(null); setZoomMul(1); }}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <RotateCcw className="w-3 h-3" /> Reset
          </button>
        </div>
      </div>

      {/* ── Canvas area (scroll + SVG + floating amenity panel) ──────────── */}
      <div className="flex-1 min-h-0 relative">

        {/* Scrollable canvas */}
        <div
          ref={scrollRef}
          className="absolute inset-0 overflow-auto"
          style={{ background: "radial-gradient(circle at 50% 50%, #f1f5f9 0%, #e2e8f0 100%)" }}
          onClick={() => { setSelectedId(null); }}
        >
          {/* Name-editing popup */}
          {editingName && selectedRoom && (
            <div className="fixed top-28 left-1/2 -translate-x-1/2 z-50 bg-white rounded-2xl shadow-2xl border border-gray-200 p-4 flex items-center gap-2 min-w-72">
              <input
                autoFocus
                className="flex-1 text-sm border border-gray-200 rounded-xl px-3 py-2.5 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                value={nameInputVal}
                onChange={e => setNameInputVal(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter") commitName(); if (e.key === "Escape") setEditingName(null); }}
                placeholder="Room name…"
              />
              <button onClick={commitName} className="px-4 py-2.5 bg-primary text-white text-xs rounded-xl font-semibold hover:bg-primary/90">Save</button>
              <button onClick={() => setEditingName(null)} className="p-2.5 hover:bg-gray-100 rounded-xl"><X className="w-4 h-4 text-gray-400" /></button>
            </div>
          )}

          {/* SVG floor plan — sized by auto-fit + zoom */}
          <div className="flex items-center justify-center min-h-full py-6 px-6">
            <svg
              ref={svgRef}
              viewBox={`${-PAD} ${-PAD} ${plotWidth + PAD * 2} ${plotLength + PAD * 2}`}
              width={svgPixelW}
              height={svgPixelH}
              style={{
                display: "block",
                cursor: dragRef.current ? "grabbing" : "default",
                filter: "drop-shadow(0 8px 24px rgba(0,0,0,0.12))",
                borderRadius: "4px",
                flexShrink: 0,
              }}
              onPointerMove={onSVGPointerMove}
              onPointerUp={onSVGPointerUp}
              onPointerLeave={onSVGPointerUp}
              onClick={e => { e.stopPropagation(); setSelectedId(null); setShowAmenity(false); }}
            >
              {/* Defs */}
              <defs>
                <pattern id="fp-grid1" width="1" height="1" patternUnits="userSpaceOnUse">
                  <path d="M1,0 L0,0 0,1" fill="none" stroke="#dde1e7" strokeWidth="0.06"/>
                </pattern>
                <pattern id="fp-grid5" width="5" height="5" patternUnits="userSpaceOnUse">
                  <rect width="5" height="5" fill="url(#fp-grid1)"/>
                  <path d="M5,0 L0,0 0,5" fill="none" stroke="#c4cad4" strokeWidth="0.12"/>
                </pattern>
                <filter id="room-shadow" x="-5%" y="-5%" width="110%" height="110%">
                  <feDropShadow dx="0" dy="0.3" stdDeviation="0.4" floodColor="#00000025"/>
                </filter>
              </defs>

              {/* Plot background */}
              <rect x="0" y="0" width={plotWidth} height={plotLength} fill="#fafbfc" />
              <rect x="0" y="0" width={plotWidth} height={plotLength} fill="url(#fp-grid5)" />
              <rect x="0" y="0" width={plotWidth} height={plotLength} fill="none" stroke="#1e293b" strokeWidth="0.5" />

              {/* Dimension line — width (bottom) */}
              {(() => {
                const y0 = plotLength + 4;
                return (
                  <g>
                    <line x1="0" y1={y0} x2={plotWidth} y2={y0} stroke="#475569" strokeWidth="0.25" markerEnd="none"/>
                    <line x1="0" y1={y0 - 1.5} x2="0" y2={y0 + 1.5} stroke="#475569" strokeWidth="0.25"/>
                    <line x1={plotWidth} y1={y0 - 1.5} x2={plotWidth} y2={y0 + 1.5} stroke="#475569" strokeWidth="0.25"/>
                    <text x={plotWidth / 2} y={y0 + 5} textAnchor="middle" fontSize={dimSize} fill="#475569" fontWeight="700" fontFamily="sans-serif">
                      {plotWidth} ft
                    </text>
                  </g>
                );
              })()}

              {/* Dimension line — length (right) */}
              {(() => {
                const x0 = plotWidth + 4;
                return (
                  <g>
                    <line x1={x0} y1="0" x2={x0} y2={plotLength} stroke="#475569" strokeWidth="0.25"/>
                    <line x1={x0 - 1.5} y1="0" x2={x0 + 1.5} y2="0" stroke="#475569" strokeWidth="0.25"/>
                    <line x1={x0 - 1.5} y1={plotLength} x2={x0 + 1.5} y2={plotLength} stroke="#475569" strokeWidth="0.25"/>
                    <text
                      x={x0 + 5} y={plotLength / 2}
                      textAnchor="middle" fontSize={dimSize} fill="#475569" fontWeight="700" fontFamily="sans-serif"
                      transform={`rotate(90,${x0 + 5},${plotLength / 2})`}
                    >
                      {plotLength} ft
                    </text>
                  </g>
                );
              })()}

              {/* North arrow */}
              <g transform={`translate(${plotWidth + 4}, ${-PAD * 0.5})`}>
                <circle cx="0" cy="0" r="3.2" fill="#1e293b" opacity="0.9"/>
                <line x1="0" y1="2.5" x2="0" y2="-2" stroke="white" strokeWidth="0.5"/>
                <polygon points="0,-2.5 -1.1,0.5 0,-0.3 1.1,0.5" fill="white"/>
                <text x="0" y="-5" textAnchor="middle" fontSize={dimSize * 0.85} fill="#1e293b" fontWeight="800" fontFamily="sans-serif">N</text>
              </g>

              {/* Scale bar */}
              <g transform={`translate(0, ${plotLength + 8})`}>
                {[0,5,10].map((v, i) => (
                  <g key={i}>
                    <rect x={v} y="0" width="5" height="1.5" fill={i % 2 === 0 ? "#475569" : "white"} stroke="#475569" strokeWidth="0.15"/>
                    <text x={v} y="4" textAnchor="middle" fontSize={dimSize * 0.7} fill="#64748b" fontFamily="sans-serif">{v}</text>
                  </g>
                ))}
                <text x="11" y="4" textAnchor="start" fontSize={dimSize * 0.7} fill="#64748b" fontFamily="sans-serif">ft</text>
              </g>

              {/* ── Per-room clip paths ──────────────────────────────────── */}
              <defs>
                {rooms.map(room => (
                  <clipPath key={`cp-${room.id}`} id={`clip-${room.id}`}>
                    <rect
                      x={room.x + 0.9} y={room.y + 0.5}
                      width={Math.max(0, room.width  - 1.8)}
                      height={Math.max(0, room.length - 1.0)}
                    />
                  </clipPath>
                ))}
              </defs>

              {/* ── Rooms ────────────────────────────────────────────────── */}
              {rooms.map(room => {
                const isSelected = room.id === selectedId;
                const isOpen = room.height === 0 || ["garden","pool","courtyard","terrace","balcony","chowk","mutram","uthon","angan"].some(
                  k => (room.type ?? "").includes(k) || room.name.toLowerCase().includes(k)
                );
                const fillBase = lighten(room.color, isOpen ? 0.45 : 0.72);

                // ── Font size: driven purely by room geometry ──────────
                // innerW/H = usable space after margin (in feet)
                const innerW = Math.max(1, room.width  - 2.0);
                const innerH = Math.max(1, room.length - 1.5);
                // cap: ~6.5 chars per foot of width, max 2.0 ft tall
                const fsByH = innerH / 4.2;   // room height / 4 rows
                const fsByW = innerW / 6.5;   // room width / chars-per-unit
                const fs = Math.max(0.9, Math.min(2.0, fsByH, fsByW));
                const dimFs = fs * 0.72;

                // ── Name word-wrap into ≤2 lines ───────────────────────
                // How many chars fit on one line at this font size?
                const charsPerLine = Math.max(4, Math.floor(innerW / (fs * 0.55)));
                const words = room.name.split(/\s+/);
                const lines: string[] = [];
                let cur = "";
                for (const w of words) {
                  const probe = cur ? `${cur} ${w}` : w;
                  if (probe.length <= charsPerLine || !cur) {
                    cur = probe;
                  } else {
                    lines.push(cur);
                    cur = w;
                    if (lines.length === 1) break; // max 2 lines
                  }
                }
                if (cur) lines.push(cur);
                // truncate last line if needed
                if (lines[lines.length - 1].length > charsPerLine + 3) {
                  lines[lines.length - 1] = lines[lines.length - 1].slice(0, charsPerLine) + "…";
                }

                const numLines = lines.length;
                // Only show dims if room has enough vertical space
                const showDims = room.width >= 6 && room.length >= 7 &&
                  innerH >= (numLines + 1) * fs * 1.3;

                // Vertical center for the text block
                const textBlockH = numLines * fs * 1.35 + (showDims ? dimFs * 1.4 : 0);
                const textStartY = room.y + room.length / 2 - textBlockH / 2 + fs * 0.7;

                return (
                  <g key={room.id}>
                    {/* Shadow rect (separate so clip doesn't cut it) */}
                    <rect
                      x={room.x + 0.15} y={room.y + 0.2}
                      width={room.width} height={room.length}
                      fill="rgba(0,0,0,0.06)" rx="0.3"
                      style={{ pointerEvents: "none" }}
                    />
                    {/* Fill */}
                    <rect
                      x={room.x} y={room.y}
                      width={room.width} height={room.length}
                      fill={fillBase}
                      stroke={isSelected ? "#6366f1" : room.color}
                      strokeWidth={isSelected ? 0.4 : 0.22}
                      strokeDasharray={isOpen ? "1.2,0.5" : undefined}
                      rx="0.25"
                      style={{ cursor: "grab" }}
                      onPointerDown={e => onRoomPointerDown(e, room)}
                      onClick={e => e.stopPropagation()}
                    />
                    {/* Left accent bar */}
                    <rect
                      x={room.x} y={room.y + 0.4}
                      width={Math.min(0.55, room.width * 0.08)}
                      height={room.length - 0.8}
                      fill={room.color}
                      rx="0.1"
                      style={{ pointerEvents: "none" }}
                    />
                    {/* Selection ring */}
                    {isSelected && (
                      <rect
                        x={room.x - 0.3} y={room.y - 0.3}
                        width={room.width + 0.6} height={room.length + 0.6}
                        fill="none" stroke="#6366f1" strokeWidth="0.3"
                        strokeDasharray="1.6,0.7"
                        style={{ pointerEvents: "none" }}
                      />
                    )}

                    {/* ── Clipped text group ─────────────────────────── */}
                    <g clipPath={`url(#clip-${room.id})`} style={{ pointerEvents: "none", userSelect: "none" }}>
                      {/* Name lines */}
                      {lines.map((line, li) => (
                        <text
                          key={li}
                          x={room.x + room.width / 2}
                          y={textStartY + li * fs * 1.35}
                          textAnchor="middle"
                          fontSize={fs}
                          fontWeight="700"
                          fontFamily="system-ui, sans-serif"
                          fill="#1e293b"
                        >
                          {line}
                        </text>
                      ))}
                      {/* Dimensions (only for roomy enough rooms) */}
                      {showDims && (
                        <text
                          x={room.x + room.width / 2}
                          y={textStartY + numLines * fs * 1.35 + dimFs * 0.5}
                          textAnchor="middle"
                          fontSize={dimFs}
                          fontFamily="system-ui, sans-serif"
                          fill="#64748b"
                        >
                          {room.width}×{room.length} ft
                        </text>
                      )}
                    </g>

                    {/* Resize handle */}
                    {isSelected && (
                      <rect
                        x={room.x + room.width - 2.0} y={room.y + room.length - 2.0}
                        width="2.5" height="2.5"
                        fill="#6366f1" rx="0.4"
                        style={{ cursor: "se-resize" }}
                        onPointerDown={e => { e.stopPropagation(); onResizePointerDown(e, room); }}
                      />
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* ── Floating Amenity Panel ──────────────────────────────────────── */}
        {showAmenity && (
          <div
            className="absolute top-4 right-4 bottom-4 w-64 bg-white rounded-2xl shadow-2xl border border-gray-200 flex flex-col overflow-hidden z-20"
            onClick={e => e.stopPropagation()}
          >
            <div className="h-12 border-b border-gray-100 flex items-center px-4 gap-2 shrink-0">
              <Plus className="w-4 h-4 text-primary" />
              <span className="text-sm font-bold text-gray-800">Add to Floor Plan</span>
              <button onClick={() => setShowAmenity(false)} className="ml-auto p-1.5 hover:bg-gray-100 rounded-lg">
                <X className="w-4 h-4 text-gray-400" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-4">
              {AMENITY_GROUPS.map(group => (
                <div key={group.label}>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-2 px-1">{group.label}</p>
                  <div className="space-y-0.5">
                    {group.items.map(item => (
                      <button
                        key={item.type}
                        onClick={() => addAmenity(item)}
                        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left hover:bg-gray-50 active:bg-gray-100 border border-transparent hover:border-gray-200 transition-all group"
                      >
                        <span className="text-base leading-none">{item.emoji}</span>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-gray-700 group-hover:text-primary transition-colors leading-tight">{item.name}</p>
                          <p className="text-[10px] text-gray-400 mt-0.5">{item.w}×{item.l} ft</p>
                        </div>
                        <span className="w-3 h-3 rounded-sm shrink-0" style={{ background: item.color }} />
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ── Status Bar ───────────────────────────────────────────────────── */}
      <div className="h-9 bg-white border-t border-gray-200 flex items-center px-4 gap-5 text-xs text-gray-500 shrink-0">
        <span><span className="font-semibold text-gray-700">{rooms.length}</span> rooms</span>
        <span>Built-up: <span className="font-semibold text-gray-700">{Math.round(totalArea).toLocaleString()} sq ft</span></span>
        <span>Plot: <span className="font-semibold text-gray-700">{plotWidth}×{plotLength} ft</span></span>
        {selectedRoom && (
          <>
            <div className="h-3 w-px bg-gray-200" />
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm" style={{ background: selectedRoom.color }} />
              <span className="font-medium text-gray-700">{selectedRoom.name}</span>
              <span className="text-gray-400">—</span>
              <span>{selectedRoom.width}×{selectedRoom.length} ft ({Math.round(selectedRoom.width * selectedRoom.length)} sq ft)</span>
            </span>
          </>
        )}
        <div className="ml-auto flex items-center gap-1.5 text-gray-400">
          <Move className="w-3 h-3" />
          <span>Drag to move · Corner ■ to resize</span>
        </div>
      </div>
    </div>
  );
}
