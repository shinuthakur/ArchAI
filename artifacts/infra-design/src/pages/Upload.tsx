import { useState, useCallback, useEffect, useRef, Suspense } from "react";
import { useLocation, useSearch } from "wouter";
import { useDropzone } from "react-dropzone";
import {
  Upload as UploadIcon, Image as ImageIcon, X, AlertCircle, Loader2,
  CheckCircle2, MapPin, Navigation, ChevronDown, Info, TriangleAlert,
  ScanLine, Sparkles, Eye
} from "lucide-react";

interface PlotScan {
  plotShape?: string;
  estimatedWidth?: number | null;
  estimatedLength?: number | null;
  estimatedAreaSqFt?: number | null;
  confidence?: string;
  dimensionConfidence?: string;
  dimensionBasis?: string;
  dimensionEvidence?: string;
  boundaryConfidence?: string;
  roadFacing?: string;
  roadSidesImageRelative?: string[];
  roadEvidence?: string;
  northSource?: string;
  numberOfRoadSides?: number;
  boundaryDescription?: string;
  surroundings?: { north?: string; south?: string; east?: string; west?: string };
  surroundingsImageRelative?: { top?: string; right?: string; bottom?: string; left?: string };
  existingStructures?: string;
  vegetation?: string;
  topography?: string;
  soilVisible?: string;
  imageType?: string;
  vastuObservation?: string;
  keyObservations?: string[];
  recommendedEntrance?: string;
  plotSuitability?: string;
  warnings?: string[];
  aiSuggestion?: string;
}
import { motion } from "framer-motion";
import { Navbar } from "@/components/layout/Navbar";
import { useUploadPlotMutation } from "@/hooks/use-infra-api";
import type { PlotUploadInputTier, PlotUploadInputPlotStyle } from "@workspace/api-client-react";
import { PlotWireframe } from "@/components/viewer/PlotWireframe";

const INDIA_STATE_DATA = [
  { value: "delhi",       label: "Delhi / NCR",           region: "North India",     climate: "Composite" },
  { value: "up",          label: "Uttar Pradesh",         region: "North India",     climate: "Composite" },
  { value: "haryana",     label: "Haryana",               region: "North India",     climate: "Composite" },
  { value: "punjab",      label: "Punjab",                region: "North India",     climate: "Composite" },
  { value: "rajasthan",   label: "Rajasthan",             region: "North India",     climate: "Hot & Dry" },
  { value: "himachal",    label: "Himachal Pradesh",      region: "North India",     climate: "Cold & Sunny" },
  { value: "uttarakhand", label: "Uttarakhand",           region: "North India",     climate: "Cold & Cloudy" },
  { value: "jk",          label: "J&K / Ladakh",          region: "North India",     climate: "Cold & Sunny" },
  { value: "maharashtra", label: "Maharashtra",           region: "West India",      climate: "Hot & Humid" },
  { value: "gujarat",     label: "Gujarat",               region: "West India",      climate: "Hot & Dry" },
  { value: "goa",         label: "Goa",                   region: "West India",      climate: "Warm & Humid" },
  { value: "karnataka",   label: "Karnataka",             region: "South India",     climate: "Warm & Humid" },
  { value: "tamilnadu",   label: "Tamil Nadu",            region: "South India",     climate: "Hot & Humid" },
  { value: "kerala",      label: "Kerala",                region: "South India",     climate: "Warm & Humid" },
  { value: "andhra",      label: "Andhra Pradesh",        region: "South India",     climate: "Hot & Humid" },
  { value: "telangana",   label: "Telangana",             region: "South India",     climate: "Hot & Dry" },
  { value: "westbengal",  label: "West Bengal",           region: "East India",      climate: "Warm & Humid" },
  { value: "odisha",      label: "Odisha",                region: "East India",      climate: "Hot & Humid" },
  { value: "bihar",       label: "Bihar",                 region: "East India",      climate: "Composite" },
  { value: "jharkhand",   label: "Jharkhand",             region: "East India",      climate: "Composite" },
  { value: "mp",          label: "Madhya Pradesh",        region: "Central India",   climate: "Composite" },
  { value: "chhattisgarh",label: "Chhattisgarh",         region: "Central India",   climate: "Hot & Humid" },
  { value: "assam",       label: "Assam",                 region: "Northeast India", climate: "Warm & Humid" },
  { value: "meghalaya",   label: "Meghalaya",             region: "Northeast India", climate: "Cold & Cloudy" },
  { value: "manipur",     label: "Manipur",               region: "Northeast India", climate: "Warm & Humid" },
  { value: "nagaland",    label: "Nagaland",              region: "Northeast India", climate: "Cold & Cloudy" },
  { value: "sikkim",      label: "Sikkim",                region: "Northeast India", climate: "Cold & Sunny" },
  { value: "tripura",     label: "Tripura",               region: "Northeast India", climate: "Warm & Humid" },
  { value: "arunachal",   label: "Arunachal Pradesh",     region: "Northeast India", climate: "Cold & Cloudy" },
  { value: "mizoram",     label: "Mizoram",               region: "Northeast India", climate: "Cold & Cloudy" },
];

