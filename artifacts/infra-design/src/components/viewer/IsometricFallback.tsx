import { useMemo } from "react";

type Room = {
  name: string; x: number; y: number; width: number; length: number;
  height: number; color?: string; type?: string;
};
type Route = {
  id: string; x: number; y: number; endX?: number; endY?: number;
  color?: string; description?: string;
};

interface IsometricFallbackProps {
  template: { plotWidth: number; plotLength: number; name?: string; style?: string; rooms: Room[] };
  electrical: Route[];
  plumbing: Route[];
}

const project = (x: number, y: number): [number, number] => [(x - y) * .88, (x + y) * .44];
const xy = (point: [number, number]) => point.join(",");
const points = (...positions: [number, number][]) => positions.map(xy).join(" ");
const lift = (p: [number, number], h: number): [number, number] => [p[0], p[1] - h];
const isOpen = (r: Room) => r.height === 0 ||
  /garden|lawn|pool|courtyard|terrace|balcony|parking|chowk|mutram|uthon|angan|nadumuttam/.test(`${r.name} ${r.type ?? ""}`.toLowerCase());
const floorKind = (r: Room) => {
  const text = `${r.name} ${r.type ?? ""}`.toLowerCase();
  if (/pool|swim/.test(text)) return "water";
  if (/garden|lawn/.test(text)) return "grass";
  if (/bed|study|living|drawing|family/.test(text)) return "wood";
  if (/courtyard|terrace|balcony|parking|porch/.test(text)) return "stone";
  return "tile";
};
const safeColor = (color?: string) => color && /^#[\da-f]{3}(?:[\da-f]{3})?$/i.test(color) ? color : "#bda994";

