import { useState, Suspense, useEffect, useRef, useCallback, useMemo } from "react";
import { useParams, Link } from "wouter";
import { Canvas } from "@react-three/fiber";
import {
  Download, Share2, Layers, Home, Zap, Droplets, ArrowLeft, Lock,
  FileText, IndianRupee, Info, Loader2, Brain, Sparkles, CheckCircle2,
  LayoutGrid, Lightbulb, ChevronRight, Wind, Sun, TrendingUp,
  Shield, HardHat, MapPin, TriangleAlert, FlaskConical, ThermometerSun,
  FileDown, Leaf, Calculator, Building2, Plug, Wrench, BookOpen,
  ChevronDown, ChevronUp, AlertTriangle, BadgeCheck, Car, Droplet
} from "lucide-react";
import { useDesignDetails } from "@/hooks/use-infra-api";
import { ThreeScene } from "@/components/viewer/ThreeScene";
import { IsometricFallback } from "@/components/viewer/IsometricFallback";
import { formatCurrency } from "@/lib/utils";
import { generateCADReport } from "@/lib/generateCAD";
import { buildCADProject, type CADProjectContext } from "@/lib/cadProject";
import { CADContextDialog } from "@/components/CADContextDialog";
import FloorPlanEditor, { type EditorRoom } from "@/components/editor/FloorPlanEditor";
import { FrontElevationGallery } from "@/components/viewer/FrontElevationGallery";

// Probe before React Three Fiber can create a renderer. Cache the result for this page session.
let usableWebGL: boolean | null = null;
function detectWebGL(): boolean {
  if (usableWebGL !== null) return usableWebGL;
  try {
    const canvas = document.createElement("canvas");
    const gl = (canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: true }) ||
      canvas.getContext("webgl", { failIfMajorPerformanceCaveat: true })) as WebGLRenderingContext | null;
    usableWebGL = !!gl && !!gl.getParameter(gl.VERSION);
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    usableWebGL = false;
  }
  return usableWebGL;
}

type AnalysisData = {
  spaceScore: number;
  vastuScore: number;
  lightScore: number;
  sustainabilityScore?: number;
  structuralScore?: number;
  plotSummary: string;
  insights: string[];
  alternatives: { name: string; description: string; benefit: string; vastuRating?: string; costChange?: string }[];
  proTips: string[];
  vastuNotes: string;
  materialRec: string;
  foundationNote?: string;
  sustainabilityTips?: string[];
  structuralReport?: {
    recommendedSystem: string;
    columnGrid: string;
    beamSizes: string;
    slabThickness: string;
    foundationDetail: string;
    seismicDesign: string;
    steelGrade: string;
    warnings: string[];
    engineerNote: string;
  };
  mepReport?: {
    electrical: { connectedLoad: string; serviceEntrance: string; circuits: string[]; solarPotential: string; earthingType: string };
    plumbing: { waterDemand: string; storageTank: string; groundSump: string; drainagePipe: string; sanitationType: string };
    hvac: { coolingLoad: string; passiveStrategies: string[]; ventilationNote: string };
  };
  codeCompliance?: {
    coverageAllowed: string;
    estimatedCoverage: string;
    farFsi: string;
    setbacks: string;
    heightLimit: string;
    parkingRequired: string;
    rainwaterHarvesting: string;
    reraNote: string;
  };
  boqSummary?: {
    plotAreaSqFt: number;
    builtUpAreaSqFt: number;
    estimatedCostRange: string;
    majorItems: { item: string; quantity: string; rate: string; amount: string }[];
  };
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
  projectName?: string;
  location?: string;
  district?: string;
  localAuthority?: string;
  region: string;
  state: string;
  climate: string;
  latitude?: number;
  longitude?: number;
  applicableRegulations?: string[];
  planningConstraints?: string[];
  designRecommendations?: string[];
  regionalTerms?: string[];
  authorityConfidence?: "specific" | "state-level" | "local-input-needed";
};

