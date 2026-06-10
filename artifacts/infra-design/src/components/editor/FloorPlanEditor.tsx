import { useState, useRef, useCallback, useEffect, useMemo } from "react";
import { Trash2, Plus, RotateCcw, X, Move, ZoomIn, ZoomOut } from "lucide-react";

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
      { type: "garden",      name: "Garden / Lawn",        color: "#4ade80", w: 12, l: 10, emoji: "🌿" },
      { type: "pool",        name: "Swimming Pool",         color: "#38bdf8", w: 14, l: 8,  emoji: "🏊" },
      { type: "parking",     name: "Car Parking",           color: "#94a3b8", w: 10, l: 8,  emoji: "🚗" },
      { type: "garage",      name: "Garage",                color: "#78716c", w: 12, l: 8,  emoji: "🏠" },
      { type: "terrace",     name: "Open Terrace",          color: "#fde68a", w: 12, l: 8,  emoji: "☀️" },
      { type: "courtyard",   name: "Courtyard / Chowk",    color: "#fed7aa", w: 14, l: 12, emoji: "🏛️" },
      { type: "balcony",     name: "Balcony",               color: "#d1fae5", w: 10, l: 4,  emoji: "🌅" },
    ],
  },
  {
    label: "Rooms & Indoor",
    items: [
      { type: "puja",        name: "Puja / Prayer Room",   color: "#fbbf24", w: 8,  l: 6,  emoji: "🙏" },
      { type: "study",       name: "Study / Library",       color: "#c4b5fd", w: 10, l: 8,  emoji: "📚" },
      { type: "gym",         name: "Home Gym",              color: "#fb923c", w: 12, l: 10, emoji: "💪" },
      { type: "servant",     name: "Servant Quarters",      color: "#9ca3af", w: 8,  l: 8,  emoji: "🏠" },
      { type: "theater",     name: "Home Theater",          color: "#6d28d9", w: 14, l: 10, emoji: "🎬" },
      { type: "guest",       name: "Guest Room",            color: "#bfdbfe", w: 10, l: 10, emoji: "🛏️" },
      { type: "store",       name: "Store Room",            color: "#a8a29e", w: 8,  l: 6,  emoji: "📦" },
      { type: "pooja_hall",  name: "Pooja Hall (Large)",   color: "#fef3c7", w: 12, l: 10, emoji: "🪔" },
      { type: "basement",    name: "Basement Entry",        color: "#d6d3d1", w: 8,  l: 6,  emoji: "⬇️" },
    ],
  },
  {
    label: "Utilities",
    items: [
      { type: "generator",   name: "Generator Room",        color: "#e5e7eb", w: 6,  l: 5,  emoji: "⚡" },
      { type: "water_tank",  name: "Sump / Water Tank",    color: "#bae6fd", w: 6,  l: 5,  emoji: "💧" },
      { type: "septic",      name: "Septic Tank Area",      color: "#d1d5db", w: 6,  l: 5,  emoji: "♻️" },
      { type: "cattle",      name: "Cattle Shed / Barn",   color: "#d97706", w: 14, l: 10, emoji: "🐄" },
      { type: "solar",       name: "Solar Panel Area",      color: "#fde047", w: 10, l: 6,  emoji: "☀️" },
    ],
  },
];

// ── color helpers ─────────────────────────────────────────────────────────────

function lighten(hex: string, amount = 0.75): string {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!m) return "#f8fafc";
  const r = Math.round(parseInt(m[1], 16) + (255 - parseInt(m[1], 16)) * amount);
  const g = Math.round(parseInt(m[2], 16) + (255 - parseInt(m[2], 16)) * amount);
  const b = Math.round(parseInt(m[3], 16) + (255 - parseInt(m[3], 16)) * amount);
  return `rgb(${r},${g},${b})`;
}