export function IsometricFallback({ template, electrical, plumbing }: IsometricFallbackProps) {
  const { plotWidth: w, plotLength: l } = template;
  const valid = Number.isFinite(w) && Number.isFinite(l) && w > 0 && l > 0;
  const bounds = useMemo(() => {
    const corners = [project(0, 0), project(w, 0), project(w, l), project(0, l)];
    const xs = corners.map(p => p[0]), ys = corners.map(p => p[1]);
    const pad = Math.max(12, Math.min(25, Math.max(w, l) * .14));
    return { x: Math.min(...xs) - pad, y: Math.min(...ys) - pad - 11,
      width: Math.max(...xs) - Math.min(...xs) + pad * 2,
      height: Math.max(...ys) - Math.min(...ys) + pad * 2 + 11 };
  }, [w, l]);
  if (!valid) return <div className="flex h-full items-center justify-center p-8 text-center text-sm text-stone-700">
    A plot outline is not available for this concept.
  </div>;

  const plot = [project(0, 0), project(w, 0), project(w, l), project(0, l)];
  const sortedRooms = [...template.rooms].filter(r =>
    [r.x, r.y, r.width, r.length].every(Number.isFinite) && r.width > 0 && r.length > 0
  ).sort((a, b) => (a.x + a.y) - (b.x + b.y));

  const routes = (items: Route[], kind: "electrical" | "plumbing") =>
    items.filter(item => Number.isFinite(item.x) && Number.isFinite(item.y)).map((item, i) => {
      const start = lift(project(item.x, item.y), 1.2);
      const end = item.endX !== undefined && item.endY !== undefined &&
        Number.isFinite(item.endX) && Number.isFinite(item.endY)
        ? lift(project(item.endX, item.endY), 1.2) : null;
      const color = safeColor(item.color) === "#bda994" ? (kind === "electrical" ? "#a4541e" : "#176b86") : safeColor(item.color);
      return <g key={`${kind}-${item.id}-${i}`}>
        <title>{item.description || kind}</title>
        {end && <><line x1={start[0]} y1={start[1]} x2={end[0]} y2={end[1]}
          stroke="#f6f1e6" strokeWidth="2.2" strokeLinecap="round" />
          <line x1={start[0]} y1={start[1]} x2={end[0]} y2={end[1]}
            stroke={color} strokeWidth="1.3" strokeDasharray={kind === "electrical" ? "2.3 1.2" : "none"} strokeLinecap="round" /></>}
        <circle cx={start[0]} cy={start[1]} r="1.5" fill="#f6f1e6" stroke={color} strokeWidth="1" />
        {end && <circle cx={end[0]} cy={end[1]} r="1" fill={color} />}
      </g>;
    });

  return <div className="absolute inset-0 flex flex-col overflow-hidden bg-[#dce1d9]">
    <div className="relative min-h-0 flex-1 bg-[radial-gradient(ellipse_at_50%_38%,#f0efe7_0%,#d4ded7_80%)]">
      <svg className="h-full w-full" viewBox={`${bounds.x} ${bounds.y} ${bounds.width} ${bounds.height}`}
        preserveAspectRatio="xMidYMid meet" role="img"
        aria-label={`Conceptual isometric cutaway for ${template.name || "this plot"}, using the supplied room layout`}>
        <defs>
          <pattern id="fallback-tile" width="7" height="7" patternUnits="userSpaceOnUse">
            <path d="M7 0H0V7" fill="none" stroke="#76695d" strokeOpacity=".28" strokeWidth=".25" />
            <path d="M.8 .8h5" stroke="#fff6e7" strokeOpacity=".45" strokeWidth=".32" />
          </pattern>
          <pattern id="fallback-wood" width="11" height="4" patternUnits="userSpaceOnUse">
            <path d="M0 0h11M5 0v4M0 4h11" fill="none" stroke="#674f3d" strokeOpacity=".32" strokeWidth=".24" />
            <path d="M0 1.2h11" stroke="#fff4db" strokeOpacity=".27" strokeWidth=".25" />
          </pattern>
          <pattern id="fallback-stone" width="13" height="8" patternUnits="userSpaceOnUse">
            <path d="M0 0h13M0 8h13M6 0v8" fill="none" stroke="#7b6d5c" strokeOpacity=".25" strokeWidth=".3" />
          </pattern>
          <pattern id="fallback-grass" width="5" height="5" patternUnits="userSpaceOnUse">
            <path d="m1 3 1-1m1 2 1-2" fill="none" stroke="#315948" strokeOpacity=".43" strokeWidth=".5" />
          </pattern>
          <pattern id="fallback-water" width="14" height="9" patternUnits="userSpaceOnUse">
            <path d="M1 3c3-2 4 2 7 0s4 0 5 0M0 7c3-2 4 2 7 0s4 0 6 0" fill="none" stroke="#effef6" strokeOpacity=".59" strokeWidth=".55" />
          </pattern>
          <filter id="fallback-shadow" x="-35%" y="-55%" width="170%" height="220%">
            <feGaussianBlur stdDeviation="3.5" />
          </filter>
        </defs>
        <polygon points={points(...plot.map(p => lift(p, -5)))} fill="#52665e" opacity=".26" filter="url(#fallback-shadow)" />
        <polygon points={points(plot[1], plot[2], lift(plot[2], -3), lift(plot[1], -3))} fill="#a9947a" />
        <polygon points={points(plot[2], plot[3], lift(plot[3], -3), lift(plot[2], -3))} fill="#897e6e" />
        <polygon points={points(...plot)} fill="#eee7d7" stroke="#988b76" strokeWidth=".8" />
        {sortedRooms.map((r, i) => {
          const a = project(r.x, r.y), b = project(r.x + r.width, r.y);
          const c = project(r.x + r.width, r.y + r.length), d = project(r.x, r.y + r.length);
          const h = isOpen(r) ? 0 : Math.min(8.5, Math.max(4, r.height * .55));
          const kind = floorKind(r), color = safeColor(r.color);
          const center = project(r.x + r.width / 2, r.y + r.length / 2);
          const short = Math.min(r.width, r.length) < 7;
           const label = r.name.length > 18 ? `${r.name.slice(0, 16)}…` : r.name;
           const labelWidth = Math.min(short ? 12 : 18, Math.max(7, label.length * .96 + 2));
          return <g key={`${r.name}-${i}`}>
            <title>{r.name}</title>
            <polygon points={points(a, b, c, d)} fill={color} fillOpacity=".53" stroke="#857969" strokeWidth=".5" />
            <polygon points={points(a, b, c, d)} fill={`url(#fallback-${kind})`} />
            {h > 0 && <>
              <polygon points={points(a, b, lift(b, h), lift(a, h))} fill="#e8ddc8" fillOpacity=".91" stroke="#ab9c83" strokeWidth=".4" />
              <polygon points={points(a, d, lift(d, h), lift(a, h))} fill="#cbbda6" fillOpacity=".94" stroke="#a5967e" strokeWidth=".4" />
              <polyline points={points(lift(b, h), lift(a, h), lift(d, h))} fill="none" stroke="#8d7760" strokeWidth="1" />
              {r.width > 9 && <g>
                <polygon points={points(
                  lift(project(r.x + r.width * .32, r.y), h * .35),
                  lift(project(r.x + r.width * .68, r.y), h * .35),
                  lift(project(r.x + r.width * .68, r.y), h * .72),
                  lift(project(r.x + r.width * .32, r.y), h * .72)
                )} fill="#8fb4b1" fillOpacity=".66" stroke="#7d715e" strokeWidth=".5" />
                <line x1={project(r.x + r.width * .5, r.y)[0]} y1={project(r.x + r.width * .5, r.y)[1] - h * .72}
                  x2={project(r.x + r.width * .5, r.y)[0]} y2={project(r.x + r.width * .5, r.y)[1] - h * .35}
                  stroke="#7d715e" strokeWidth=".4" />
              </g>}
              {r.length > 9 && <polygon points={points(
                lift(project(r.x, r.y + r.length * .33), h * .35),
                lift(project(r.x, r.y + r.length * .65), h * .35),
                lift(project(r.x, r.y + r.length * .65), h * .7),
                lift(project(r.x, r.y + r.length * .33), h * .7)
              )} fill="#8fb4b1" fillOpacity=".63" stroke="#7d715e" strokeWidth=".5" />}
            </>}
            <polyline points={points(b, c, d)} fill="none" stroke="#766b5d" strokeOpacity=".8" strokeWidth=".8" />
            <g transform={`translate(${center[0]} ${center[1] - (h ? .7 : 0)})`}>
              <rect x={-labelWidth / 2} y="-1.9"
                width={labelWidth} height="3.8" rx=".9"
                fill="#f7f3e9" fillOpacity=".94" stroke="#b7a68b" strokeWidth=".25" />
              <text textAnchor="middle" dominantBaseline="central" fill="#263d3a"
                fontFamily="system-ui, sans-serif" fontWeight="700" fontSize="1.55"
                textLength={short || label.length > 18 ? labelWidth - 1 : undefined}
                lengthAdjust="spacingAndGlyphs">{label}</text>
            </g>
          </g>;
        })}
        <polyline points={points(...plot, plot[0])} fill="none" stroke="#847b68" strokeWidth="1.1" />
        {routes(electrical, "electrical")}
        {routes(plumbing, "plumbing")}
      </svg>
      <div className="pointer-events-none absolute bottom-3 left-3 rounded-lg border border-[#c8c3b6] bg-[#f8f5ed]/95 px-3 py-2 text-[10px] font-semibold text-[#3f514b] shadow-sm sm:bottom-5 sm:left-5 sm:text-xs">
        Plot: {w} × {l} ft <span className="mx-1 text-[#9aab9e]">/</span> {template.rooms.length} spaces
      </div>
    </div>
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-5 gap-y-1.5 border-t border-[#c1cabf] bg-[#f5f3eb] px-4 py-3 sm:px-6">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#60746b]">Conceptual SVG fallback</p>
        <p className="text-xs font-semibold text-[#2d4139] sm:text-sm">{template.name || "Room-by-room plot concept"}</p>
      </div>
      <p className="max-w-md text-[10px] leading-relaxed text-[#697970] sm:text-xs">
        WebGL is unavailable in this browser. This cutaway follows the supplied room layout; openings and finishes are illustrative, not construction or permit drawings.
      </p>
    </div>
  </div>;
}