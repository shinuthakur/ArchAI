import { useState, Suspense, useEffect, useRef, useCallback, useMemo } from "react";
import { useParams, Link } from "wouter";
import { Canvas } from "@react-three/fiber";
import {
  Download, Share2, Layers, Home, Zap, Droplets, ArrowLeft, Lock,
  FileText, IndianRupee, Info, Loader2, Brain, Sparkles, CheckCircle2,
  LayoutGrid, Lightbulb, ChevronRight, Wind, Sun, TrendingUp,
  Shield, HardHat, MapPin, TriangleAlert, FlaskConical, ThermometerSun,
  FileDown
} from "lucide-react";
import { useDesignDetails } from "@/hooks/use-infra-api";
import { ThreeScene } from "@/components/viewer/ThreeScene";
import { formatCurrency } from "@/lib/utils";
import { generateCADReport } from "@/lib/generateCAD";
import FloorPlanEditor, { type EditorRoom } from "@/components/editor/FloorPlanEditor";

type AnalysisData = {
  spaceScore: number;
  vastuScore: number;
  lightScore: number;
  plotSummary: string;
  insights: string[];
  alternatives: { name: string; description: string; benefit: string }[];
  proTips: string[];
  vastuNotes: string;
  materialRec: string;
  foundationNote?: string;
};

type SoilData = {
  type: string;
  label: string;
  foundation: string;
  depth: string;
  bearing: string;
  warnings: string[];
  costImpact: string;
  description: string;
};

type GeoData = {
  region: string;
  state: string;
  climate: string;
  latitude?: number;
  longitude?: number;
};

function ScoreMeter({ value, label, icon, color }: { value: number; label: string; icon: React.ReactNode; color: string }) {
  const [displayed, setDisplayed] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      let start = 0;
      const step = Math.ceil(value / 40);
      const interval = setInterval(() => {
        start = Math.min(start + step, value);
        setDisplayed(start);
        if (start >= value) clearInterval(interval);
      }, 25);
      return () => clearInterval(interval);
    }, 300);
    return () => clearTimeout(timer);
  }, [value]);

  const circumference = 2 * Math.PI * 28;
  const offset = circumference - (displayed / 100) * circumference;

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative w-20 h-20">
        <svg className="w-20 h-20 -rotate-90" viewBox="0 0 64 64">
          <circle cx="32" cy="32" r="28" fill="none" stroke="#f1f5f9" strokeWidth="6" />
          <circle cx="32" cy="32" r="28" fill="none" stroke={color} strokeWidth="6"
            strokeDasharray={circumference} strokeDashoffset={offset}
            strokeLinecap="round" style={{ transition: "stroke-dashoffset 0.03s" }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-sm font-bold text-gray-800">{displayed}</span>
        </div>
      </div>
      <div className="flex items-center gap-1 text-xs text-gray-600 font-medium">
        {icon}<span>{label}</span>
      </div>
    </div>
  );
}

