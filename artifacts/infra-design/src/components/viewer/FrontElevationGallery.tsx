import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Expand,
  Eye,
  ImageOff,
  Info,
  RefreshCw,
  Ruler,
  TriangleAlert,
  X,
} from "lucide-react";

type FrontElevation = {
  id: string;
  title: string;
  style: string;
  designIntent: string;
  executionSummary: string;
  facadeSystem: string;
  openings: string;
  materials: string;
  costTier: string;
  buildabilityNotes: string;
  imageDataUrl: string;
};

type FrontElevationGalleryProps = {
  uploadId: string;
  plotWidth: number;
  plotLength: number;
  plotStyle: string;
  geoData?: {
    projectName?: string;
    location?: string;
    district?: string;
    localAuthority?: string;
    region?: string;
    state?: string;
    climate?: string;
    applicableRegulations?: string[];
    planningConstraints?: string[];
    designRecommendations?: string[];
    regionalTerms?: string[];
    authorityConfidence?: "specific" | "state-level" | "local-input-needed";
  };
  plotScan?: Record<string, unknown> | null;
};

type GalleryState = "loading" | "ready" | "error";

const BASE_URL = import.meta.env.BASE_URL?.replace(/\/$/, "") || "";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function asText(value: unknown, fallback: string): string {
  return typeof value === "string" && value.trim().length > 0 ? value : fallback;
}

function normaliseElevation(value: unknown, index: number): FrontElevation | null {
  if (!isRecord(value)) return null;
  const imageDataUrl = asText(value.imageDataUrl, "");
  if (!imageDataUrl) return null;

  return {
    id: asText(value.id, `elevation-${index + 1}`),
    title: asText(value.title, `Concept ${String(index + 1).padStart(2, "0")}`),
    style: asText(value.style, "Residential study"),
    designIntent: asText(value.designIntent, "A plot-specific front elevation for this home."),
    executionSummary: asText(value.executionSummary, "A practical facade direction sized around this plot and family home."),
    facadeSystem: asText(value.facadeSystem, "Simple RCC frame with masonry infill, a protected entrance, and a regular parapet."),
    openings: asText(value.openings, "Use repeated window sizes and protect openings from direct sun and rain."),
    materials: asText(value.materials, "Use locally available exterior paint, standard windows, and durable metalwork."),
    costTier: asText(value.costTier, "Family budget"),
    buildabilityNotes: asText(
      value.buildabilityNotes,
      "Measure the actual wall, finished floor level, drainage, and service points before ordering materials.",
    ),
    imageDataUrl,
  };
}

function formatStyle(style: string): string {
  return style
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function getErrorMessage(value: unknown): string {
  if (isRecord(value) && typeof value.message === "string") return value.message;
  if (isRecord(value) && typeof value.error === "string") return value.error;
  return "The front-elevation package could not be generated right now.";
}

function downloadElevation(elevation: FrontElevation) {
  const link = document.createElement("a");
  link.href = elevation.imageDataUrl;
  link.download = `${elevation.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "archai-front-elevation"}.png`;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();
}

function ElevationSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2" aria-label="Loading front elevation options">
      {[0, 1, 2, 3].map((item) => (
        <div
          key={item}
          className="overflow-hidden rounded-[1.35rem] border border-stone-200/80 bg-[#f7f4ef] shadow-[0_14px_36px_rgba(78,61,44,0.06)]"
        >
          <div className="aspect-[4/3] animate-pulse bg-stone-200/70" />
          <div className="space-y-3 p-5">
            <div className="h-3 w-1/3 animate-pulse rounded-full bg-stone-200" />
            <div className="h-6 w-3/4 animate-pulse rounded-full bg-stone-200" />
            <div className="h-3 w-full animate-pulse rounded-full bg-stone-200" />
            <div className="h-3 w-5/6 animate-pulse rounded-full bg-stone-200" />
          </div>
        </div>
      ))}
    </div>
  );
}