function uuid(): string {
  return Math.random().toString(36).slice(2, 10);
}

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
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showAmenityPanel, setShowAmenityPanel] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [editingName, setEditingName] = useState<string | null>(null);
  const [nameInputVal, setNameInputVal] = useState("");

  const svgRef  = useRef<SVGSVGElement>(null);
  const dragRef = useRef<{ id: string; offX: number; offY: number } | null>(null);
  const resizeRef = useRef<{ id: string; origW: number; origL: number; startX: number; startY: number } | null>(null);

  // keep parent in sync
  useEffect(() => { onChange(rooms); }, [rooms]);

  // reset when parent pushes new initial rooms (e.g., after a new design loads)
  useEffect(() => {
    setRooms(initialRooms.map(r => ({ ...r, id: r.id || uuid() })));
    setSelectedId(null);
  }, [initialRooms.map(r => r.name + r.x + r.y).join(",")]);

  // ── coordinate helpers ────────────────────────────────────────────────────

  const getSVGCoords = useCallback((e: MouseEvent | React.MouseEvent): { x: number; y: number } => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    const clientX = "nativeEvent" in e ? (e as React.MouseEvent).nativeEvent.clientX : (e as MouseEvent).clientX;
    const clientY = "nativeEvent" in e ? (e as React.MouseEvent).nativeEvent.clientY : (e as MouseEvent).clientY;
    return {
      x: ((clientX - rect.left) / rect.width)  * plotWidth,
      y: ((clientY - rect.top)  / rect.height) * plotLength,
    };
  }, [plotWidth, plotLength]);

  function snapGrid(v: number) { return Math.round(v); }

  // ── drag handlers ─────────────────────────────────────────────────────────

  function onRoomPointerDown(e: React.PointerEvent, room: EditorRoom) {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setSelectedId(room.id);
    setShowAmenityPanel(false);
    const coords = getSVGCoords(e);
    dragRef.current = { id: room.id, offX: coords.x - room.x, offY: coords.y - room.y };
  }

  function onResizePointerDown(e: React.PointerEvent, room: EditorRoom) {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const coords = getSVGCoords(e);
    resizeRef.current = {
      id: room.id,
      origW: room.width,
      origL: room.length,
      startX: coords.x,
      startY: coords.y,
    };
  }

  function onSVGPointerMove(e: React.PointerEvent<SVGSVGElement>) {
    if (dragRef.current) {
      const { id, offX, offY } = dragRef.current;
      const coords = getSVGCoords(e);
      setRooms(prev => prev.map(r => {
        if (r.id !== id) return r;
        const nx = snapGrid(Math.max(0, Math.min(plotWidth  - r.width,  coords.x - offX)));
        const ny = snapGrid(Math.max(0, Math.min(plotLength - r.length, coords.y - offY)));
        return { ...r, x: nx, y: ny };
      }));
    }
    if (resizeRef.current) {
      const { id, origW, origL, startX, startY } = resizeRef.current;
      const coords = getSVGCoords(e);
      setRooms(prev => prev.map(r => {
        if (r.id !== id) return r;
        const nw = Math.max(4, snapGrid(origW + (coords.x - startX)));
        const nl = Math.max(4, snapGrid(origL + (coords.y - startY)));
        const clampedW = Math.min(nw, plotWidth  - r.x);
        const clampedL = Math.min(nl, plotLength - r.y);
        return { ...r, width: clampedW, length: clampedL };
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
    const newRoom: EditorRoom = {
      id: uuid(),
      name: item.name,
      type: item.type,
      x: snapGrid(Math.max(0, (plotWidth  - item.w) / 2)),
      y: snapGrid(Math.max(0, (plotLength - item.l) / 2)),
      width: Math.min(item.w, plotWidth),
      length: Math.min(item.l, plotLength),
      height: item.type === "garden" || item.type === "pool" || item.type === "parking" ? 0 : 10,
      color: item.color,
    };
    setRooms(prev => [...prev, newRoom]);
    setSelectedId(newRoom.id);
    setShowAmenityPanel(false);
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

  function handleReset() {
    onReset();
    setSelectedId(null);
  }

  // ── derived ───────────────────────────────────────────────────────────────

  const selectedRoom = useMemo(() => rooms.find(r => r.id === selectedId) ?? null, [rooms, selectedId]);
  const totalArea = useMemo(() => rooms.reduce((s, r) => s + r.width * r.length, 0), [rooms]);

  // ── render ────────────────────────────────────────────────────────────────

  const PAD = 12; // padding in viewBox units for dimension labels

  return (
    <div className="flex h-full overflow-hidden bg-gray-50">

      {/* ── SVG Canvas ───────────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col overflow-hidden relative">

        {/* Toolbar */}
        <div className="h-11 bg-white border-b border-gray-200 flex items-center gap-2 px-3 shrink-0">
          <span className="text-xs font-bold text-gray-500 uppercase tracking-wider mr-1">Floor Plan Editor</span>
          <div className="h-4 w-px bg-gray-200 mx-1" />

          <button
            onClick={() => { setShowAmenityPanel(v => !v); setSelectedId(null); }}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-white text-xs font-semibold rounded-lg hover:bg-primary/90 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> Add Room / Amenity
          </button>

          {selectedRoom && (
            <>
              <div className="h-4 w-px bg-gray-200 mx-1" />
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

          <div className="ml-auto flex items-center gap-1.5">
            <button onClick={() => setZoom(z => Math.min(2.5, z + 0.25))} className="p-1.5 rounded-md hover:bg-gray-100"><ZoomIn className="w-3.5 h-3.5" /></button>
            <span className="text-xs text-gray-500 w-10 text-center">{Math.round(zoom * 100)}%</span>
            <button onClick={() => setZoom(z => Math.max(0.5, z - 0.25))} className="p-1.5 rounded-md hover:bg-gray-100"><ZoomOut className="w-3.5 h-3.5" /></button>
            <div className="h-4 w-px bg-gray-200 mx-1" />
            <button
              onClick={handleReset}
              className="flex items-center gap-1 px-2.5 py-1.5 text-xs text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <RotateCcw className="w-3 h-3" /> Reset
            </button>
          </div>
        </div>

        {/* Name editor popup */}
        {editingName && selectedRoom && (
          <div className="absolute top-14 left-1/2 -translate-x-1/2 z-30 bg-white rounded-xl shadow-lg border border-gray-200 p-4 flex items-center gap-2 min-w-64">
            <input
              autoFocus
              className="flex-1 text-sm border border-gray-200 rounded-lg px-3 py-2 outline-none focus:border-primary"
              value={nameInputVal}
              onChange={e => setNameInputVal(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter") commitName(); if (e.key === "Escape") setEditingName(null); }}
            />
            <button onClick={commitName} className="px-3 py-2 bg-primary text-white text-xs rounded-lg font-semibold">Save</button>
            <button onClick={() => setEditingName(null)} className="p-2 hover:bg-gray-100 rounded-lg"><X className="w-4 h-4" /></button>
          </div>
        )}

        {/* SVG floor plan */}
        <div className="flex-1 overflow-auto p-4">
          <div
            style={{ width: `${(plotWidth + PAD * 2) * zoom * 7}px`, margin: "0 auto" }}
          >
            <svg
              ref={svgRef}
              viewBox={`${-PAD} ${-PAD} ${plotWidth + PAD * 2} ${plotLength + PAD * 2}`}
              style={{ width: "100%", height: "auto", display: "block", cursor: dragRef.current ? "grabbing" : "default" }}
              onPointerMove={onSVGPointerMove}
              onPointerUp={onSVGPointerUp}
              onPointerLeave={onSVGPointerUp}
              onClick={() => { setSelectedId(null); setShowAmenityPanel(false); }}
            >
              {/* Grid */}
              <defs>
                <pattern id="grid1" width="1" height="1" patternUnits="userSpaceOnUse">
                  <path d="M 1 0 L 0 0 0 1" fill="none" stroke="#e5e7eb" strokeWidth="0.08" />
                </pattern>
                <pattern id="grid5" width="5" height="5" patternUnits="userSpaceOnUse">
                  <rect width="5" height="5" fill="url(#grid1)" />
                  <path d="M 5 0 L 0 0 0 5" fill="none" stroke="#d1d5db" strokeWidth="0.15" />
                </pattern>
              </defs>

              {/* Plot background + grid */}
              <rect x="0" y="0" width={plotWidth} height={plotLength} fill="url(#grid5)" />
              <rect x="0" y="0" width={plotWidth} height={plotLength} fill="none" stroke="#1e293b" strokeWidth="0.7" />

              {/* Dimension lines */}
              {/* Width (below) */}
              <line x1="0" y1={plotLength + 5} x2={plotWidth} y2={plotLength + 5} stroke="#374151" strokeWidth="0.3" />
              <line x1="0" y1={plotLength + 3.5} x2="0" y2={plotLength + 6.5} stroke="#374151" strokeWidth="0.3" />
              <line x1={plotWidth} y1={plotLength + 3.5} x2={plotWidth} y2={plotLength + 6.5} stroke="#374151" strokeWidth="0.3" />
              <text x={plotWidth / 2} y={plotLength + 9} textAnchor="middle" fontSize="3" fill="#374151" fontWeight="bold">{plotWidth} ft</text>

              {/* Length (right) */}
              <line x1={plotWidth + 5} y1="0" x2={plotWidth + 5} y2={plotLength} stroke="#374151" strokeWidth="0.3" />
              <line x1={plotWidth + 3.5} y1="0" x2={plotWidth + 6.5} y2="0" stroke="#374151" strokeWidth="0.3" />
              <line x1={plotWidth + 3.5} y1={plotLength} x2={plotWidth + 6.5} y2={plotLength} stroke="#374151" strokeWidth="0.3" />
              <text x={plotWidth + 9} y={plotLength / 2} textAnchor="middle" fontSize="3" fill="#374151" fontWeight="bold" transform={`rotate(90, ${plotWidth + 9}, ${plotLength / 2})`}>{plotLength} ft</text>

              {/* North arrow */}
              <g transform={`translate(${plotWidth + 5}, -8)`}>
                <line x1="0" y1="4" x2="0" y2="0" stroke="#374151" strokeWidth="0.5" />
                <polygon points="0,-1 -1.2,1.5 0,0.8 1.2,1.5" fill="#374151" />
                <text x="0" y="-2.5" textAnchor="middle" fontSize="3" fill="#374151" fontWeight="bold">N</text>
              </g>

              {/* Rooms */}
              {rooms.map(room => {
                const isSelected = room.id === selectedId;
                const fill = lighten(room.color, 0.72);
                const isOutdoor = room.height === 0 || ["garden", "pool", "courtyard", "terrace", "balcony"].includes(room.type ?? "");
                const roomFill = isOutdoor ? lighten(room.color, 0.45) : fill;

                return (
                  <g key={room.id}>
                    {/* Room rect */}
                    <rect
                      x={room.x} y={room.y}
                      width={room.width} height={room.length}
                      fill={roomFill}
                      stroke={isSelected ? "#6366f1" : room.color}
                      strokeWidth={isSelected ? 0.5 : 0.3}
                      strokeDasharray={isOutdoor ? "1,0.5" : undefined}
                      rx="0.3"
                      style={{ cursor: "grab" }}
                      onPointerDown={e => onRoomPointerDown(e, room)}
                      onClick={e => e.stopPropagation()}
                    />

                    {/* Color accent on left edge */}
                    <rect
                      x={room.x} y={room.y}
                      width={Math.min(0.8, room.width * 0.08)}
                      height={room.length}
                      fill={room.color}
                      style={{ pointerEvents: "none" }}
                    />

                    {/* Selection highlight */}
                    {isSelected && (
                      <rect
                        x={room.x - 0.3} y={room.y - 0.3}
                        width={room.width + 0.6} height={room.length + 0.6}
                        fill="none" stroke="#6366f1" strokeWidth="0.4"
                        strokeDasharray="1.5,0.7"
                        style={{ pointerEvents: "none" }}
                      />
                    )}

                    {/* Room label */}
                    {room.width > 4 && room.length > 4 && (
                      <>
                        <text
                          x={room.x + room.width / 2}
                          y={room.y + room.length / 2 - (room.length > 8 ? 1.5 : 0)}
                          textAnchor="middle"
                          dominantBaseline="middle"
                          fontSize={Math.max(1.8, Math.min(3.2, room.width / (room.name.length * 0.52)))}
                          fontWeight="600"
                          fill="#1e293b"
                          style={{ pointerEvents: "none", userSelect: "none" }}
                        >
                          {room.name.length > 18 && room.width < 14 ? room.name.split(/[\s(/]/)[0] : room.name}
                        </text>
                        {room.length > 7 && (
                          <text
                            x={room.x + room.width / 2}
                            y={room.y + room.length / 2 + 2.5}
                            textAnchor="middle"
                            dominantBaseline="middle"
                            fontSize="1.8"
                            fill="#64748b"
                            style={{ pointerEvents: "none", userSelect: "none" }}
                          >
                            {room.width}×{room.length} ft
                          </text>
                        )}
                      </>
                    )}

                    {/* Resize handle (bottom-right corner) */}
                    {isSelected && (
                      <rect
                        x={room.x + room.width - 2}
                        y={room.y + room.length - 2}
                        width="2.5" height="2.5"
                        fill="#6366f1"
                        rx="0.4"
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

        {/* Status bar */}
        <div className="h-8 bg-white border-t border-gray-200 flex items-center px-4 gap-4 text-xs text-gray-500 shrink-0">
          <span><span className="font-semibold text-gray-700">{rooms.length}</span> rooms</span>
          <span>Built-up: <span className="font-semibold text-gray-700">{Math.round(totalArea)} sq ft</span></span>
          <span>Plot: <span className="font-semibold text-gray-700">{plotWidth}×{plotLength} ft</span></span>
          {selectedRoom && (
            <>
              <div className="h-3 w-px bg-gray-200" />
              <span className="flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-sm inline-block"
                  style={{ background: selectedRoom.color }}
                />
                <span className="font-medium text-gray-700">{selectedRoom.name}</span>
                — {selectedRoom.width}×{selectedRoom.length} ft ({Math.round(selectedRoom.width * selectedRoom.length)} sq ft)
              </span>
            </>
          )}
          <div className="ml-auto flex items-center gap-1 text-gray-400">
            <Move className="w-3 h-3" /> Drag to move · Drag ■ corner to resize
          </div>
        </div>
      </div>

      {/* ── Amenity Panel ────────────────────────────────────────────────── */}
      {showAmenityPanel && (
        <div className="w-64 bg-white border-l border-gray-200 flex flex-col overflow-hidden shrink-0">
          <div className="h-11 border-b border-gray-200 flex items-center px-4 gap-2 shrink-0">
            <Plus className="w-4 h-4 text-primary" />
            <span className="text-sm font-bold text-gray-800">Add to Floor Plan</span>
            <button onClick={() => setShowAmenityPanel(false)} className="ml-auto p-1 hover:bg-gray-100 rounded-md">
              <X className="w-4 h-4 text-gray-400" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-4">
            {AMENITY_GROUPS.map(group => (
              <div key={group.label}>
                <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-2">{group.label}</p>
                <div className="space-y-1">
                  {group.items.map(item => (
                    <button
                      key={item.type}
                      onClick={() => addAmenity(item)}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left hover:bg-gray-50 border border-transparent hover:border-gray-200 transition-all group"
                    >
                      <span className="text-base">{item.emoji}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-gray-700 group-hover:text-primary transition-colors">{item.name}</p>
                        <p className="text-[10px] text-gray-400">{item.w}×{item.l} ft default</p>
                      </div>
                      <span
                        className="w-3 h-3 rounded-sm shrink-0"
                        style={{ background: item.color }}
                      />
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