const SOIL_TYPES = [
  { value: "loamy",        label: "Loamy Soil",                 sub: "Site test required",               color: "bg-amber-700" },
  { value: "clay",         label: "Clay Soil",                  sub: "Foundation depends on testing",   color: "bg-orange-500" },
  { value: "sandy",        label: "Sandy Soil",                 sub: "Check bearing and groundwater",   color: "bg-yellow-400" },
  { value: "rocky",        label: "Rocky / Hard Rock",          sub: "Confirm rock quality on site",    color: "bg-gray-500" },
  { value: "black_cotton", label: "Black Cotton (Regur)",        sub: "Check shrink–swell before design",color: "bg-gray-900" },
  { value: "red_laterite", label: "Red / Laterite",             sub: "South & coastal India",            color: "bg-red-600" },
  { value: "alluvial",     label: "Alluvial / Delta Soil",      sub: "Check flood and groundwater",     color: "bg-teal-600" },
  { value: "silty",        label: "Silty Soil",                 sub: "Settlement check needed",         color: "bg-stone-500" },
  { value: "gravelly",     label: "Gravelly Soil",              sub: "Confirm layer and bearing",       color: "bg-slate-400" },
  { value: "murrum",       label: "Murrum (Decomposed Rock)",    sub: "Common across Deccan plateau",     color: "bg-lime-700" },
];

const REGIONS_BY_STATE = Object.fromEntries(INDIA_STATE_DATA.map(s => [s.value, s.region]));
const CLIMATE_BY_STATE  = Object.fromEntries(INDIA_STATE_DATA.map(s => [s.value, s.climate]));

const AUTHORITY_HINTS: Record<string, string[]> = {
  karnataka: ["BBMP", "BDA", "BMRDA", "City Municipal Council / Town Municipal Council", "Grama Panchayat / Local Planning Authority"],
  tamilnadu: ["CMDA", "DTCP Tamil Nadu", "Municipal Corporation / Municipality", "Town Panchayat", "Village Panchayat"],
  kerala: ["Municipal Corporation / Municipality (KMBR)", "Grama Panchayat (KPBR)", "Development Authority", "Other local authority"],
  andhra: ["APCRDA", "DTCP Andhra Pradesh", "Municipal Corporation / Municipality", "Nagar Panchayat", "Gram Panchayat"],
  telangana: ["GHMC", "HMDA", "DTCP Telangana", "Municipal Corporation / Municipality", "Gram Panchayat"],
  goa: ["North Goa Planning and Development Authority", "South Goa Planning and Development Authority", "Municipality / Corporation", "Village Panchayat"],
};

function authorityHintsForState(state: string): string[] {
  return AUTHORITY_HINTS[state] ?? ["Municipal Corporation / Municipality", "Development Authority / Planning Authority", "Town Panchayat", "Gram Panchayat", "Other local authority"];
}

function guessStateFromCoords(lat: number, lng: number): string {
  if (lat > 28 && lng > 76 && lng < 80) return "delhi";
  if (lat > 28 && lng > 73 && lng < 77) return "haryana";
  if (lat > 29 && lng > 73 && lng < 77) return "punjab";
  if (lat > 24 && lat < 30 && lng > 70 && lng < 78) return "rajasthan";
  if (lat > 25 && lat < 30 && lng > 77 && lng < 84) return "up";
  if (lat > 30 && lng > 76 && lng < 80) return "himachal";
  if (lat > 29 && lng > 78 && lng < 82) return "uttarakhand";
  if (lat > 18 && lat < 28 && lng > 72 && lng < 76) return "gujarat";
  if (lat > 15 && lat < 23 && lng > 73 && lng < 80) return "maharashtra";
  if (lat > 14 && lat < 19 && lng > 74 && lng < 78) return "goa";
  if (lat > 11 && lat < 18 && lng > 74 && lng < 78) return "karnataka";
  if (lat > 8 && lat < 13 && lng > 76 && lng < 80) return "tamilnadu";
  if (lat > 8 && lat < 13 && lng > 74 && lng < 77) return "kerala";
  if (lat > 14 && lat < 20 && lng > 78 && lng < 84) return "andhra";
  if (lat > 16 && lat < 20 && lng > 77 && lng < 81) return "telangana";
  if (lat > 21 && lat < 27 && lng > 85 && lng < 92) return "westbengal";
  if (lat > 18 && lat < 23 && lng > 82 && lng < 87) return "odisha";
  if (lat > 24 && lat < 28 && lng > 83 && lng < 88) return "bihar";
  if (lat > 21 && lat < 25 && lng > 83 && lng < 87) return "jharkhand";
  if (lat > 21 && lat < 27 && lng > 74 && lng < 82) return "mp";
  if (lat > 17 && lat < 24 && lng > 81 && lng < 84) return "chhattisgarh";
  if (lat > 24 && lat < 28 && lng > 89 && lng < 96) return "assam";
  if (lat > 25 && lat < 27 && lng > 90 && lng < 93) return "meghalaya";
  if (lat > 23 && lat < 26 && lng > 93 && lng < 95) return "manipur";
  if (lat > 25 && lat < 28 && lng > 93 && lng < 96) return "nagaland";
  return "up";
}