function ElevationCard({
  elevation,
  index,
  onPreview,
  onDownload,
}: {
  elevation: FrontElevation;
  index: number;
  onPreview: (elevation: FrontElevation) => void;
  onDownload: (elevation: FrontElevation) => void;
}) {
  return (
    <article className="group overflow-hidden rounded-[1.35rem] border border-stone-200/90 bg-[#fbfaf7] shadow-[0_14px_36px_rgba(78,61,44,0.07)] transition-transform duration-300 hover:-translate-y-1">
      <div className="relative aspect-[4/3] overflow-hidden bg-stone-200">
        <img
          src={elevation.imageDataUrl}
          alt={`${elevation.title} front elevation concept`}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.025]"
          loading={index < 2 ? "eager" : "lazy"}
        />
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between p-4">
          <span className="bg-[#f8f4ec]/90 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#6d5c4b] backdrop-blur-sm">
            Study {String(index + 1).padStart(2, "0")}
          </span>
          <span className="bg-[#302e2a]/85 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.13em] text-[#f8f4ec] backdrop-blur-sm">
            Plot fit
          </span>
        </div>
        <div className="absolute inset-x-0 bottom-0 flex justify-end gap-2 bg-gradient-to-t from-[#211f1c]/75 to-transparent p-4 pt-12 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
          <button
            type="button"
            onClick={() => onPreview(elevation)}
            className="inline-flex items-center gap-2 rounded-full border border-white/35 bg-[#f8f4ec]/95 px-3.5 py-2 text-xs font-semibold text-[#302e2a] shadow-lg transition-colors hover:bg-white focus:outline-none focus:ring-2 focus:ring-[#d36c47] focus:ring-offset-2 focus:ring-offset-transparent"
          >
            <Expand className="h-3.5 w-3.5" />
            Preview
          </button>
          <button
            type="button"
            onClick={() => onDownload(elevation)}
            className="inline-flex items-center gap-2 rounded-full border border-white/35 bg-[#302e2a]/95 px-3.5 py-2 text-xs font-semibold text-[#f8f4ec] shadow-lg transition-colors hover:bg-[#49443e] focus:outline-none focus:ring-2 focus:ring-[#d36c47] focus:ring-offset-2 focus:ring-offset-transparent"
          >
            <Download className="h-3.5 w-3.5" />
            Save
          </button>
        </div>
      </div>

      <div className="p-5">
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <p className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-[0.15em] text-[#d36c47]">
              {formatStyle(elevation.style)}
            </p>
            <h3 className="font-display text-xl font-semibold leading-tight text-[#302e2a]">{elevation.title}</h3>
          </div>
          <button
            type="button"
            onClick={() => onPreview(elevation)}
            aria-label={`Preview ${elevation.title}`}
            className="mt-0.5 rounded-full border border-stone-200 p-2 text-[#776c60] transition-colors hover:border-[#d36c47]/40 hover:bg-[#fff4ed] hover:text-[#b95435] focus:outline-none focus:ring-2 focus:ring-[#d36c47]"
          >
            <ArrowUpRight className="h-4 w-4" />
          </button>
        </div>
        <p className="text-sm leading-relaxed text-[#625b53]">{elevation.designIntent}</p>
        <div className="mt-4 rounded-xl border border-[#eadfd1] bg-[#f7f1e8] p-3.5">
          <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.13em] text-[#795d49]">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#b66a43]" />
            Why this works
          </div>
          <p className="text-xs leading-relaxed text-[#625b53]">{elevation.executionSummary}</p>
        </div>
        <div className="mt-3 grid gap-2 text-xs leading-relaxed text-[#756c64]">
          <p><span className="font-semibold text-[#51483f]">Structure:</span> {elevation.facadeSystem}</p>
          <p><span className="font-semibold text-[#51483f]">Openings:</span> {elevation.openings}</p>
          <p><span className="font-semibold text-[#51483f]">Materials:</span> {elevation.materials}</p>
        </div>
        <div className="mt-4 border-t border-dashed border-stone-200 pt-3">
          <div className="mb-1.5 flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-[0.13em] text-[#88796a]">
            <span className="inline-flex items-center gap-1.5"><Ruler className="h-3.5 w-3.5" /> Family budget</span>
            <span className="rounded-full bg-[#fff1e9] px-2 py-1 text-[#b95435]">{elevation.costTier}</span>
          </div>
          <p className="text-xs leading-relaxed text-[#756c64]">{elevation.buildabilityNotes}</p>
        </div>
      </div>
    </article>
  );
}