function AIArchitectReport({
  uploadId,
  template,
  soilData,
  geoData,
  onAnalysisReady,
}: {
  uploadId: string;
  template: { plotWidth: number; plotLength: number; style: string; name: string };
  soilData: SoilData | null;
  geoData: GeoData | null;
  onAnalysisReady?: (a: AnalysisData) => void;
}) {
  const [analysis, setAnalysis] = useState<AnalysisData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [activeAlt, setActiveAlt] = useState(0);
  const hasFetched = useRef(false);

  useEffect(() => {
    if (hasFetched.current) return;
    hasFetched.current = true;

    const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "") || "";
    fetch(`${BASE}/api/plots/${uploadId}/analyze`, { method: "POST" })
      .then((r) => r.json())
      .then((d) => {
        if (d.analysis) {
          setAnalysis(d.analysis);
          onAnalysisReady?.(d.analysis);
        } else setError(true);
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [uploadId]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-5 px-8 text-center">
        <div className="relative">
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
            <Brain className="w-8 h-8 text-primary" />
          </div>
          <span className="absolute -top-1 -right-1 flex h-4 w-4">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
            <span className="relative inline-flex rounded-full h-4 w-4 bg-primary"></span>
          </span>
        </div>
        <div>
          <h3 className="font-bold text-gray-800 text-lg">ArchAI is analyzing your plot</h3>
          <p className="text-gray-500 text-sm mt-1">Cross-referencing soil data, climate zone, and millions of Indian home blueprints…</p>
        </div>
        <div className="w-full max-w-xs space-y-3 mt-2">
          {[
            "Measuring space efficiency…",
            "Checking Vastu compliance…",
            "Analyzing soil & foundation type…",
            "Generating layout alternatives…",
          ].map((t, i) => (
            <div key={i} className="flex items-center gap-3 text-sm text-left">
              <Loader2 className="w-4 h-4 animate-spin text-primary shrink-0" />
              <span className="text-gray-600">{t}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error || !analysis) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4 px-8 text-center">
        <Brain className="w-12 h-12 text-gray-300" />
        <p className="text-gray-500 text-sm">AI analysis unavailable. Please check your connection and try again.</p>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto custom-scrollbar bg-white">
      {/* Header */}
      <div className="sticky top-0 bg-white border-b border-gray-100 px-5 py-3 flex items-center gap-2 z-10">
        <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-primary to-violet-600 flex items-center justify-center">
          <Sparkles className="w-4 h-4 text-white" />
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-primary">ArchAI Report</p>
          <p className="text-[10px] text-gray-400">
            {template.plotWidth}×{template.plotLength} ft · {template.style.replace(/_/g, " ")}
          </p>
        </div>
        <div className="ml-auto flex items-center gap-1.5 bg-green-50 text-green-700 text-[10px] font-semibold px-2.5 py-1 rounded-full border border-green-200">
          <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
          AI Generated
        </div>
      </div>

      {/* Geo + Soil badges */}
      {(geoData || soilData) && (
        <div className="px-5 pt-3 flex flex-wrap gap-2">
          {geoData?.region && (
            <span className="flex items-center gap-1 px-2.5 py-1 bg-blue-50 text-blue-700 border border-blue-100 rounded-full text-[11px] font-semibold">
              <MapPin className="w-3 h-3" /> {geoData.region}{geoData.state ? ` · ${geoData.state}` : ""}
            </span>
          )}
          {geoData?.climate && (
            <span className="flex items-center gap-1 px-2.5 py-1 bg-amber-50 text-amber-700 border border-amber-100 rounded-full text-[11px] font-semibold">
              <ThermometerSun className="w-3 h-3" /> {geoData.climate}
            </span>
          )}
          {soilData && (
            <span className="flex items-center gap-1 px-2.5 py-1 bg-stone-100 text-stone-700 border border-stone-200 rounded-full text-[11px] font-semibold">
              <FlaskConical className="w-3 h-3" /> {soilData.label}
            </span>
          )}
        </div>
      )}

      <div className="px-5 py-4 space-y-5">

        {/* Score Meters */}
        <div className="bg-gradient-to-br from-slate-50 to-white border border-gray-100 rounded-2xl p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-4">Your Plot Score Card</p>
          <div className="flex justify-around">
            <ScoreMeter value={analysis.spaceScore} label="Space Efficiency" icon={<TrendingUp className="w-3 h-3" />} color="#6366f1" />
            <ScoreMeter value={analysis.vastuScore} label="Vastu Compliance" icon={<Shield className="w-3 h-3" />} color="#10b981" />
            <ScoreMeter value={analysis.lightScore} label="Natural Light" icon={<Sun className="w-3 h-3" />} color="#f59e0b" />
          </div>
        </div>

        {/* Plot Summary */}
        <div className="bg-indigo-50/60 border border-indigo-100 rounded-2xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <Brain className="w-4 h-4 text-indigo-600" />
            <span className="text-xs font-bold text-indigo-700 uppercase tracking-wider">AI Plot Analysis</span>
          </div>
          <p className="text-sm text-gray-700 leading-relaxed">{analysis.plotSummary}</p>
          <div className="mt-3 space-y-2">
            {analysis.insights.map((insight, i) => (
              <div key={i} className="flex items-start gap-2.5 text-sm text-gray-600">
                <CheckCircle2 className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
                <span className="leading-snug">{insight}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Foundation Note */}
        {analysis.foundationNote && (
          <div className="bg-orange-50 border border-orange-200 rounded-2xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <HardHat className="w-4 h-4 text-orange-600" />
              <span className="text-xs font-bold text-orange-700 uppercase tracking-wider">Foundation Directive</span>
            </div>
            <p className="text-sm text-orange-900/80 leading-relaxed">{analysis.foundationNote}</p>
          </div>
        )}

        {/* Alternative Layouts */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <LayoutGrid className="w-4 h-4 text-gray-500" />
            <span className="text-sm font-bold text-gray-700">3 Alternative Layouts for Your Plot</span>
          </div>
          <div className="flex gap-2 mb-3">
            {analysis.alternatives.map((_, i) => (
              <button key={i} onClick={() => setActiveAlt(i)}
                className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all ${activeAlt === i ? "bg-primary text-white shadow-md shadow-primary/20" : "bg-gray-100 text-gray-500 hover:bg-gray-200"}`}
              >
                Layout {i + 1}
              </button>
            ))}
          </div>
          {analysis.alternatives[activeAlt] && (
            <div className="bg-white border border-gray-200 rounded-2xl p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3 mb-2">
                <h4 className="font-bold text-gray-800 text-sm">{analysis.alternatives[activeAlt].name}</h4>
                <span className="text-[10px] font-bold bg-primary/10 text-primary px-2 py-1 rounded-full shrink-0 leading-tight">{analysis.alternatives[activeAlt].benefit}</span>
              </div>
              <p className="text-sm text-gray-600 leading-relaxed">{analysis.alternatives[activeAlt].description}</p>
              <button
                className="mt-3 w-full py-2 text-xs font-semibold text-primary border border-primary/30 rounded-xl hover:bg-primary hover:text-white transition-all flex items-center justify-center gap-1.5"
                onClick={() => {}}
              >
                Explore this layout <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Pro Tips */}
        <div className="bg-amber-50 border border-amber-100 rounded-2xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <Lightbulb className="w-4 h-4 text-amber-600" />
            <span className="text-xs font-bold text-amber-700 uppercase tracking-wider">Expert Architect Tips</span>
          </div>
          <div className="space-y-2.5">
            {analysis.proTips.map((tip, i) => (
              <div key={i} className="flex items-start gap-3">
                <div className="w-5 h-5 rounded-full bg-amber-200 text-amber-800 flex items-center justify-center text-[10px] font-black shrink-0 mt-0.5">{i + 1}</div>
                <p className="text-sm text-amber-900/80 leading-snug">{tip}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Vastu + Materials */}
        <div className="grid grid-cols-1 gap-3">
          <div className="bg-green-50 border border-green-100 rounded-2xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <Wind className="w-4 h-4 text-green-600" />
              <span className="text-xs font-bold text-green-700 uppercase tracking-wider">Vastu Guidance</span>
            </div>
            <p className="text-sm text-green-900/80 leading-relaxed">{analysis.vastuNotes}</p>
          </div>
          <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <HardHat className="w-4 h-4 text-blue-600" />
              <span className="text-xs font-bold text-blue-700 uppercase tracking-wider">Material Recommendation</span>
            </div>
            <p className="text-sm text-blue-900/80 leading-relaxed">{analysis.materialRec}</p>
          </div>
        </div>

        {/* CTA */}
        <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl p-5 text-white text-center">
          <Sparkles className="w-6 h-6 text-amber-400 mx-auto mb-2" />
          <h4 className="font-bold text-base mb-1">Ask ArchAI Anything</h4>
          <p className="text-white/60 text-xs mb-3">Deeper insights, Vastu consultations, soil-specific advice, and cost breakdowns from your AI architect</p>
          <Link href="/chat" className="inline-flex items-center gap-2 px-4 py-2 bg-primary rounded-xl text-sm font-semibold hover:bg-primary/90 transition-colors">
            <Brain className="w-4 h-4" /> Open AI Chat
          </Link>
        </div>

      </div>
    </div>
  );
}

export default function Preview() {
  const params = useParams();
  const uploadId = params.uploadId as string;
  const { data, isLoading, isError } = useDesignDetails(uploadId);

  const STYLE_IMAGES: Record<string, string> = {
    modern:               `${import.meta.env.BASE_URL}images/home-modern.png`,
    modern_minimalist:    `${import.meta.env.BASE_URL}images/house-modern-30x50.jpg`,
    traditional_indian:   `${import.meta.env.BASE_URL}images/home-traditional.png`,
    traditional_haveli:   `${import.meta.env.BASE_URL}images/home-traditional.png`,
    compact_urban:        `${import.meta.env.BASE_URL}images/home-urban.png`,
    luxury_villa:         `${import.meta.env.BASE_URL}images/house-luxury-villa.jpg`,
    kerala_traditional:   `${import.meta.env.BASE_URL}images/home-kerala.jpg`,
    south_dravidian:      `${import.meta.env.BASE_URL}images/home-south-indian.jpg`,
    northeast_tribal:     `${import.meta.env.BASE_URL}images/home-northeast.jpg`,
    // New 6 Indian regional styles
    rajasthani_haveli:    `${import.meta.env.BASE_URL}images/home-rajasthani-haveli.png`,
    marathi_wada:         `${import.meta.env.BASE_URL}images/home-marathi-wada.png`,
    goan_colonial:        `${import.meta.env.BASE_URL}images/home-goan-colonial.png`,
    bengali_traditional:  `${import.meta.env.BASE_URL}images/home-bengali-traditional.png`,
    himachali_wood:       `${import.meta.env.BASE_URL}images/home-himachali-wood.png`,
    chettinad_mansion:    `${import.meta.env.BASE_URL}images/home-chettinad-mansion.png`,
  };

  const [viewMode, setViewMode] = useState<"render" | "3d" | "2d">("render");
  const [activeTab, setActiveTab] = useState<"rooms" | "infra" | "cost">("rooms");
  const [analysisData, setAnalysisData] = useState<AnalysisData | null>(null);
  const [cadExporting, setCadExporting] = useState(false);

  // Editable rooms for the 2D floor plan editor
  const [editableRooms, setEditableRooms] = useState<EditorRoom[]>([]);
  const [baseRooms, setBaseRooms]         = useState<EditorRoom[]>([]);

  // Initialise editable rooms once data is loaded (or template changes)
  useEffect(() => {
    if (!data?.template?.rooms) return;
    const mapped: EditorRoom[] = data.template.rooms.map((r: any, i: number) => ({
      ...r,
      id: `room-${i}-${r.name.slice(0, 6)}`,
      color: r.color ?? "#94a3b8",
    }));
    setEditableRooms(mapped);
    setBaseRooms(mapped);
  }, [data?.template?.rooms]);

  // Build a merged template for the 3D view using editable rooms
  const liveTemplate = useMemo(() => {
    if (!data?.template) return null;
    return { ...data.template, rooms: editableRooms.length ? editableRooms : data.template.rooms };
  }, [data?.template, editableRooms]);

  const handleExportCAD = useCallback(() => {
    if (!data) return;
    setCadExporting(true);
    try {
      generateCADReport({
        template: (liveTemplate ?? data.template) as any,
        soilData: (data as any).soilData ?? null,
        geoData: (data as any).geoData ?? null,
        recommendations: data.recommendations as any,
        analysisData: analysisData ?? null,
      });
    } finally {
      setTimeout(() => setCadExporting(false), 800);
    }
  }, [data, liveTemplate, analysisData]);

  if (isLoading) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-gray-50">
        <div className="w-16 h-16 border-4 border-primary/20 border-t-primary rounded-full animate-spin mb-6"></div>
        <h2 className="text-2xl font-bold animate-pulse">Rendering your AI design...</h2>
        <p className="text-muted-foreground mt-2 text-sm">Processing architectural geometries and calculating infrastructure routes</p>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-gray-50 px-4 text-center">
        <div className="w-20 h-20 bg-destructive/10 text-destructive rounded-full flex items-center justify-center mb-6">
          <FileText className="w-10 h-10" />
        </div>
        <h2 className="text-2xl font-bold">Design Not Found</h2>
        <p className="text-muted-foreground mt-2 max-w-md mb-8">We couldn't locate the generated design. The session might have expired or the ID is invalid.</p>
        <Link href="/upload" className="px-6 py-3 bg-primary text-white rounded-xl font-medium hover:bg-primary/90 transition-colors">
          Start New Project
        </Link>
      </div>
    );
  }

  const { template, recommendations, costEstimate, tier } = data;
  const soilData  = (data as any).soilData  as SoilData  | null;
  const geoData   = (data as any).geoData   as GeoData   | null;
  const isFree = tier === "free";

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-background">

      {/* Top Bar */}
      <header className="h-16 bg-card border-b border-border flex items-center justify-between px-4 shrink-0 z-20">
        <div className="flex items-center gap-4">
          <Link href="/upload" className="p-2 hover:bg-gray-100 rounded-full transition-colors text-muted-foreground">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="font-bold text-foreground leading-tight">{template.name}</h1>
            <p className="text-xs text-muted-foreground capitalize flex items-center gap-2">
              {template.style.replace(/_/g, " ")} · {template.plotWidth}×{template.plotLength} ft
              {geoData?.region && <span className="text-blue-500">· {geoData.region}</span>}
              {geoData?.climate && <span className="text-amber-500">· {geoData.climate}</span>}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="bg-gray-100 p-1 rounded-lg flex items-center text-sm font-medium mr-2">
            <button onClick={() => setViewMode("render")} className={`px-3 py-1.5 rounded-md transition-all ${viewMode === "render" ? "bg-white shadow-sm text-primary" : "text-muted-foreground hover:text-foreground"}`}>
              AI Render
            </button>
            <button onClick={() => setViewMode("3d")} className={`px-3 py-1.5 rounded-md transition-all ${viewMode === "3d" ? "bg-white shadow-sm text-primary" : "text-muted-foreground hover:text-foreground"}`}>
              3D Blueprint
            </button>
            <button onClick={() => setViewMode("2d")} className={`px-3 py-1.5 rounded-md transition-all ${viewMode === "2d" ? "bg-white shadow-sm text-primary" : "text-muted-foreground hover:text-foreground"}`}>
              2D Plan
            </button>
          </div>

          <button className="hidden sm:flex items-center gap-2 px-4 py-2 bg-secondary text-secondary-foreground rounded-lg font-medium hover:bg-secondary/80 transition-colors">
            <Share2 className="w-4 h-4" /> Share
          </button>
          <button
            onClick={handleExportCAD}
            disabled={cadExporting}
            className="flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all bg-primary text-white hover:bg-primary/90 shadow-md shadow-primary/20 disabled:opacity-70 disabled:cursor-wait"
          >
            {cadExporting
              ? <Loader2 className="w-4 h-4 animate-spin" />
              : <FileDown className="w-4 h-4" />}
            {cadExporting ? "Generating…" : "Export CAD"}
          </button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden relative">

        {/* Left Sidebar */}
        <aside className="w-80 bg-card border-r border-border shrink-0 flex flex-col z-10 h-full overflow-hidden">

          <div className="flex border-b border-border">
            <button onClick={() => setActiveTab("rooms")} className={`flex-1 py-4 text-sm font-medium border-b-2 transition-colors ${activeTab === "rooms" ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}>
              Floor Plan
            </button>
            <button onClick={() => setActiveTab("infra")} className={`flex-1 py-4 text-sm font-medium border-b-2 transition-colors ${activeTab === "infra" ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}>
              Infrastructure
            </button>
            <button onClick={() => setActiveTab("cost")} className={`flex-1 py-4 text-sm font-medium border-b-2 transition-colors ${activeTab === "cost" ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}>
              Estimation
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">

            {activeTab === "rooms" && (
              <div className="space-y-4">
                {/* Geo + Soil quick info strip */}
                {(geoData || soilData) && (
                  <div className="flex flex-wrap gap-1.5 pb-3 border-b border-gray-100">
                    {geoData?.region && (
                      <span className="flex items-center gap-1 px-2 py-0.5 bg-blue-50 text-blue-700 rounded-full text-[10px] font-semibold">
                        <MapPin className="w-2.5 h-2.5" /> {geoData.region}
                      </span>
                    )}
                    {geoData?.climate && (
                      <span className="flex items-center gap-1 px-2 py-0.5 bg-amber-50 text-amber-700 rounded-full text-[10px] font-semibold">
                        ☀ {geoData.climate}
                      </span>
                    )}
                    {soilData && (
                      <span className="flex items-center gap-1 px-2 py-0.5 bg-stone-100 text-stone-700 rounded-full text-[10px] font-semibold">
                        🪨 {soilData.label}
                      </span>
                    )}
                  </div>
                )}
                <p className="text-sm text-muted-foreground">{template.description}</p>
                <h3 className="font-semibold flex items-center gap-2 text-foreground"><Home className="w-4 h-4 text-primary" /> Rooms Directory</h3>
                <div className="space-y-2 mt-2">
                  {template.rooms.map((r, i) => (
                    <div key={i} className="flex justify-between items-center p-3 bg-gray-50 rounded-xl border border-gray-100 hover:border-gray-200 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: r.color || "#ccc" }}></div>
                        <span className="font-medium text-sm text-foreground">{r.name}</span>
                      </div>
                      <span className="text-xs font-mono text-muted-foreground bg-white px-2 py-1 rounded-md border border-gray-100">
                        {r.width}×{r.length} ft
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === "infra" && (
              <div className="space-y-6">

                {/* Soil & Foundation Card */}
                {soilData && (
                  <div>
                    <h3 className="font-semibold flex items-center gap-2 text-foreground mb-3">
                      <FlaskConical className="w-4 h-4 text-stone-600" /> Soil & Foundation
                    </h3>
                    <div className={`rounded-2xl border p-4 space-y-3 ${soilData.type === "black_cotton" ? "bg-red-50 border-red-200" : "bg-stone-50 border-stone-200"}`}>
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm text-stone-800">{soilData.label}</span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${soilData.type === "black_cotton" ? "bg-red-200 text-red-800" : "bg-stone-200 text-stone-700"}`}>
                          {soilData.type === "rocky" ? "✓ Excellent" : soilData.type === "loamy" ? "✓ Good" : soilData.type === "black_cotton" ? "⚠ Critical" : "Needs attention"}
                        </span>
                      </div>
                      <p className="text-xs text-stone-700 leading-relaxed">{soilData.description}</p>

                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="bg-white rounded-xl p-2.5 border border-stone-200">
                          <p className="text-stone-500 font-medium mb-0.5">Bearing Capacity</p>
                          <p className="font-bold text-stone-800">{soilData.bearing}</p>
                        </div>
                        <div className="bg-white rounded-xl p-2.5 border border-stone-200">
                          <p className="text-stone-500 font-medium mb-0.5">Foundation Depth</p>
                          <p className="font-bold text-stone-800">{soilData.depth}</p>
                        </div>
                      </div>

                      <div className="bg-white rounded-xl p-3 border border-stone-200">
                        <p className="text-xs text-stone-500 font-medium mb-1 flex items-center gap-1">
                          <HardHat className="w-3 h-3" /> Recommended Foundation
                        </p>
                        <p className="text-sm font-bold text-stone-800">{soilData.foundation}</p>
                      </div>

                      {soilData.warnings.length > 0 && (
                        <div className="space-y-1.5">
                          {soilData.warnings.map((w, i) => (
                            <div key={i} className={`flex items-start gap-2 text-xs ${soilData.type === "black_cotton" ? "text-red-800" : "text-amber-800"}`}>
                              <TriangleAlert className="w-3 h-3 shrink-0 mt-0.5" />
                              <span className="leading-snug">{w}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="bg-white rounded-xl p-2.5 border border-stone-200 flex items-center justify-between text-xs">
                        <span className="text-stone-500 font-medium">Cost Impact</span>
                        <span className={`font-bold ${soilData.costImpact.startsWith("+") ? "text-orange-600" : soilData.costImpact.startsWith("-") ? "text-green-600" : "text-stone-700"}`}>
                          {soilData.costImpact}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Climate Context */}
                {geoData && (
                  <div>
                    <h3 className="font-semibold flex items-center gap-2 text-foreground mb-3">
                      <ThermometerSun className="w-4 h-4 text-amber-500" /> Climate & Region
                    </h3>
                    <div className="bg-amber-50/60 border border-amber-100 rounded-2xl p-4 space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Region</span>
                        <span className="font-semibold text-foreground">{geoData.region}</span>
                      </div>
                      {geoData.state && (
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">State</span>
                          <span className="font-semibold text-foreground">{geoData.state}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Climate Zone</span>
                        <span className="font-semibold text-amber-700">{geoData.climate}</span>
                      </div>
                      {geoData.latitude && (
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">GPS</span>
                          <span className="font-mono text-xs text-muted-foreground">{geoData.latitude.toFixed(3)}°N, {geoData.longitude?.toFixed(3)}°E</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <div>
                  <h3 className="font-semibold flex items-center gap-2 text-foreground mb-3"><Zap className="w-4 h-4 text-amber-500" /> Electrical Plan</h3>
                  <div className="space-y-2">
                    {recommendations.electrical.map((el, i) => (
                      <div key={i} className="text-sm p-3 bg-amber-50/50 rounded-xl border border-amber-100 flex items-start gap-3">
                        <div className="w-2 h-2 mt-1.5 rounded-full bg-amber-500 shrink-0"></div>
                        <span className="text-amber-900/80 leading-snug">{el.description}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="font-semibold flex items-center gap-2 text-foreground mb-3"><Droplets className="w-4 h-4 text-blue-500" /> Plumbing Routes</h3>
                  <div className="space-y-2">
                    {recommendations.plumbing.map((pl, i) => (
                      <div key={i} className="text-sm p-3 bg-blue-50/50 rounded-xl border border-blue-100 flex items-start gap-3">
                        <div className="w-2 h-2 mt-1.5 rounded-full bg-blue-500 shrink-0"></div>
                        <span className="text-blue-900/80 leading-snug">{pl.description}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="font-semibold flex items-center gap-2 text-foreground mb-3"><Layers className="w-4 h-4 text-purple-500" /> Structural Notes</h3>
                  <ul className="list-disc list-inside space-y-1 ml-4 text-sm text-muted-foreground">
                    {recommendations.structural.map((st, i) => <li key={i}>{st}</li>)}
                  </ul>
                </div>
              </div>
            )}

            {activeTab === "cost" && (
              <div className="space-y-4">
                {isFree ? (
                  <div className="p-6 text-center border-2 border-dashed border-gray-200 rounded-2xl bg-gray-50 flex flex-col items-center">
                    <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-sm text-gray-400 mb-4">
                      <Lock className="w-6 h-6" />
                    </div>
                    <h4 className="font-semibold mb-2">Cost Estimation Locked</h4>
                    <p className="text-sm text-muted-foreground mb-4">Upgrade to Basic or Premium to see detailed material breakdowns and vendor pricing.</p>
                    <a href="/#pricing" className="px-4 py-2 bg-white border border-gray-200 shadow-sm rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors">
                      View Plans
                    </a>
                  </div>
                ) : costEstimate ? (
                  <>
                    <div className="bg-gradient-to-br from-gray-900 to-black text-white p-5 rounded-2xl shadow-lg relative overflow-hidden">
                      <IndianRupee className="absolute -bottom-4 -right-4 w-24 h-24 text-white/5" />
                      <p className="text-white/70 text-sm font-medium mb-1">Total Estimated Cost</p>
                      <h2 className="text-3xl font-bold tracking-tight">{formatCurrency(costEstimate.total)}</h2>
                      {soilData && (
                        <p className="text-white/50 text-xs mt-2">Foundation cost impact: {soilData.costImpact}</p>
                      )}
                    </div>
                    <div className="mt-6 space-y-4">
                      <h3 className="font-semibold text-foreground border-b pb-2">Category Breakdown</h3>
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-muted-foreground flex items-center gap-2"><Home className="w-4 h-4" /> Construction</span>
                        <span className="font-medium text-foreground">{formatCurrency(costEstimate.construction)}</span>
                      </div>
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-muted-foreground flex items-center gap-2"><Zap className="w-4 h-4" /> Electrical</span>
                        <span className="font-medium text-foreground">{formatCurrency(costEstimate.electrical)}</span>
                      </div>
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-muted-foreground flex items-center gap-2"><Droplets className="w-4 h-4" /> Plumbing</span>
                        <span className="font-medium text-foreground">{formatCurrency(costEstimate.plumbing)}</span>
                      </div>
                    </div>
                    <div className="mt-6 pt-4 border-t border-border">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Material Units</h3>
                      <div className="space-y-2">
                        {costEstimate.breakdown.map((b, i) => (
                          <div key={i} className="flex justify-between text-sm py-1.5 px-2 hover:bg-gray-50 rounded-lg transition-colors">
                            <span className="text-gray-600">{b.category}</span>
                            <span className="font-mono bg-gray-100 px-2 py-0.5 rounded text-xs">{b.amount} {b.unit}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                ) : null}
              </div>
            )}
          </div>
        </aside>

        {/* Main View Area */}
        <main className="flex-1 relative bg-[#e5e7eb] overflow-hidden">

          {isFree && (
            <div className="absolute inset-0 z-10 pointer-events-none flex flex-col items-center justify-center opacity-10 overflow-hidden">
              {Array.from({ length: 15 }).map((_, i) => (
                <div key={i} className="flex whitespace-nowrap -rotate-12 gap-8 my-4">
                  {Array.from({ length: 5 }).map((_, j) => (
                    <span key={j} className="text-6xl font-black uppercase text-black">Free Tier Preview</span>
                  ))}
                </div>
              ))}
            </div>
          )}

          {viewMode === "render" && (
            <div className="absolute inset-0 z-10 flex overflow-hidden">
              <div className="relative flex-1 min-w-0">
                <img
                  src={STYLE_IMAGES[template.style] ?? STYLE_IMAGES["modern"]}
                  alt={`${template.name} AI render`}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/10" />

                <div className="absolute top-5 left-5 bg-black/40 backdrop-blur-md text-white text-xs px-3 py-1.5 rounded-full flex items-center gap-2 border border-white/10">
                  <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                  AI Render Complete
                </div>

                <div className="absolute top-5 right-5 flex flex-col gap-2">
                  <div className="bg-primary/90 backdrop-blur-md text-white text-[10px] font-bold px-3 py-1.5 rounded-full uppercase tracking-widest">
                    {template.style.replace(/_/g, " ")}
                  </div>
                  {geoData?.region && (
                    <div className="bg-black/40 backdrop-blur-md text-white text-[10px] font-semibold px-3 py-1.5 rounded-full border border-white/10 flex items-center gap-1">
                      <MapPin className="w-2.5 h-2.5" /> {geoData.region}
                    </div>
                  )}
                  {soilData && (
                    <div className="bg-black/40 backdrop-blur-md text-white text-[10px] font-semibold px-3 py-1.5 rounded-full border border-white/10">
                      🪨 {soilData.label}
                    </div>
                  )}
                </div>

                <div className="absolute bottom-0 left-0 right-0 p-6">
                  <p className="text-xs font-bold text-white/50 uppercase tracking-widest mb-1">AI Generated Design</p>
                  <h2 className="text-2xl font-bold text-white mb-1">{template.name}</h2>
                  <p className="text-white/60 text-xs leading-relaxed mb-4 line-clamp-2">{template.description}</p>
                  <div className="flex gap-2 flex-wrap">
                    <span className="px-2.5 py-1 bg-white/10 backdrop-blur-sm text-white text-xs font-semibold rounded-full border border-white/20">
                      {template.plotWidth} × {template.plotLength} ft
                    </span>
                    <span className="px-2.5 py-1 bg-white/10 backdrop-blur-sm text-white text-xs font-semibold rounded-full border border-white/20">
                      {template.rooms.length} Rooms
                    </span>
                    {geoData?.climate && (
                      <span className="px-2.5 py-1 bg-amber-500/70 backdrop-blur-sm text-white text-xs font-semibold rounded-full border border-amber-400/40">
                        ☀ {geoData.climate}
                      </span>
                    )}
                    {!isFree && costEstimate && (
                      <span className="px-2.5 py-1 bg-primary/80 backdrop-blur-sm text-white text-xs font-semibold rounded-full border border-primary/40">
                        Est. ₹{(costEstimate.total / 100000).toFixed(1)}L
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => setViewMode("3d")}
                    className="mt-4 flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 border border-white/20 backdrop-blur-sm text-white text-xs font-semibold rounded-xl transition-all"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    Explore 3D Blueprint
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="w-[380px] shrink-0 border-l border-gray-200 bg-white shadow-2xl">
                <AIArchitectReport
                  uploadId={uploadId}
                  template={{ plotWidth: template.plotWidth, plotLength: template.plotLength, style: template.style, name: template.name }}
                  soilData={soilData}
                  geoData={geoData}
                  onAnalysisReady={setAnalysisData}
                />
              </div>
            </div>
          )}

          {/* 3D view hint */}
          {viewMode === "3d" && (
            <div className="absolute bottom-6 right-6 z-20 bg-black/60 backdrop-blur-md text-white text-xs px-4 py-2 rounded-full flex items-center gap-3">
              <Info className="w-4 h-4 text-white/70" />
              <span>Left click to rotate · Scroll to zoom · Right click to pan</span>
            </div>
          )}

          {/* 3D Canvas */}
          {viewMode === "3d" && (
            <Suspense fallback={
              <div className="absolute inset-0 flex items-center justify-center z-30 bg-background/50 backdrop-blur-sm">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            }>
              <Canvas shadows camera={{ position: [0, 120, 120], fov: 42 }}>
                <ThreeScene
                  template={liveTemplate ?? template}
                  recommendations={recommendations}
                  viewMode="3d"
                />
              </Canvas>
            </Suspense>
          )}

          {/* Interactive 2D Floor Plan Editor */}
          {viewMode === "2d" && (
            <div className="absolute inset-0 z-10">
              <FloorPlanEditor
                rooms={baseRooms}
                plotWidth={template.plotWidth}
                plotLength={template.plotLength}
                onChange={setEditableRooms}
                onReset={() => setEditableRooms(baseRooms)}
              />
            </div>
          )}

        </main>
      </div>
    </div>
  );
}