function formatMepDescription(description: string) {
  return description.replace(/\b\d+(?:\.\d+)?\s*A\b/gi, "rating not determined");
}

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
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [activeAlt, setActiveAlt] = useState(0);
  const [expandedSection, setExpandedSection] = useState<string | null>("structural");

  const toggleSection = (key: string) => setExpandedSection(prev => prev === key ? null : key);

  useEffect(() => {
    const controller = new AbortController();
    let timedOut = false;
    setLoading(true);
    setError("");
    setAnalysis(null);
    const timeout = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 90_000);
    const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "") || "";
    fetch(`${BASE}/api/plots/${uploadId}/analyze`, { method: "POST", signal: controller.signal })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || "AI analysis could not be completed.");
        return result;
      })
      .then((d) => {
        if (d.analysis) {
          setAnalysis(d.analysis);
          onAnalysisReady?.(d.analysis);
        } else throw new Error("The AI returned no report. Please retry the analysis.");
      })
      .catch((cause) => {
        if (timedOut) setError("Analysis timed out. Please retry.");
        else if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "AI analysis could not be completed.");
      })
      .finally(() => {
        window.clearTimeout(timeout);
        if (!controller.signal.aborted || timedOut) setLoading(false);
      });
    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [uploadId, retry, onAnalysisReady]);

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
          <p className="text-gray-500 text-sm mt-1">Preparing a conceptual report from your inputs. Soil, by-laws and engineering remain unverified.</p>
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
        <h3 className="font-semibold text-gray-800">AI analysis unavailable</h3>
        <p role="alert" className="text-gray-600 text-sm max-w-sm">{error || "The AI returned no report."}</p>
        <button
          type="button"
          onClick={() => setRetry((count) => count + 1)}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
        >
          Retry analysis
        </button>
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
          <p className="text-xs font-bold uppercase tracking-widest text-primary">ArchAI Expert Report</p>
          <p className="text-[10px] text-gray-400">{template.plotWidth}×{template.plotLength} ft · {template.style.replace(/_/g, " ")}</p>
        </div>
        <div className="ml-auto flex items-center gap-1.5 bg-green-50 text-green-700 text-[10px] font-semibold px-2.5 py-1 rounded-full border border-green-200">
          <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
          AI Concept · Verify On Site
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

        {/* Score Meters — 5 scores */}
        <div className="bg-gradient-to-br from-slate-50 to-white border border-gray-100 rounded-2xl p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-4">Expert Score Card</p>
          <div className="grid grid-cols-5 gap-1">
            <ScoreMeter value={analysis.spaceScore} label="Space" icon={<TrendingUp className="w-3 h-3" />} color="#6366f1" />
            <ScoreMeter value={analysis.vastuScore} label="Vastu" icon={<Shield className="w-3 h-3" />} color="#10b981" />
            <ScoreMeter value={analysis.lightScore} label="Light" icon={<Sun className="w-3 h-3" />} color="#f59e0b" />
            <ScoreMeter value={analysis.sustainabilityScore ?? 70} label="Green" icon={<Leaf className="w-3 h-3" />} color="#22c55e" />
            <ScoreMeter value={analysis.structuralScore ?? 80} label="Structure" icon={<Building2 className="w-3 h-3" />} color="#3b82f6" />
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

        {/* Foundation Directive */}
        {analysis.foundationNote && (
          <div className="bg-orange-50 border border-orange-200 rounded-2xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <HardHat className="w-4 h-4 text-orange-600" />
              <span className="text-xs font-bold text-orange-700 uppercase tracking-wider">Foundation Directive (Tell Your Contractor)</span>
            </div>
            <p className="text-sm text-orange-900/80 leading-relaxed font-medium">{analysis.foundationNote}</p>
          </div>
        )}

        {/* Structural Engineering Report */}
        {analysis.structuralReport && (
          <div className="border border-blue-200 rounded-2xl overflow-hidden">
            <button
              onClick={() => toggleSection("structural")}
              className="w-full flex items-center justify-between px-4 py-3 bg-blue-50 hover:bg-blue-100 transition-colors"
            >
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-blue-700" />
                <span className="text-xs font-bold text-blue-700 uppercase tracking-wider">Structural Engineering Report</span>
              </div>
              {expandedSection === "structural" ? <ChevronUp className="w-4 h-4 text-blue-500" /> : <ChevronDown className="w-4 h-4 text-blue-500" />}
            </button>
            {expandedSection === "structural" && (
              <div className="p-4 space-y-3 bg-white">
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { label: "Structural System", val: analysis.structuralReport.recommendedSystem },
                    { label: "Column Grid", val: analysis.structuralReport.columnGrid },
                    { label: "Beam Sizes", val: analysis.structuralReport.beamSizes },
                    { label: "Slab Thickness", val: analysis.structuralReport.slabThickness },
                    { label: "Steel Grade", val: analysis.structuralReport.steelGrade },
                    { label: "Seismic Design", val: analysis.structuralReport.seismicDesign },
                  ].map((item, i) => (
                    <div key={i} className="bg-blue-50/50 rounded-xl p-2.5 border border-blue-100">
                      <p className="text-[10px] font-semibold text-blue-500 uppercase mb-1">{item.label}</p>
                      <p className="text-xs text-gray-800 leading-snug font-medium">{item.val}</p>
                    </div>
                  ))}
                </div>
                <div className="bg-blue-50/50 rounded-xl p-3 border border-blue-100">
                  <p className="text-[10px] font-semibold text-blue-500 uppercase mb-1">Foundation Specification</p>
                  <p className="text-xs text-gray-800 leading-snug">{analysis.structuralReport.foundationDetail}</p>
                </div>
                {analysis.structuralReport.warnings?.length > 0 && (
                  <div className="space-y-1.5">
                    {analysis.structuralReport.warnings.map((w, i) => (
                      <div key={i} className="flex items-start gap-2 text-xs text-red-700 bg-red-50 rounded-lg px-3 py-2">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>{w}</span>
                      </div>
                    ))}
                  </div>
                )}
                <div className="bg-gray-900 text-white rounded-xl p-3 text-xs leading-relaxed">
                  <span className="font-bold text-amber-400">Professional Requirement: </span>
                  {analysis.structuralReport.engineerNote}
                </div>
              </div>
            )}
          </div>
        )}

        {/* MEP Overview */}
        {analysis.mepReport && (
          <div className="border border-violet-200 rounded-2xl overflow-hidden">
            <button
              onClick={() => toggleSection("mep")}
              className="w-full flex items-center justify-between px-4 py-3 bg-violet-50 hover:bg-violet-100 transition-colors"
            >
              <div className="flex items-center gap-2">
                <Plug className="w-4 h-4 text-violet-700" />
                <span className="text-xs font-bold text-violet-700 uppercase tracking-wider">MEP Engineering Overview</span>
              </div>
              {expandedSection === "mep" ? <ChevronUp className="w-4 h-4 text-violet-500" /> : <ChevronDown className="w-4 h-4 text-violet-500" />}
            </button>
            {expandedSection === "mep" && (
              <div className="p-4 space-y-4 bg-white">
                {/* Electrical */}
                <div>
                  <div className="flex items-center gap-1.5 mb-2">
                    <Zap className="w-3.5 h-3.5 text-amber-500" />
                    <p className="text-xs font-bold text-amber-700 uppercase">Electrical</p>
                  </div>
                  <div className="grid grid-cols-2 gap-2 mb-2">
                    {[
                      { label: "Connected Load", val: analysis.mepReport.electrical.connectedLoad },
                      { label: "Service Entrance", val: analysis.mepReport.electrical.serviceEntrance },
                      { label: "Solar Potential", val: analysis.mepReport.electrical.solarPotential },
                      { label: "Earthing", val: analysis.mepReport.electrical.earthingType },
                    ].map((item, i) => (
                      <div key={i} className="bg-amber-50/50 rounded-xl p-2.5 border border-amber-100">
                        <p className="text-[10px] font-semibold text-amber-600 uppercase mb-0.5">{item.label}</p>
                        <p className="text-xs text-gray-800 font-medium">{item.val}</p>
                      </div>
                    ))}
                  </div>
                  <div className="space-y-1">
                    {analysis.mepReport.electrical.circuits.map((c, i) => (
                      <div key={i} className="flex items-start gap-2 text-xs text-amber-900/80">
                        <div className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0 mt-1" />
                        <span>{c}</span>
                      </div>
                    ))}
                  </div>
                </div>
                {/* Plumbing */}
                <div>
                  <div className="flex items-center gap-1.5 mb-2">
                    <Droplet className="w-3.5 h-3.5 text-blue-500" />
                    <p className="text-xs font-bold text-blue-700 uppercase">Plumbing & Sanitation</p>
                  </div>
                  <div className="grid grid-cols-2 gap-2 mb-2">
                    {[
                      { label: "Daily Demand", val: analysis.mepReport.plumbing.waterDemand },
                      { label: "Overhead Tank", val: analysis.mepReport.plumbing.storageTank },
                      { label: "Ground Sump", val: analysis.mepReport.plumbing.groundSump },
                      { label: "Sanitation", val: analysis.mepReport.plumbing.sanitationType },
                    ].map((item, i) => (
                      <div key={i} className="bg-blue-50/50 rounded-xl p-2.5 border border-blue-100">
                        <p className="text-[10px] font-semibold text-blue-600 uppercase mb-0.5">{item.label}</p>
                        <p className="text-xs text-gray-800 font-medium">{item.val}</p>
                      </div>
                    ))}
                  </div>
                </div>
                {/* HVAC */}
                <div>
                  <div className="flex items-center gap-1.5 mb-2">
                    <Wind className="w-3.5 h-3.5 text-cyan-500" />
                    <p className="text-xs font-bold text-cyan-700 uppercase">HVAC & Ventilation</p>
                  </div>
                  <div className="bg-cyan-50/50 rounded-xl p-2.5 border border-cyan-100 mb-2">
                    <p className="text-[10px] font-semibold text-cyan-600 uppercase mb-0.5">Cooling Load</p>
                    <p className="text-xs text-gray-800 font-medium">{analysis.mepReport.hvac.coolingLoad}</p>
                  </div>
                  <div className="space-y-1">
                    {analysis.mepReport.hvac.passiveStrategies.map((s, i) => (
                      <div key={i} className="flex items-start gap-2 text-xs text-cyan-900/80">
                        <Leaf className="w-3 h-3 text-green-500 shrink-0 mt-0.5" />
                        <span>{s}</span>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-gray-500 mt-2 italic">{analysis.mepReport.hvac.ventilationNote}</p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Code Compliance */}
        {analysis.codeCompliance && (
          <div className="border border-emerald-200 rounded-2xl overflow-hidden">
            <button
              onClick={() => toggleSection("compliance")}
              className="w-full flex items-center justify-between px-4 py-3 bg-emerald-50 hover:bg-emerald-100 transition-colors"
            >
              <div className="flex items-center gap-2">
                <BadgeCheck className="w-4 h-4 text-emerald-700" />
                <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider">Local Code Checks · Not Verified</span>
              </div>
              {expandedSection === "compliance" ? <ChevronUp className="w-4 h-4 text-emerald-500" /> : <ChevronDown className="w-4 h-4 text-emerald-500" />}
            </button>
            {expandedSection === "compliance" && (
              <div className="p-4 space-y-2 bg-white">
                {[
                  { icon: <Building2 className="w-3 h-3" />, label: "Coverage Allowed", val: analysis.codeCompliance.coverageAllowed },
                  { icon: <TrendingUp className="w-3 h-3" />, label: "Estimated Coverage", val: analysis.codeCompliance.estimatedCoverage },
                  { icon: <Layers className="w-3 h-3" />, label: "FAR / FSI", val: analysis.codeCompliance.farFsi },
                  { icon: <MapPin className="w-3 h-3" />, label: "Setbacks Required", val: analysis.codeCompliance.setbacks },
                  { icon: <Home className="w-3 h-3" />, label: "Height Limit", val: analysis.codeCompliance.heightLimit },
                  { icon: <Car className="w-3 h-3" />, label: "Parking Required", val: analysis.codeCompliance.parkingRequired },
                  { icon: <Droplets className="w-3 h-3" />, label: "Rainwater Harvesting", val: analysis.codeCompliance.rainwaterHarvesting },
                ].map((item, i) => (
                  <div key={i} className="flex items-start justify-between gap-3 py-2 border-b border-gray-50">
                    <div className="flex items-center gap-1.5 text-emerald-600 shrink-0">{item.icon}<span className="text-xs text-gray-500">{item.label}</span></div>
                    <span className="text-xs font-semibold text-gray-800 text-right">{item.val}</span>
                  </div>
                ))}
                <div className="bg-emerald-50 rounded-xl p-3 border border-emerald-100 mt-2">
                  <p className="text-xs text-emerald-800 leading-snug">{analysis.codeCompliance.reraNote}</p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* BOQ Summary */}
        {analysis.boqSummary && (
          <div className="border border-gray-200 rounded-2xl overflow-hidden">
            <button
              onClick={() => toggleSection("boq")}
              className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100 transition-colors"
            >
              <div className="flex items-center gap-2">
                <Calculator className="w-4 h-4 text-gray-700" />
                <span className="text-xs font-bold text-gray-700 uppercase tracking-wider">BOQ — Cost Estimate</span>
                <span className="text-[10px] font-bold bg-gray-200 text-gray-600 px-2 py-0.5 rounded-full">{analysis.boqSummary.estimatedCostRange}</span>
              </div>
              {expandedSection === "boq" ? <ChevronUp className="w-4 h-4 text-gray-500" /> : <ChevronDown className="w-4 h-4 text-gray-500" />}
            </button>
            {expandedSection === "boq" && (
              <div className="p-4 bg-white">
                <div className="grid grid-cols-3 gap-2 mb-3 text-center">
                  <div className="bg-gray-50 rounded-xl p-2 border border-gray-100">
                    <p className="text-[10px] text-gray-400 font-semibold uppercase">Plot Area</p>
                    <p className="text-xs font-bold text-gray-800">{analysis.boqSummary.plotAreaSqFt} sqft</p>
                  </div>
                  <div className="bg-gray-50 rounded-xl p-2 border border-gray-100">
                    <p className="text-[10px] text-gray-400 font-semibold uppercase">Built-up</p>
                    <p className="text-xs font-bold text-gray-800">{analysis.boqSummary.builtUpAreaSqFt} sqft</p>
                  </div>
                  <div className="bg-primary/5 rounded-xl p-2 border border-primary/20">
                    <p className="text-[10px] text-primary/70 font-semibold uppercase">Total Cost</p>
                    <p className="text-xs font-bold text-primary">{analysis.boqSummary.estimatedCostRange}</p>
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="grid grid-cols-3 gap-1 px-2 pb-1 text-[10px] font-bold text-gray-400 uppercase">
                    <span>Item</span><span className="text-center">Qty</span><span className="text-right">Amount</span>
                  </div>
                  {analysis.boqSummary.majorItems.map((item, i) => (
                    <div key={i} className="grid grid-cols-3 gap-1 px-2 py-1.5 hover:bg-gray-50 rounded-lg">
                      <span className="text-xs text-gray-700 leading-tight">{item.item}</span>
                      <span className="text-xs text-gray-500 text-center">{item.quantity}</span>
                      <span className="text-xs font-semibold text-gray-800 text-right">{item.amount}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Alternative Layouts */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <LayoutGrid className="w-4 h-4 text-gray-500" />
            <span className="text-sm font-bold text-gray-700">3 Alternative Layouts</span>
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
              <div className="flex gap-2 mt-3">
                {analysis.alternatives[activeAlt].vastuRating && (
                  <span className="text-[10px] font-semibold px-2 py-1 bg-green-50 text-green-700 border border-green-200 rounded-full">
                    Vastu: {analysis.alternatives[activeAlt].vastuRating}
                  </span>
                )}
                {analysis.alternatives[activeAlt].costChange && (
                  <span className="text-[10px] font-semibold px-2 py-1 bg-gray-100 text-gray-600 rounded-full">
                    Cost: {analysis.alternatives[activeAlt].costChange}
                  </span>
                )}
              </div>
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
              <span className="text-xs font-bold text-green-700 uppercase tracking-wider">Vastu Shastra Guidance</span>
            </div>
            <p className="text-sm text-green-900/80 leading-relaxed">{analysis.vastuNotes}</p>
          </div>
          <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <Wrench className="w-4 h-4 text-blue-600" />
              <span className="text-xs font-bold text-blue-700 uppercase tracking-wider">Material Specifications</span>
            </div>
            <p className="text-sm text-blue-900/80 leading-relaxed">{analysis.materialRec}</p>
          </div>
        </div>

        {/* Sustainability Tips */}
        {analysis.sustainabilityTips && analysis.sustainabilityTips.length > 0 && (
          <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-4">
            <div className="flex items-center gap-2 mb-3">
              <Leaf className="w-4 h-4 text-emerald-600" />
              <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider">Sustainability & Green Design</span>
            </div>
            <div className="space-y-2">
              {analysis.sustainabilityTips.map((tip, i) => (
                <div key={i} className="flex items-start gap-2.5 text-sm text-emerald-900/80">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span className="leading-snug">{tip}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* CTA */}
        <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl p-5 text-white text-center">
          <Brain className="w-6 h-6 text-amber-400 mx-auto mb-2" />
          <h4 className="font-bold text-base mb-1">Ask Your AI Architect</h4>
          <p className="text-white/60 text-xs mb-3">Get deeper insights — structural calc checks, IS code queries, Vastu consultations, BOQ breakdown, MEP planning, and more</p>
          <button
            onClick={() => {
              const btn = document.querySelector("[data-chat-toggle]") as HTMLButtonElement;
              btn?.click();
            }}
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary rounded-xl text-sm font-semibold hover:bg-primary/90 transition-colors"
          >
            <Sparkles className="w-4 h-4" /> Ask ArchAI
          </button>
        </div>

      </div>
    </div>
  );
}

export default function Preview() {
  const params = useParams();
  const uploadId = params.uploadId as string;
  const { data, isLoading, isError } = useDesignDetails(uploadId);
  const [webglSupported, setWebglSupported] = useState<boolean | null>(usableWebGL);
  useEffect(() => { setWebglSupported(detectWebGL()); }, []);

  const STYLE_IMAGES: Record<string, string> = {
    modern:               `${import.meta.env.BASE_URL}images/home-modern.png`,
    modern_minimalist:    `${import.meta.env.BASE_URL}images/house-modern-30x50.jpg`,
    traditional_indian:   `${import.meta.env.BASE_URL}images/home-traditional.png`,
    traditional_haveli:   `${import.meta.env.BASE_URL}images/home-traditional.png`,
    compact_urban:        `${import.meta.env.BASE_URL}images/home-urban.png`,
    luxury_villa:         `${import.meta.env.BASE_URL}images/house-luxury-villa.jpg`,
    // Keep these mapped to assets that are actually shipped with the app.
    // The old Kerala/South/North-East paths referenced files that were never
    // added to public/images, which left the render canvas blank.
    kerala_traditional:   `${import.meta.env.BASE_URL}images/style-kerala-traditional.jpg`,
    tamil_traditional:    `${import.meta.env.BASE_URL}images/style-tamil-traditional.jpg`,
    south_indian_courtyard: `${import.meta.env.BASE_URL}images/style-south-courtyard.jpg`,
    karnataka_traditional: `${import.meta.env.BASE_URL}images/style-karnataka-traditional.jpg`,
    andhra_telangana_traditional: `${import.meta.env.BASE_URL}images/style-andhra-telangana-traditional.jpg`,
    contemporary_south_indian: `${import.meta.env.BASE_URL}images/style-contemporary-south-indian.jpg`,
    south_dravidian:      `${import.meta.env.BASE_URL}images/home-chettinad-mansion.png`,
    northeast_tribal:     `${import.meta.env.BASE_URL}images/home-himachali-wood.png`,
    // New 6 Indian regional styles
    rajasthani_haveli:    `${import.meta.env.BASE_URL}images/home-rajasthani-haveli.png`,
    marathi_wada:         `${import.meta.env.BASE_URL}images/home-marathi-wada.png`,
    goan_colonial:        `${import.meta.env.BASE_URL}images/home-goan-colonial.png`,
    bengali_traditional:  `${import.meta.env.BASE_URL}images/home-bengali-traditional.png`,
    himachali_wood:       `${import.meta.env.BASE_URL}images/home-himachali-wood.png`,
    chettinad_mansion:    `${import.meta.env.BASE_URL}images/home-chettinad-mansion.png`,
  };

  const [viewMode, setViewMode] = useState<"render" | "elevation" | "3d" | "2d">("render");
  const [activeTab, setActiveTab] = useState<"rooms" | "infra" | "cost">("rooms");
  const [activeInfraLayer, setActiveInfraLayer] = useState<"electrical" | "plumbing">("electrical");
  const [showElectricalLayer, setShowElectricalLayer] = useState(false);
  const [showPlumbingLayer, setShowPlumbingLayer] = useState(false);
  const [analysisData, setAnalysisData] = useState<AnalysisData | null>(null);
  const [cadExporting, setCadExporting] = useState(false);
  const [cadError, setCadError] = useState("");
  const [cadHasValidationIssues, setCadHasValidationIssues] = useState(false);
  const [cadContextOpen, setCadContextOpen] = useState(false);
  const [cadContext, setCadContext] = useState<Partial<CADProjectContext>>(() => {
    try {
      const saved = sessionStorage.getItem(`archai_cad_context_${uploadId}`);
      return saved ? JSON.parse(saved) as Partial<CADProjectContext> : {};
    } catch {
      return {};
    }
  });
  const saveCadContext = useCallback((next: CADProjectContext) => {
    setCadContext(next);
    try { sessionStorage.setItem(`archai_cad_context_${uploadId}`, JSON.stringify(next)); } catch { /* unavailable storage */ }
    setCadContextOpen(false);
  }, [uploadId]);

  // Editable rooms for the 2D floor plan editor
  const [editableRooms, setEditableRooms] = useState<EditorRoom[]>([]);
  const [baseRooms, setBaseRooms]         = useState<EditorRoom[]>([]);

  const storedPlotScan = useMemo<Record<string, unknown> | null>(() => {
    try {
      const raw = sessionStorage.getItem("archai_plot_scan_pending");
      if (!raw) return null;
      const parsed = JSON.parse(raw) as unknown;
      return parsed && typeof parsed === "object" && !Array.isArray(parsed)
        ? parsed as Record<string, unknown>
        : null;
    } catch {
      return null;
    }
  }, [uploadId]);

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
  const cadRooms = useMemo(
    () => (liveTemplate?.rooms ?? []).map((room: any) => ({ id: room.id, name: room.name })),
    [liveTemplate?.rooms],
  );

  const handleExportCAD = useCallback((downloadFlaggedDraft = false) => {
    if (!data) return;
    setCadError("");
    setCadHasValidationIssues(false);
    if (!cadContext.levelCount) {
      setCadContextOpen(true);
      return;
    }
    setCadExporting(true);
    try {
      const template = (liveTemplate ?? data.template) as any;
      const project = buildCADProject(
        template,
        cadContext,
        storedPlotScan as Parameters<typeof buildCADProject>[2],
      );
      const missingAssignmentIssues = project.levelCount > 1
        ? project.validation.warnings.filter((issue) => issue.includes("has no floor assignment; no floor was inferred."))
        : [];
      const validationIssues = [...project.validation.errors, ...missingAssignmentIssues];
      if (validationIssues.length > 0 && !downloadFlaggedDraft) {
        setCadError(validationIssues.join("\n"));
        setCadHasValidationIssues(true);
        return;
      }
      // Read plot scan from sessionStorage (set during upload)
      generateCADReport({
        template,
        soilData: (data as any).soilData ?? null,
        geoData: (data as any).geoData ?? null,
        recommendations: data.recommendations as any,
        analysisData: analysisData ?? null,
        plotScan: storedPlotScan,
        projectContext: cadContext,
        costEstimate: data.costEstimate ?? null,
      });
    } catch (error) {
      setCadError(error instanceof Error ? error.message : "Could not generate the drawing set. Please check the room layout and try again.");
    } finally {
      setTimeout(() => setCadExporting(false), 800);
    }
  }, [data, liveTemplate, analysisData, storedPlotScan, cadContext]);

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
      <header className="h-16 bg-card border-b border-border flex items-center justify-between gap-4 overflow-x-auto px-4 shrink-0 z-20">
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

        <div className="flex shrink-0 items-center gap-3">
          <div className="bg-gray-100 p-1 rounded-lg flex items-center text-sm font-medium mr-2">
            <button onClick={() => setViewMode("render")} className={`px-3 py-1.5 rounded-md transition-all ${viewMode === "render" ? "bg-white shadow-sm text-primary" : "text-muted-foreground hover:text-foreground"}`}>
              Style Reference
            </button>
            <button onClick={() => setViewMode("elevation")} className={`px-3 py-1.5 rounded-md transition-all ${viewMode === "elevation" ? "bg-white shadow-sm text-primary" : "text-muted-foreground hover:text-foreground"}`}>
              Front Elevations
            </button>
            <button onClick={() => setViewMode("3d")} className={`px-3 py-1.5 rounded-md transition-all ${viewMode === "3d" ? "bg-white shadow-sm text-primary" : "text-muted-foreground hover:text-foreground"}`}>
              3D Blueprint
            </button>
            <button onClick={() => setViewMode("2d")} className={`px-3 py-1.5 rounded-md transition-all ${viewMode === "2d" ? "bg-white shadow-sm text-primary" : "text-muted-foreground hover:text-foreground"}`}>
              2D Plan
            </button>
          </div>

          <button
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(window.location.href);
                window.alert("Project link copied. It works while this server keeps the uploaded project; it is not a permanent saved project.");
              } catch {
                window.alert(`Copy this temporary project link: ${window.location.href}`);
              }
            }}
            className="hidden sm:flex items-center gap-2 px-4 py-2 bg-secondary text-secondary-foreground rounded-lg font-medium hover:bg-secondary/80 transition-colors"
          >
            <Share2 className="w-4 h-4" /> Copy link
          </button>
          <button type="button" onClick={() => setCadContextOpen(true)} data-testid="button-edit-cad-context"
            className="rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium hover:bg-muted">
            CAD details
          </button>
          <button
            onClick={() => handleExportCAD()}
            disabled={cadExporting}
            data-testid="button-download-cad-report"
            className="flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all bg-primary text-white hover:bg-primary/90 shadow-md shadow-primary/20 disabled:opacity-70 disabled:cursor-wait"
          >
            {cadExporting
              ? <Loader2 className="w-4 h-4 animate-spin" />
              : <FileDown className="w-4 h-4" />}
            {cadExporting ? "Generating…" : "CAD report (PDF)"}
          </button>
          {cadError && (
            <div className="max-w-64 text-xs text-red-700">
              <p role="alert" className="max-h-24 overflow-y-auto whitespace-pre-line">{cadError}</p>
              {cadHasValidationIssues && (
                <button
                  type="button"
                  onClick={() => handleExportCAD(true)}
                  className="mt-1 text-left font-semibold underline"
                >
                  Download preliminary PDF with flagged issues
                </button>
              )}
            </div>
          )}
          <CADContextDialog
            open={cadContextOpen}
            onOpenChange={setCadContextOpen}
            value={cadContext}
            rooms={cadRooms}
            onSave={saveCadContext}
          />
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
                        Climate: {geoData.climate}
                      </span>
                    )}
                    {soilData && (
                      <span className="flex items-center gap-1 px-2 py-0.5 bg-stone-100 text-stone-700 rounded-full text-[10px] font-semibold">
                        Soil: {soilData.label}
                      </span>
                    )}
                  </div>
                )}
                <p className="text-sm text-muted-foreground">{template.description}</p>
                <h3 className="font-semibold flex items-center gap-2 text-foreground"><Home className="w-4 h-4 text-primary" /> Rooms Directory</h3>
                <div className="space-y-2 mt-2">
                  {template.rooms.map((r: { name: string; width: number; length: number; color?: string }, i: number) => (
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
                          User-selected · untested
                        </span>
                      </div>
                      <p className="text-xs text-stone-700 leading-relaxed">This soil label is not a geotechnical report. Test bearing, groundwater, settlement and seasonal movement before choosing a foundation.</p>

                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="bg-white rounded-xl p-2.5 border border-stone-200">
                          <p className="text-stone-500 font-medium mb-0.5">Bearing Capacity</p>
                          <p className="font-bold text-stone-800">Not measured</p>
                        </div>
                        <div className="bg-white rounded-xl p-2.5 border border-stone-200">
                          <p className="text-stone-500 font-medium mb-0.5">Foundation Depth</p>
                          <p className="font-bold text-stone-800">Not determined</p>
                        </div>
                      </div>

                      <div className="bg-white rounded-xl p-3 border border-stone-200">
                        <p className="text-xs text-stone-500 font-medium mb-1 flex items-center gap-1">
                          <HardHat className="w-3 h-3" /> Foundation Design
                        </p>
                        <p className="text-sm font-bold text-stone-800">Requires site investigation and checked structural design</p>
                      </div>

                      <p className="text-xs text-stone-600">Foundation cost cannot be estimated reliably from a soil label alone.</p>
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

                {geoData && (geoData.localAuthority || geoData.applicableRegulations?.length) && (
                  <div>
                    <h3 className="font-semibold flex items-center gap-2 text-foreground mb-3">
                      <Building2 className="w-4 h-4 text-blue-500" /> Planning Jurisdiction
                    </h3>
                    <div className="bg-blue-50/60 border border-blue-100 rounded-2xl p-4 space-y-3">
                      <div className="space-y-1.5 text-xs text-blue-950/80">
                        {geoData.projectName && <div className="flex justify-between gap-3"><span className="text-blue-700/70">Project</span><span className="font-semibold text-right">{geoData.projectName}</span></div>}
                        {geoData.location && <div className="flex justify-between gap-3"><span className="text-blue-700/70">Location</span><span className="font-semibold text-right">{geoData.location}</span></div>}
                        <div className="flex justify-between gap-3"><span className="text-blue-700/70">State</span><span className="font-semibold text-right">{geoData.state}</span></div>
                        {geoData.district && <div className="flex justify-between gap-3"><span className="text-blue-700/70">District</span><span className="font-semibold text-right">{geoData.district}</span></div>}
                        {geoData.localAuthority && <div className="flex justify-between gap-3"><span className="text-blue-700/70">Local authority</span><span className="font-semibold text-right">{geoData.localAuthority}</span></div>}
                      </div>
                      {geoData.applicableRegulations?.length ? (
                        <details className="border-t border-blue-100 pt-3">
                          <summary className="cursor-pointer text-xs font-semibold text-blue-800">Regulations to verify</summary>
                          <ul className="mt-2 list-disc space-y-1 pl-4 text-[11px] leading-relaxed text-blue-900/75">
                            {geoData.applicableRegulations.map((item) => <li key={item}>{item}</li>)}
                          </ul>
                        </details>
                      ) : null}
                      {geoData.planningConstraints?.length ? (
                        <details className="border-t border-blue-100 pt-3">
                          <summary className="cursor-pointer text-xs font-semibold text-blue-800">Planning constraints to check</summary>
                          <ul className="mt-2 list-disc space-y-1 pl-4 text-[11px] leading-relaxed text-blue-900/75">
                            {geoData.planningConstraints.map((item) => <li key={item}>{item}</li>)}
                          </ul>
                        </details>
                      ) : null}
                      {geoData.designRecommendations?.length ? (
                        <details className="border-t border-blue-100 pt-3">
                          <summary className="cursor-pointer text-xs font-semibold text-blue-800">AI regional recommendations</summary>
                          <ul className="mt-2 list-disc space-y-1 pl-4 text-[11px] leading-relaxed text-blue-900/75">
                            {geoData.designRecommendations.map((item) => <li key={item}>{item}</li>)}
                          </ul>
                        </details>
                      ) : null}
                    </div>
                  </div>
                )}

                <section aria-label="Electrical and plumbing design recommendations">
                  <div className="grid grid-cols-2 gap-2 mb-3">
                    <button
                      type="button"
                      onClick={() => setActiveInfraLayer("electrical")}
                      aria-pressed={activeInfraLayer === "electrical"}
                      className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition-colors ${activeInfraLayer === "electrical" ? "border-amber-300 bg-amber-50 text-amber-900" : "border-border bg-background text-muted-foreground hover:bg-muted"}`}
                    >
                      <Zap className="w-4 h-4 text-amber-500" />
                      Electrical
                      <span className="rounded-full bg-white/80 px-1.5 py-0.5 text-[10px]">{recommendations.electrical.length}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveInfraLayer("plumbing")}
                      aria-pressed={activeInfraLayer === "plumbing"}
                      className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition-colors ${activeInfraLayer === "plumbing" ? "border-blue-300 bg-blue-50 text-blue-900" : "border-border bg-background text-muted-foreground hover:bg-muted"}`}
                    >
                      <Droplets className="w-4 h-4 text-blue-500" />
                      Plumbing
                      <span className="rounded-full bg-white/80 px-1.5 py-0.5 text-[10px]">{recommendations.plumbing.length}</span>
                    </button>
                  </div>

                  <div className={`rounded-2xl border p-4 ${activeInfraLayer === "electrical" ? "border-amber-100 bg-amber-50/30" : "border-blue-100 bg-blue-50/30"}`}>
                    <div className="mb-3 flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-semibold flex items-center gap-2 text-foreground">
                          {activeInfraLayer === "electrical"
                            ? <><Zap className="w-4 h-4 text-amber-500" /> Electrical concept</>
                            : <><Droplets className="w-4 h-4 text-blue-500" /> Plumbing concept</>}
                        </h3>
                        <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                          Project-specific layout suggestions from the design response; conceptual locations only, not an engineered or approved plan.
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full bg-white px-2 py-1 text-[10px] font-semibold text-muted-foreground border border-border">
                        {activeInfraLayer === "electrical" ? recommendations.electrical.length : recommendations.plumbing.length} items
                      </span>
                    </div>
                    <div className="space-y-2">
                      {(activeInfraLayer === "electrical" ? recommendations.electrical : recommendations.plumbing).map((item, i) => (
                        <div key={item.id ?? i} className="rounded-xl border border-white/80 bg-white/80 p-3">
                          <div className="flex items-start gap-2">
                            <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${activeInfraLayer === "electrical" ? "bg-amber-500" : "bg-blue-500"}`} />
                            <div className="min-w-0">
                              <p className="text-sm leading-snug text-foreground">{formatMepDescription(item.description)}</p>
                              <p className="mt-1 text-[10px] text-muted-foreground">
                                {item.type.replace(/_/g, " ")} · conceptual position {item.x.toFixed(1)}, {item.y.toFixed(1)} ft from plot origin
                                {item.endX !== undefined && item.endY !== undefined
                                  ? ` · route endpoint ${item.endX.toFixed(1)}, ${item.endY.toFixed(1)} ft`
                                  : ""}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                      {(activeInfraLayer === "electrical" ? recommendations.electrical : recommendations.plumbing).length === 0 && (
                        <p className="rounded-xl border border-dashed border-border bg-white/70 p-3 text-sm text-muted-foreground">
                          No {activeInfraLayer} recommendations were returned for this project.
                        </p>
                      )}
                    </div>
                    <p className="mt-3 border-t border-border/70 pt-2 text-[10px] leading-relaxed text-muted-foreground">
                      Counts show returned concept elements only. No electrical load, circuit rating, pipe sizing, code compliance, or approval is established here; a qualified designer must verify the project.
                    </p>
                  </div>
                </section>

                <div>
                  <h3 className="font-semibold flex items-center gap-2 text-foreground mb-3"><Layers className="w-4 h-4 text-purple-500" /> Structural Notes</h3>
                  <ul className="list-disc list-inside space-y-1 ml-4 text-sm text-muted-foreground">
                    {recommendations.structural.map((st: string, i: number) => <li key={i}>{st}</li>)}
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
                      <p className="mt-3 rounded-lg border border-amber-300/50 bg-amber-400/15 px-3 py-2 text-xs font-semibold leading-relaxed text-amber-100">
                        Illustrative plot-area budget only — not a project quotation or approved built-up area. Local quotations and a measured plan are required.
                      </p>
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
                        {costEstimate.breakdown.map((b: { category: string; amount: string | number; unit: string }, i: number) => (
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
                  alt={`${template.name} illustrative architectural style reference, not a render of this plot`}
                  className="w-full h-full object-cover"
                  onError={(event) => {
                    const fallback = STYLE_IMAGES["modern"];
                    if (event.currentTarget.src !== fallback) {
                      event.currentTarget.src = fallback;
                    }
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/10" />

                <div className="absolute top-5 left-5 bg-black/40 backdrop-blur-md text-white text-xs px-3 py-1.5 rounded-full flex items-center gap-2 border border-white/10">
                  <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                   Illustrative Style Reference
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
                      Soil: {soilData.label}
                    </div>
                  )}
                </div>

                <div className="absolute bottom-0 left-0 right-0 p-6">
                   <p className="text-xs font-bold text-white/50 uppercase tracking-widest mb-1">Conceptual Layout · Reference Image</p>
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
                        Climate: {geoData.climate}
                      </span>
                    )}
                    {!isFree && costEstimate && (
                      <span className="px-2.5 py-1 bg-amber-500/90 backdrop-blur-sm text-white text-xs font-semibold rounded-full border border-amber-300/50">
                        Illustrative budget ₹{(costEstimate.total / 100000).toFixed(1)}L
                      </span>
                    )}
                  </div>
                  {!isFree && costEstimate && (
                    <p className="mt-2 max-w-2xl rounded-lg border border-amber-200/50 bg-black/55 px-3 py-2 text-[11px] font-semibold leading-relaxed text-amber-50">
                      Plot-area budget only—not a project quotation or approved built-up area. Local quotations and a measured plan are required.
                    </p>
                  )}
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

          {viewMode === "elevation" && (
            <main className="absolute inset-0 z-10 overflow-y-auto bg-[#f3f0eb] p-4 sm:p-7 custom-scrollbar">
              <div className="mx-auto max-w-6xl pb-8">
                <FrontElevationGallery
                  uploadId={uploadId}
                  plotWidth={template.plotWidth}
                  plotLength={template.plotLength}
                  plotStyle={template.style}
                  geoData={geoData ?? undefined}
                  plotScan={storedPlotScan}
                />
              </div>
            </main>
          )}

          {/* 3D view hint */}
          {viewMode === "3d" && (
            <>
              <div className="absolute top-5 left-5 z-20 flex gap-2 rounded-xl border border-white/50 bg-white/90 p-2 shadow-lg backdrop-blur">
                <button
                  type="button"
                  onClick={() => setShowElectricalLayer((visible) => !visible)}
                  aria-pressed={showElectricalLayer}
                  className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${showElectricalLayer ? "bg-amber-100 text-amber-900" : "bg-gray-100 text-gray-500"}`}
                >
                  <Zap className="h-3.5 w-3.5" /> Electrical ({recommendations.electrical.length})
                </button>
                <button
                  type="button"
                  onClick={() => setShowPlumbingLayer((visible) => !visible)}
                  aria-pressed={showPlumbingLayer}
                  className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${showPlumbingLayer ? "bg-blue-100 text-blue-900" : "bg-gray-100 text-gray-500"}`}
                >
                  <Droplets className="h-3.5 w-3.5" /> Plumbing ({recommendations.plumbing.length})
                </button>
              </div>
              {webglSupported && <div className="absolute bottom-6 right-6 z-20 bg-black/60 backdrop-blur-md text-white text-xs px-4 py-2 rounded-full flex items-center gap-3">
                <Info className="w-4 h-4 text-white/70" />
                <span>Left click to rotate · Scroll to zoom · Right click to pan</span>
              </div>}
            </>
          )}

          {/* 3D Canvas */}
          {viewMode === "3d" && (
            webglSupported === false
              ? <IsometricFallback template={liveTemplate ?? template}
                  electrical={showElectricalLayer ? recommendations.electrical : []}
                  plumbing={showPlumbingLayer ? recommendations.plumbing : []} />
              : webglSupported === null
              ? <div className="absolute inset-0 flex items-center justify-center bg-[#e9e9df]">
                  <div className="h-2 w-36 animate-pulse rounded-full bg-[#c5cec4]" aria-label="Preparing design view" />
                </div>
              : <Suspense fallback={
              <div className="absolute inset-0 flex items-center justify-center z-30 bg-background/50 backdrop-blur-sm">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            }>
              <Canvas shadows camera={{ position: [0, 120, 120], fov: 42 }}>
                <ThreeScene
                  template={liveTemplate ?? template}
                  recommendations={{
                    ...recommendations,
                    electrical: showElectricalLayer ? recommendations.electrical : [],
                    plumbing: showPlumbingLayer ? recommendations.plumbing : [],
                  }}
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
              {webglSupported === false && <div className="pointer-events-none absolute bottom-3 right-3 max-w-[240px] rounded-lg border border-[#c6c5b7] bg-[#f8f5ed]/95 px-3 py-2 text-[10px] font-semibold leading-snug text-[#476056] shadow-sm sm:bottom-5 sm:right-5 sm:max-w-xs sm:text-xs">
                Conceptual SVG floor plan. WebGL is unavailable; dimensions and room positions follow the supplied design, not an approved construction drawing.
              </div>}
            </div>
          )}

        </main>
      </div>
    </div>
  );
}