export default function Upload() {
  const [, setLocation] = useLocation();
  const search = useSearch();
  const queryStyle = new URLSearchParams(search).get("style") as PlotUploadInputPlotStyle | null;

  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [plotScan, setPlotScan] = useState<PlotScan | null>(null);
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState("");
  const scanRequestId = useRef(0);

  const [width,    setWidth]    = useState<string>("30");
  const [length,   setLength]   = useState<string>("40");
  const [style,    setStyle]    = useState<PlotUploadInputPlotStyle>(queryStyle || "modern");
  const [tier,     setTier]     = useState<PlotUploadInputTier>("basic");
  const [projectName, setProjectName] = useState<string>("My Home Project");
  const [location, setLocationName] = useState<string>("");
  const [district, setDistrict] = useState<string>("");
  const [localAuthority, setLocalAuthority] = useState<string>("");
  const [soilType, setSoilType] = useState<string>("loamy");
  const [geoState, setGeoState] = useState<string>("up");
  const [latitude,  setLatitude]  = useState<number | undefined>(undefined);
  const [longitude, setLongitude] = useState<number | undefined>(undefined);
  const [geoDetecting, setGeoDetecting] = useState(false);
  const [geoDetected,  setGeoDetected]  = useState(false);

  const selectedSoil   = SOIL_TYPES.find(s => s.value === soilType) ?? SOIL_TYPES[0];
  const selectedRegion = REGIONS_BY_STATE[geoState] ?? "North India";
  const selectedClimate = CLIMATE_BY_STATE[geoState] ?? "Composite";
  const authorityHints = authorityHintsForState(geoState);

  const uploadMutation = useUploadPlotMutation();

  const handleGeoDetect = () => {
    if (!navigator.geolocation) return;
    setGeoDetecting(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setLatitude(lat);
        setLongitude(lng);
        const guessed = guessStateFromCoords(lat, lng);
        setGeoState(guessed);
        setGeoDetecting(false);
        setGeoDetected(true);
      },
      () => setGeoDetecting(false),
      { timeout: 8000 }
    );
  };

  const scanImage = useCallback(async (f: File) => {
    const requestId = ++scanRequestId.current;
    setScanning(true);
    setScanError("");
    setPlotScan(null);
    sessionStorage.removeItem("archai_plot_scan_pending");
    try {
      // Compress image to max 1536px — large enough to preserve dimension text,
      // north arrows, scale bars, and survey markers for accurate AI analysis.
      const compressedB64 = await new Promise<string>((resolve, reject) => {
        const img = new Image();
        const objectUrl = URL.createObjectURL(f);
        img.onload = () => {
          const maxDim = 1536;
          let w = img.naturalWidth, h = img.naturalHeight;
          if (w > maxDim || h > maxDim) {
            if (w >= h) { h = Math.round(h * maxDim / w); w = maxDim; }
            else { w = Math.round(w * maxDim / h); h = maxDim; }
          }
          const canvas = document.createElement("canvas");
          canvas.width = w; canvas.height = h;
          const ctx = canvas.getContext("2d");
          if (!ctx) { URL.revokeObjectURL(objectUrl); reject(new Error("Canvas not available")); return; }
          // Preserve detail while resizing plan/sketch images.
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = "high";
          ctx.drawImage(img, 0, 0, w, h);
          URL.revokeObjectURL(objectUrl);
          // Use 0.92 quality — preserves fine text (dimensions, survey numbers)
          resolve(canvas.toDataURL("image/jpeg", 0.92).split(",")[1]);
        };
        img.onerror = () => { URL.revokeObjectURL(objectUrl); reject(new Error("Image decode failed")); };
        img.src = objectUrl;
      });

      const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "") || "";
      const resp = await fetch(`${BASE}/api/plots/scan-image`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64: compressedB64, mimeType: "image/jpeg" }),
      });
      const data = await resp.json().catch(() => null);
      if (!resp.ok) throw new Error(typeof data?.error === "string" ? data.error : `Scan service returned ${resp.status}. Try again shortly.`);
      if (!data?.scan || typeof data.scan !== "object") throw new Error("The scan returned no results. Please try another image.");
      if (requestId === scanRequestId.current) {
        setPlotScan(data.scan);
        // Only auto-fill dimensions when the vision model has measurement
        // evidence, not when it has inferred proportions from pixels.
        const trustedDimensionBasis = ["explicit-label", "scale-bar", "survey-reference", "known-object"];
        if (data.scan.dimensionConfidence === "high" &&
            trustedDimensionBasis.includes(data.scan.dimensionBasis) &&
            data.scan.estimatedWidth && data.scan.estimatedLength) {
          setWidth(String(Math.round(data.scan.estimatedWidth)));
          setLength(String(Math.round(data.scan.estimatedLength)));
        }
        sessionStorage.setItem("archai_plot_scan_pending", JSON.stringify(data.scan));
      }
    } catch (error) {
      if (requestId === scanRequestId.current) {
        setScanError(error instanceof Error ? error.message : "The image scan failed. Try again or enter your dimensions manually.");
      }
    } finally {
      if (requestId === scanRequestId.current) setScanning(false);
    }
  }, []);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      const selected = acceptedFiles[0];
      setFile(selected);
      setPreview(URL.createObjectURL(selected));
      scanImage(selected);
    }
  }, [scanImage]);

  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    onDrop,
    accept: { 'image/jpeg': ['.jpg', '.jpeg'], 'image/png': ['.png'], 'image/webp': ['.webp'] },
    maxFiles: 1,
    maxSize: 10 * 1024 * 1024,
  });

  const clearFile = () => {
    scanRequestId.current += 1;
    setFile(null);
    setPlotScan(null);
    setScanning(false);
    setScanError("");
    if (preview) { URL.revokeObjectURL(preview); setPreview(null); }
    sessionStorage.removeItem("archai_plot_scan_pending");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    uploadMutation.mutate(
      {
        image: file ?? undefined,
         projectName,
         location,
         district,
         localAuthority,
        plotWidth: parseFloat(width),
        plotLength: parseFloat(length),
        plotStyle: style,
        tier,
        soilType,
        geoRegion: selectedRegion,
        geoState: INDIA_STATE_DATA.find(s => s.value === geoState)?.label ?? geoState,
        climate: selectedClimate,
        latitude,
        longitude,
      },
      { onSuccess: (data) => setLocation(`/preview/${data.uploadId}`) }
    );
  };

  return (
    <div className="min-h-screen bg-gray-50/50 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-24 sm:px-6 lg:px-8 flex flex-col lg:flex-row gap-8">

        {/* Left: Upload Zone */}
        <div className="flex-1 flex flex-col">
          <div className="mb-6">
            <h1 className="text-3xl font-bold tracking-tight text-foreground">Upload Plot Image</h1>
            <p className="text-muted-foreground mt-2">Upload a sketch, blueprint, or satellite image of your plot. Or skip — we'll generate from your settings.</p>
          </div>

          <div
            {...getRootProps()}
            className={`
              flex-1 min-h-[420px] border-2 border-dashed rounded-3xl flex flex-col items-center justify-center text-center transition-all duration-200 cursor-pointer overflow-hidden relative
              ${isDragActive ? 'border-primary bg-primary/5' : 'border-border bg-card hover:border-primary/50'}
              ${isDragReject ? 'border-destructive bg-destructive/5' : ''}
              ${preview ? 'p-0 border-none' : ''}
            `}
          >
            <input {...getInputProps()} />

            {preview ? (
              <div className="w-full h-full relative group">
                <img src={preview} alt="Plot preview" className="w-full h-full object-cover rounded-3xl" />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-3xl backdrop-blur-sm">
                  <p className="text-white font-medium flex items-center gap-2"><UploadIcon className="w-5 h-5" /> Click or drag to replace</p>
                </div>
                <button
                  onClick={(e) => { e.stopPropagation(); clearFile(); }}
                  className="absolute top-4 right-4 p-2 bg-black/50 hover:bg-black/70 text-white rounded-full transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>

                {/* Scan status overlay */}
                {scanning && (
                  <div className="absolute bottom-4 left-4 right-4 bg-black/70 backdrop-blur-md text-white rounded-2xl px-4 py-3 flex items-center gap-3">
                    <ScanLine className="w-5 h-5 text-primary animate-pulse shrink-0" />
                    <div>
                      <p className="text-sm font-semibold">AI Vision Scanning…</p>
                      <p className="text-xs text-white/60">Analyzing plot shape, road facing & surroundings</p>
                    </div>
                  </div>
                )}

                {scanError && !scanning && (
                  <div className="absolute bottom-4 left-4 right-4 bg-orange-900/80 backdrop-blur-md text-white rounded-2xl px-4 py-3 flex items-center gap-3">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <p role="alert" className="text-xs">{scanError}</p>
                  </div>
                )}

                {plotScan && !scanning && (
                  <div className="absolute bottom-4 left-4 right-4 bg-black/80 backdrop-blur-md text-white rounded-2xl px-4 py-3 space-y-2">
                    <div className="flex items-center gap-2">
                      <Eye className="w-4 h-4 text-primary shrink-0" />
                      <span className="text-sm font-bold text-primary">AI Plot Scan Complete</span>
                      <span className={`ml-auto text-[10px] font-bold px-2 py-0.5 rounded-full ${plotScan.confidence === "high" ? "bg-green-500" : plotScan.confidence === "medium" ? "bg-amber-500" : "bg-gray-500"}`}>
                        {plotScan.confidence?.toUpperCase() ?? "LOW"} CONFIDENCE
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 text-xs">
                      {plotScan.plotShape && <div><span className="text-white/50">Shape:</span> <span className="font-semibold capitalize">{plotScan.plotShape}</span></div>}
                      <div><span className="text-white/50">Road:</span> <span className="font-semibold">{plotScan.roadFacing && plotScan.roadFacing !== "unknown" ? plotScan.roadFacing : plotScan.roadSidesImageRelative?.length ? `${plotScan.roadSidesImageRelative.join(", ")} of image` : "Not established"}</span></div>
                      {plotScan.topography && <div><span className="text-white/50">Terrain:</span> <span className="font-semibold capitalize">{plotScan.topography}</span></div>}
                      {plotScan.recommendedEntrance && <div><span className="text-white/50">Entry:</span> <span className="font-semibold">{plotScan.recommendedEntrance}</span></div>}
                      {plotScan.dimensionBasis && <div><span className="text-white/50">Dimensions:</span> <span className="font-semibold">{plotScan.dimensionBasis.replaceAll("-", " ")}</span></div>}
                    </div>
                    {plotScan.keyObservations?.[0] && (
                      <p className="text-[11px] text-white/70 flex items-start gap-1.5">
                        <Sparkles className="w-3 h-3 shrink-0 mt-0.5 text-primary" />
                        {plotScan.keyObservations[0]}
                      </p>
                    )}
                    {plotScan.estimatedWidth && plotScan.estimatedLength && plotScan.dimensionConfidence === "high" && (
                      <div className="bg-primary/20 border border-primary/30 rounded-xl px-3 py-1.5 text-xs flex items-center gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-primary shrink-0" />
                        <span>Dimensions auto-filled: <strong>{Math.round(plotScan.estimatedWidth)} × {Math.round(plotScan.estimatedLength)} ft</strong></span>
                      </div>
                    )}
                    {plotScan.dimensionEvidence && plotScan.dimensionConfidence !== "high" && (
                      <p className="text-[11px] text-amber-200/90">
                        Verify dimensions manually: {plotScan.dimensionEvidence}
                      </p>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="absolute inset-0 flex flex-col">
                <div className="absolute top-4 left-4 z-10 flex items-center gap-2 bg-white/90 backdrop-blur-sm border border-primary/20 rounded-full px-3 py-1.5 shadow-sm">
                  <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                  <span className="text-xs font-semibold text-primary">AI Structural Preview</span>
                  <span className="text-xs text-muted-foreground font-mono">{width}×{length} ft</span>
                </div>

                <div className="absolute top-4 right-4 z-10 flex flex-col gap-1.5 bg-white/90 backdrop-blur-sm border border-border rounded-xl px-3 py-2 shadow-sm">
                  <span className="text-xs font-semibold text-foreground mb-0.5">Framework</span>
                  <span className="flex items-center gap-2 text-xs text-muted-foreground"><span className="w-3 h-0.5 rounded bg-blue-500 inline-block" /> Sewage pipes</span>
                  <span className="flex items-center gap-2 text-xs text-muted-foreground"><span className="w-3 h-0.5 rounded bg-yellow-400 inline-block" /> Electrical</span>
                  <span className="flex items-center gap-2 text-xs text-muted-foreground"><span className="w-3 h-0.5 rounded bg-indigo-400 inline-block" /> Structure</span>
                </div>

                <div className="flex-1">
                  <Suspense fallback={<div className="w-full h-full flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>}>
                    <PlotWireframe width={parseFloat(width) || 30} length={parseFloat(length) || 40} />
                  </Suspense>
                </div>

                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-white/95 via-white/60 to-transparent pt-12 pb-5 px-6 pointer-events-none">
                  <p className="text-sm font-semibold text-foreground flex items-center justify-center gap-2">
                    <ImageIcon className="w-4 h-4 text-primary" /> Drag & drop your plot image to overlay
                  </p>
                  <div className="mt-2 flex items-center justify-center gap-4 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5 text-green-500" /> JPG, PNG, WEBP</span>
                    <span className="flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5 text-green-500" /> Max 10MB</span>
                    <span className="text-muted-foreground/60">or generate without image</span>
                  </div>
                </div>

                {isDragActive && (
                  <div className="absolute inset-0 bg-primary/10 border-2 border-primary rounded-3xl flex items-center justify-center z-20 backdrop-blur-sm">
                    <p className="text-primary font-bold text-lg">Drop to upload your plot image</p>
                  </div>
                )}
              </div>
            )}
          </div>
          {file && scanError && !scanning && (
            <button type="button" onClick={() => scanImage(file)} className="mt-3 text-sm font-semibold text-primary hover:underline">
              Retry plot scan
            </button>
          )}
          {plotScan && !scanning && (
            <section className="mt-4 rounded-2xl border border-border bg-card p-4 text-sm" aria-label="Plot scan observations">
              <h2 className="font-semibold text-foreground">What the image shows</h2>
              <p className="mt-1 text-xs text-muted-foreground">Image observations are not a survey. Compass directions require a visible north reference; verify boundaries and road access on site.</p>
              <dl className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-xs">
                <div><dt className="text-muted-foreground">Boundary / shape</dt><dd className="font-medium">{plotScan.plotShape || "Unknown"}{plotScan.boundaryDescription ? ` — ${plotScan.boundaryDescription}` : ""}</dd></div>
                <div><dt className="text-muted-foreground">North reference</dt><dd className="font-medium">{plotScan.northSource === "not-visible" ? "Not visible — image-relative directions only" : plotScan.northSource || "Not established"}</dd></div>
                <div><dt className="text-muted-foreground">Road sides</dt><dd className="font-medium">{plotScan.roadSidesImageRelative?.length ? plotScan.roadSidesImageRelative.join(", ") + " of image" : "Not established"}{plotScan.numberOfRoadSides != null ? ` (${plotScan.numberOfRoadSides} identified)` : ""}</dd></div>
                <div><dt className="text-muted-foreground">Road evidence</dt><dd className="font-medium">{plotScan.roadEvidence || "Not established"}</dd></div>
                {(["top", "right", "bottom", "left"] as const).map(side => (
                  <div key={side}><dt className="text-muted-foreground capitalize">{side} of image</dt><dd className="font-medium">{plotScan.surroundingsImageRelative?.[side] || "Unknown"}</dd></div>
                ))}
              </dl>
              {plotScan.warnings?.length ? <ul className="mt-3 list-disc list-inside text-xs text-amber-800">{plotScan.warnings.map((warning, index) => <li key={index}>{warning}</li>)}</ul> : null}
            </section>
          )}
        </div>

        {/* Right: Form */}
        <div className="w-full lg:w-[460px]">
          <div className="bg-card rounded-3xl p-6 md:p-8 border border-border shadow-lg shadow-black/5 sticky top-28 space-y-6">
            <h2 className="text-xl font-bold">Plot Details</h2>

            <form onSubmit={handleSubmit} className="space-y-6">

              {/* Dimensions — fully flexible */}
              <div>
                <label className="text-sm font-semibold text-foreground block mb-2">Plot Dimensions (feet) — any size</label>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs text-muted-foreground">Width</label>
                    <input
                      type="number" min="5" max="9999" step="0.5" required
                      value={width}
                      onChange={(e) => setWidth(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl bg-background border-2 border-border focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition-all font-mono text-lg"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs text-muted-foreground">Length</label>
                    <input
                      type="number" min="5" max="9999" step="0.5" required
                      value={length}
                      onChange={(e) => setLength(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl bg-background border-2 border-border focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition-all font-mono text-lg"
                    />
                  </div>
                </div>
                {file && !scanning && (scanError || !plotScan || plotScan.dimensionConfidence !== "high" || !plotScan.estimatedWidth || !plotScan.estimatedLength) && (
                  <p className="mt-2 text-xs text-amber-800">
                    The image scan did not verify the plot dimensions. Check the width and length below against your survey before generating a design.
                  </p>
                )}
                <p className="text-xs text-muted-foreground mt-1.5 text-right">
                  Area: <span className="font-mono font-bold text-primary">{(parseFloat(width)||0) * (parseFloat(length)||0)} sq ft</span>
                  {" "}({(((parseFloat(width)||0) * (parseFloat(length)||0)) * 0.0929).toFixed(0)} m²)
                </p>
              </div>

              {/* Jurisdiction hierarchy */}
              <div className="space-y-3 rounded-2xl border border-blue-100 bg-blue-50/50 p-4">
                <div>
                  <p className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-primary" /> Project & Approval Context
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                    This hierarchy helps ArchAI choose the right South Indian terms and the correct state/local approval path.
                  </p>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">Project name</label>
                  <input
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    placeholder="e.g. Our family home"
                    className="w-full px-3 py-2.5 rounded-xl bg-background border border-border focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none"
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-muted-foreground">Location / town / village</label>
                    <input
                      value={location}
                      onChange={(e) => setLocationName(e.target.value)}
                      placeholder="e.g. Mysuru"
                      className="w-full px-3 py-2.5 rounded-xl bg-background border border-border focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-muted-foreground">District</label>
                    <input
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      placeholder="e.g. Mysuru district"
                      className="w-full px-3 py-2.5 rounded-xl bg-background border border-border focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">Municipality / development authority</label>
                  <input
                    value={localAuthority}
                    onChange={(e) => setLocalAuthority(e.target.value)}
                    list="authority-hints"
                    placeholder="e.g. BBMP, Municipality, BDA, Grama Panchayat"
                    className="w-full px-3 py-2.5 rounded-xl bg-background border border-border focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none"
                  />
                  <datalist id="authority-hints">
                    {authorityHints.map((hint) => <option key={hint} value={hint} />)}
                  </datalist>
                  <p className="text-[10px] leading-relaxed text-muted-foreground">
                    Suggested for {INDIA_STATE_DATA.find(s => s.value === geoState)?.label ?? "your state"}: {authorityHints.slice(0, 3).join(" · ")}
                  </p>
                </div>
              </div>

              {/* Geographic Region */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-primary" /> Geographic Region
                  </label>
                  <button
                    type="button"
                    onClick={handleGeoDetect}
                    disabled={geoDetecting}
                    className="flex items-center gap-1.5 text-xs font-medium text-primary hover:text-primary/80 transition-colors disabled:opacity-50"
                  >
                    {geoDetecting ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Navigation className="w-3.5 h-3.5" />
                    )}
                    {geoDetected ? "GPS detected ✓" : "Auto-detect GPS"}
                  </button>
                </div>
                <div className="relative">
                  <select
                    value={geoState}
                    onChange={(e) => { setGeoState(e.target.value); setGeoDetected(false); }}
                    className="w-full px-4 py-3 rounded-xl bg-background border-2 border-border focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition-all appearance-none pr-10"
                  >
                    <optgroup label="North India">
                      {INDIA_STATE_DATA.filter(s => s.region === "North India").map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                    </optgroup>
                    <optgroup label="West India">
                      {INDIA_STATE_DATA.filter(s => s.region === "West India").map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                    </optgroup>
                    <optgroup label="South India">
                      {INDIA_STATE_DATA.filter(s => s.region === "South India").map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                    </optgroup>
                    <optgroup label="East India">
                      {INDIA_STATE_DATA.filter(s => s.region === "East India").map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                    </optgroup>
                    <optgroup label="Central India">
                      {INDIA_STATE_DATA.filter(s => s.region === "Central India").map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                    </optgroup>
                    <optgroup label="Northeast India">
                      {INDIA_STATE_DATA.filter(s => s.region === "Northeast India").map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                    </optgroup>
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                </div>
                <div className="flex gap-2 mt-1">
                  <span className="px-2.5 py-1 bg-blue-50 text-blue-700 border border-blue-100 rounded-full text-[11px] font-semibold">{selectedRegion}</span>
                  <span className="px-2.5 py-1 bg-amber-50 text-amber-700 border border-amber-100 rounded-full text-[11px] font-semibold">☀ {selectedClimate}</span>
                  {latitude && <span className="px-2.5 py-1 bg-green-50 text-green-700 border border-green-100 rounded-full text-[11px] font-semibold">📍 GPS</span>}
                </div>
              </div>

              {/* Soil Type */}
              <div className="space-y-2">
                <label className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                  <span className="text-base">🪨</span> Soil / Ground Type
                </label>
                <div className="relative">
                  <select
                    value={soilType}
                    onChange={(e) => setSoilType(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-background border-2 border-border focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition-all appearance-none pr-10"
                  >
                    {SOIL_TYPES.map(s => (
                      <option key={s.value} value={s.value}>{s.label}</option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                </div>

                {/* Soil info pill */}
                <div className={`flex items-start gap-2.5 p-3 rounded-xl border text-xs ${selectedSoil.value === "black_cotton" ? "bg-red-50 border-red-200 text-red-900" : "bg-gray-50 border-gray-200 text-gray-700"}`}>
                  <span className={`w-2.5 h-2.5 rounded-full shrink-0 mt-0.5 ${selectedSoil.color}`} />
                  <div>
                    <span className="font-semibold">{selectedSoil.label}</span>
                    {" — "}{selectedSoil.sub}
                    {selectedSoil.value === "black_cotton" && (
                      <span className="flex items-center gap-1 mt-1 font-bold text-red-700">
                        <TriangleAlert className="w-3 h-3" /> Requires specialist foundation design
                      </span>
                    )}
                  </div>
                </div>
                <p className="text-[11px] text-muted-foreground flex items-center gap-1">
                  <Info className="w-3 h-3" /> Don't know? Ask a local civil engineer or check your municipal soil map.
                </p>
              </div>

              {/* Architectural Style */}
              <div className="space-y-2">
                <label className="text-sm font-semibold text-foreground">Architectural Style</label>
                <div className="relative">
                  <select
                    value={style}
                    onChange={(e) => setStyle(e.target.value as PlotUploadInputPlotStyle)}
                    className="w-full px-4 py-3 rounded-xl bg-background border-2 border-border focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition-all appearance-none pr-10"
                  >
                    <optgroup label="Modern Styles">
                      <option value="modern">Modern Villa (Standard)</option>
                      <option value="modern_minimalist">Modern Minimalist — 1 &amp; 2 Story</option>
                    </optgroup>
                    <optgroup label="Traditional North Indian">
                      <option value="traditional_indian">Traditional Indian (Vastu)</option>
                      <option value="traditional_haveli">Traditional Haveli — Courtyard Style</option>
                      <option value="rajasthani_haveli">Rajasthani Haveli (Chowk / Jharokha)</option>
                      <option value="marathi_wada">Marathi Wada (Joint Family / Angan)</option>
                    </optgroup>
                    <optgroup label="East Indian Styles">
                      <option value="bengali_traditional">Bengali Dalan Bari (Thakur Ghor / Uthon)</option>
                    </optgroup>
                    <optgroup label="West Indian Styles">
                      <option value="goan_colonial">Goan Colonial (Balcao / Portuguese)</option>
                    </optgroup>
                    <optgroup label="South Indian Styles">
                      <option value="kerala_traditional">Kerala Traditional / Nalukettu</option>
                      <option value="tamil_traditional">Tamil Traditional</option>
                      <option value="chettinad_mansion">Chettinad</option>
                      <option value="south_indian_courtyard">South Indian Courtyard</option>
                      <option value="karnataka_traditional">Karnataka Traditional</option>
                      <option value="andhra_telangana_traditional">Andhra / Telangana Traditional</option>
                      <option value="contemporary_south_indian">Contemporary South Indian</option>
                      {style === "south_dravidian" && <option value="south_dravidian">South Dravidian (legacy project)</option>}
                    </optgroup>
                    <optgroup label="Urban &amp; Luxury">
                      <option value="compact_urban">Urban Compact</option>
                      <option value="luxury_villa">Heritage Luxury Villa (Colonial)</option>
                    </optgroup>
                    <optgroup label="Hill &amp; North East India">
                      <option value="himachali_wood">Himachali Kath-Kuni (Mountain Wood)</option>
                      <option value="northeast_tribal">North East Tribal (Assam / Meghalaya / Sikkim)</option>
                    </optgroup>
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                </div>
              </div>

              {/* Processing Tier */}
              <div className="space-y-3">
                <label className="text-sm font-semibold text-foreground flex justify-between">
                  <span>Processing Tier</span>
                  <a href="/#pricing" className="text-primary hover:underline font-normal">Compare</a>
                </label>
                <div className="space-y-2">
                  {[
                    { id: "free",    label: "Starter", price: "Free",  desc: "Basic floor plan + watermark" },
                    { id: "basic",   label: "Basic",   price: "₹999",  desc: "Wiring, plumbing & cost estimate" },
                    { id: "premium", label: "Premium", price: "₹2499", desc: "Full 3D + vendors + CAD export" },
                  ].map((t) => (
                    <label
                      key={t.id}
                      onClick={() => setTier(t.id as PlotUploadInputTier)}
                      className={`flex items-center justify-between p-4 rounded-xl border-2 cursor-pointer transition-all select-none ${tier === t.id ? "border-primary bg-primary/5 shadow-sm shadow-primary/10" : "border-border hover:border-primary/40 hover:bg-primary/5"}`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${tier === t.id ? "border-primary bg-primary" : "border-muted-foreground"}`}>
                          {tier === t.id && <div className="w-2 h-2 bg-white rounded-full" />}
                        </div>
                        <div>
                          <span className="font-semibold text-foreground">{t.label}</span>
                          <p className="text-xs text-muted-foreground">{t.desc}</p>
                        </div>
                      </div>
                      <span className={`font-bold text-sm ${tier === t.id ? "text-primary" : "text-muted-foreground"}`}>{t.price}</span>
                    </label>
                  ))}
                </div>
              </div>

              {uploadMutation.isError && (
                <div className="p-4 bg-destructive/10 text-destructive rounded-xl text-sm flex gap-2">
                  <AlertCircle className="w-5 h-5 shrink-0" />
                  <span>Failed to upload and process plot. Please try again.</span>
                </div>
              )}

              {!file && (
                <p className="text-xs text-center text-muted-foreground -mt-2">
                  No image? That's fine — we'll generate based on your settings.
                </p>
              )}

              <motion.button
                type="submit"
                disabled={uploadMutation.isPending}
                animate={!uploadMutation.isPending ? {
                  boxShadow: ["0 0 0px 0px rgba(99,102,241,0.4)", "0 0 20px 6px rgba(99,102,241,0.5)", "0 0 0px 0px rgba(99,102,241,0.4)"]
                } : {}}
                transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                className="w-full py-4 rounded-xl font-bold text-white transition-all duration-300 flex items-center justify-center gap-2 bg-gradient-to-r from-primary to-accent hover:-translate-y-0.5 active:translate-y-0 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {uploadMutation.isPending ? (
                  <><Loader2 className="w-5 h-5 animate-spin" /> Generating AI Design...</>
                ) : (
                  <><SparklesIcon className="w-4 h-4" /> Generate AI Design</>
                )}
              </motion.button>

            </form>
          </div>
        </div>

      </main>
    </div>
  );
}

function SparklesIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
      <path d="M5 3v4" /><path d="M19 17v4" /><path d="M3 5h4" /><path d="M17 19h4" />
    </svg>
  );
}