function EmptyState({ onGenerate }: { onGenerate: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[1.35rem] border border-dashed border-stone-300 bg-[#f7f4ef] px-6 py-16 text-center">
      <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-[#d36c47]/20 bg-[#fff1e9] text-[#c45f3d]">
        <ImageOff className="h-7 w-7" />
      </div>
      <h3 className="font-display text-2xl font-semibold text-[#302e2a]">No studies came back</h3>
       <p className="mt-2 max-w-md text-sm leading-relaxed text-[#70675e]">
         The plot brief is ready, but the front-elevation options were empty. Generate the set again to continue.
      </p>
      <button
        type="button"
        onClick={onGenerate}
        className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#302e2a] px-5 py-2.5 text-sm font-semibold text-[#fbf7ef] transition-colors hover:bg-[#514a43] focus:outline-none focus:ring-2 focus:ring-[#d36c47] focus:ring-offset-2"
      >
        <RefreshCw className="h-4 w-4" />
         Generate options
      </button>
    </div>
  );
}

export function FrontElevationGallery({
  uploadId,
  plotWidth,
  plotLength,
  plotStyle,
  geoData,
  plotScan,
}: FrontElevationGalleryProps) {
  const [state, setState] = useState<GalleryState>("loading");
  const [elevations, setElevations] = useState<FrontElevation[]>([]);
  const [errorMessage, setErrorMessage] = useState("");
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [selectedElevation, setSelectedElevation] = useState<FrontElevation | null>(null);

  const locationLabel = useMemo(() => {
    const values = [geoData?.location, geoData?.district, geoData?.region, geoData?.climate].filter(Boolean);
    return values.join(" · ");
  }, [geoData?.climate, geoData?.district, geoData?.location, geoData?.region]);

  const generateElevations = useCallback(async () => {
    setErrorMessage("");
    setState("loading");
    setIsRegenerating(true);

    try {
      const body: { count: number; plotScan?: Record<string, unknown> } = { count: 5 };
      if (plotScan) body.plotScan = plotScan;

      const response = await fetch(
        `${BASE_URL}/api/plots/${encodeURIComponent(uploadId)}/front-elevations`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
      );
      const payload: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(getErrorMessage(payload));
      }

      const rawElevations = isRecord(payload) && Array.isArray(payload.elevations) ? payload.elevations : [];
      setElevations(rawElevations.map(normaliseElevation).filter((item): item is FrontElevation => item !== null));
      setState("ready");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "The front-elevation package could not be generated right now.");
      setState("error");
    } finally {
      setIsRegenerating(false);
    }
  }, [plotScan, uploadId]);

  useEffect(() => {
    void generateElevations();
  }, [generateElevations]);

  useEffect(() => {
    if (!selectedElevation) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelectedElevation(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedElevation]);

  const headerMeta = [plotStyle || "Residential", locationLabel].filter(Boolean).join(" · ");
  const isPartial = state === "ready" && elevations.length > 0 && elevations.length < 5;

  return (
    <section className="relative overflow-hidden rounded-[1.75rem] border border-stone-200/90 bg-[#fbfaf7] text-[#302e2a] shadow-[0_20px_60px_rgba(78,61,44,0.08)]">
      <div className="pointer-events-none absolute right-0 top-0 h-48 w-48 translate-x-1/3 -translate-y-1/3 rounded-full bg-[#f2c6ad]/25 blur-3xl" />

      <header className="relative border-b border-stone-200/90 px-5 py-6 sm:px-8 sm:py-7">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="mb-3 flex items-center gap-2 text-[#c45f3d]">
              <span className="h-px w-8 bg-[#d36c47]" />
               <span className="font-mono text-[10px] font-bold uppercase tracking-[0.2em]">Self-build facade planner / 01</span>
            </div>
            <div className="flex flex-wrap items-start gap-x-4 gap-y-2">
              <h2 className="font-display text-3xl font-semibold tracking-[-0.03em] text-[#302e2a] sm:text-4xl">
                Front elevation gallery
              </h2>
              <span className="mt-1 inline-flex items-center gap-1.5 rounded-full border border-[#e3d8c9] bg-[#f7f0e5] px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#766555]">
                <Check className="h-3 w-3 text-[#b66a43]" />
                 5 options
              </span>
            </div>
             <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#70675e]">
               Five practical front-elevation options for your {plotWidth} × {plotLength} ft plot, with a builder brief, material direction, and family-budget guidance for each.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
             <div className="hidden items-center gap-2 border-r border-stone-200 pr-4 sm:flex">
              <Ruler className="h-4 w-4 text-[#b66a43]" />
              <div>
               <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#988979]">Your plot brief</p>
                <p className="text-xs font-semibold text-[#51483f]">{headerMeta}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void generateElevations()}
              disabled={isRegenerating}
              className="inline-flex items-center gap-2 rounded-full border border-[#d7cbbc] bg-[#fbfaf7] px-4 py-2.5 text-xs font-semibold text-[#51483f] transition-colors hover:border-[#c98361] hover:bg-[#fff5ed] disabled:cursor-wait disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-[#d36c47] focus:ring-offset-2"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isRegenerating ? "animate-spin" : ""}`} />
              {isRegenerating && state === "loading" ? "Generating" : "Regenerate"}
            </button>
          </div>
        </div>
      </header>

      <div className="relative px-5 py-6 sm:px-8 sm:py-8">
        <div className="mb-6 rounded-2xl border border-[#d9e4ee] bg-[#f3f8fc] px-4 py-4 sm:px-5">
          <div className="flex items-start gap-3">
            <ClipboardCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#4e789b]" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold uppercase tracking-[0.1em] text-[#496b88]">Jurisdiction-aware design brief</p>
              <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-[#526575]">
                <span className="rounded-full bg-white px-2.5 py-1">{geoData?.projectName || "Project"}</span>
                <span className="text-[#91a6b7]">↓</span>
                <span className="rounded-full bg-white px-2.5 py-1">{geoData?.location || "Location not specified"}</span>
                <span className="text-[#91a6b7]">↓</span>
                <span className="rounded-full bg-white px-2.5 py-1">{geoData?.state || "State"}</span>
                <span className="text-[#91a6b7]">↓</span>
                <span className="rounded-full bg-white px-2.5 py-1">{geoData?.district || "District not specified"}</span>
                <span className="text-[#91a6b7]">↓</span>
                <span className="rounded-full bg-white px-2.5 py-1">{geoData?.localAuthority || "Local authority not specified"}</span>
              </div>
              {geoData?.regionalTerms?.length ? (
                <p className="mt-3 text-xs leading-relaxed text-[#627689]">
                  Local vocabulary: <span className="font-semibold text-[#496b88]">{geoData.regionalTerms.join(" · ")}</span>
                </p>
              ) : null}
            </div>
          </div>
          {geoData?.applicableRegulations?.length ? (
            <details className="mt-3 border-t border-[#d9e4ee] pt-3">
              <summary className="cursor-pointer text-xs font-semibold text-[#496b88]">Applicable regulations and planning constraints</summary>
              <div className="mt-3 grid gap-3 text-xs leading-relaxed text-[#627689] md:grid-cols-2">
                <div>
                  <p className="mb-1 font-bold uppercase tracking-[0.1em] text-[#7190a8]">Regulations</p>
                  <ul className="list-disc space-y-1 pl-4">{geoData.applicableRegulations.map((item) => <li key={item}>{item}</li>)}</ul>
                </div>
                <div>
                  <p className="mb-1 font-bold uppercase tracking-[0.1em] text-[#7190a8]">Constraints</p>
                  <ul className="list-disc space-y-1 pl-4">{(geoData.planningConstraints ?? []).map((item) => <li key={item}>{item}</li>)}</ul>
                </div>
              </div>
            </details>
          ) : null}
        </div>

         <div className="mb-6 flex flex-col gap-4 rounded-2xl border border-[#eadfd1] bg-[#f7f1e8] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#fff9f0] text-[#bf6845]">
               <ClipboardCheck className="h-4 w-4" />
            </div>
            <div>
               <p className="text-xs font-bold uppercase tracking-[0.1em] text-[#795d49]">Your self-build front package</p>
              <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[#766b61]">
                 Choose the look that fits your family and budget. Each option includes practical facade instructions. Before work starts, re-measure the site and check your town’s setback, height, drainage, and utility rules.
              </p>
            </div>
          </div>
          <Info className="hidden h-4 w-4 shrink-0 text-[#b99b82] sm:block" />
        </div>

        {state === "loading" && <ElevationSkeleton />}

        {state === "error" && (
          <div className="flex flex-col items-center justify-center rounded-[1.35rem] border border-[#e8c7bc] bg-[#fff5f1] px-6 py-16 text-center">
            <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-[#fce4da] text-[#c45f3d]">
              <TriangleAlert className="h-6 w-6" />
            </div>
            <h3 className="font-display text-2xl font-semibold text-[#49352d]">The package needs another pass</h3>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-[#7f6257]">
              {errorMessage || "We could not reach the elevation service. Your plot brief is still safe."}
            </p>
            <button
              type="button"
              onClick={() => void generateElevations()}
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#c45f3d] px-5 py-2.5 text-sm font-semibold text-[#fff9f0] transition-colors hover:bg-[#a94e31] focus:outline-none focus:ring-2 focus:ring-[#c45f3d] focus:ring-offset-2"
            >
              <RefreshCw className="h-4 w-4" />
              Try again
            </button>
          </div>
        )}

        {state === "ready" && elevations.length === 0 && <EmptyState onGenerate={() => void generateElevations()} />}

        {state === "ready" && elevations.length > 0 && (
          <>
            {isPartial && (
              <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-[#ead9b4] bg-[#fff8e9] px-4 py-3 text-xs leading-relaxed text-[#785f31]" role="status">
                <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#bb8633]" />
                <span>
                   {elevations.length} of 5 options are ready. The available options are shown below; regenerate when you want the full set.
                </span>
              </div>
            )}
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {elevations.map((elevation, index) => (
                <ElevationCard
                  key={elevation.id}
                  elevation={elevation}
                  index={index}
                  onPreview={setSelectedElevation}
                  onDownload={downloadElevation}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {selectedElevation && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#211f1c]/85 p-4 backdrop-blur-sm sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label={`${selectedElevation.title} preview`}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedElevation(null);
          }}
        >
          <div className="relative flex max-h-full w-full max-w-6xl flex-col overflow-hidden rounded-[1.35rem] bg-[#f8f4ec] shadow-2xl">
            <div className="flex items-center justify-between gap-4 border-b border-stone-200 px-4 py-3 sm:px-6">
              <div className="min-w-0">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#c45f3d]">
                  {formatStyle(selectedElevation.style)}
                </p>
                <h3 className="truncate font-display text-xl font-semibold text-[#302e2a]">{selectedElevation.title}</h3>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => downloadElevation(selectedElevation)}
                  className="inline-flex items-center gap-2 rounded-full border border-stone-300 px-3 py-2 text-xs font-semibold text-[#51483f] transition-colors hover:bg-white focus:outline-none focus:ring-2 focus:ring-[#d36c47]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Download</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedElevation(null)}
                  aria-label="Close preview"
                  className="rounded-full border border-stone-300 p-2 text-[#51483f] transition-colors hover:bg-white focus:outline-none focus:ring-2 focus:ring-[#d36c47]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="min-h-0 overflow-auto bg-[#dcd6cc] p-3 sm:p-6">
              <img
                src={selectedElevation.imageDataUrl}
                alt={`${selectedElevation.title} enlarged front elevation concept`}
                className="mx-auto max-h-[72vh] w-auto max-w-full rounded-lg object-contain shadow-[0_18px_40px_rgba(45,39,33,0.18)]"
              />
            </div>
            <div className="flex items-start gap-3 border-t border-stone-200 bg-[#f8f4ec] px-4 py-3 text-xs leading-relaxed text-[#70675e] sm:px-6">
              <Eye className="mt-0.5 h-4 w-4 shrink-0 text-[#b66a43]" />
               <span>{selectedElevation.designIntent} Use the builder brief below the image to discuss quantities, local rates, and execution with your contractor or mason.</span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default FrontElevationGallery;