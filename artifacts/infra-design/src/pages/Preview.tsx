import { useState, Suspense } from "react";
import { useParams, Link } from "wouter";
import { Canvas } from "@react-three/fiber";
import { Download, Share2, Layers, Home, Zap, Droplets, ArrowLeft, Lock, FileText, IndianRupee, Info, Loader2 } from "lucide-react";
import { useDesignDetails } from "@/hooks/use-infra-api";
import { ThreeScene } from "@/components/viewer/ThreeScene";
import { formatCurrency } from "@/lib/utils";

export default function Preview() {
  const params = useParams();
  const uploadId = params.uploadId as string;
  const { data, isLoading, isError } = useDesignDetails(uploadId);
  
  const STYLE_IMAGES: Record<string, string> = {
    modern: "/images/home-modern.png",
    modern_minimalist: "/images/house-modern-30x50.jpg",
    traditional_indian: "/images/home-traditional.png",
    traditional_haveli: "/images/home-traditional.png",
    compact_urban: "/images/home-urban.png",
    luxury_villa: "/images/house-luxury-villa.jpg",
  };

  const [viewMode, setViewMode] = useState<'render' | '3d' | '2d'>('render');
  const [activeTab, setActiveTab] = useState<'rooms' | 'infra' | 'cost'>('rooms');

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
  const isFree = tier === 'free';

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
            <p className="text-xs text-muted-foreground capitalize">{template.style.replace('_', ' ')} • {template.plotWidth}x{template.plotLength} ft</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="bg-gray-100 p-1 rounded-lg flex items-center text-sm font-medium mr-2">
            <button 
              onClick={() => setViewMode('render')}
              className={`px-3 py-1.5 rounded-md transition-all ${viewMode === 'render' ? 'bg-white shadow-sm text-primary' : 'text-muted-foreground hover:text-foreground'}`}
            >
              AI Render
            </button>
            <button 
              onClick={() => setViewMode('3d')}
              className={`px-3 py-1.5 rounded-md transition-all ${viewMode === '3d' ? 'bg-white shadow-sm text-primary' : 'text-muted-foreground hover:text-foreground'}`}
            >
              3D Blueprint
            </button>
            <button 
              onClick={() => setViewMode('2d')}
              className={`px-3 py-1.5 rounded-md transition-all ${viewMode === '2d' ? 'bg-white shadow-sm text-primary' : 'text-muted-foreground hover:text-foreground'}`}
            >
              2D Plan
            </button>
          </div>

          <button className="hidden sm:flex items-center gap-2 px-4 py-2 bg-secondary text-secondary-foreground rounded-lg font-medium hover:bg-secondary/80 transition-colors">
            <Share2 className="w-4 h-4" /> Share
          </button>
          
          <button 
            disabled={isFree}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all ${isFree ? 'bg-gray-200 text-gray-400 cursor-not-allowed' : 'bg-primary text-white hover:bg-primary/90 shadow-md shadow-primary/20'}`}
          >
            {isFree ? <Lock className="w-4 h-4" /> : <Download className="w-4 h-4" />}
            Export CAD
          </button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden relative">
        
        {/* Left Sidebar */}
        <aside className="w-80 bg-card border-r border-border shrink-0 flex flex-col z-10 h-full overflow-hidden">
          
          {/* Tabs */}
          <div className="flex border-b border-border">
            <button 
              onClick={() => setActiveTab('rooms')}
              className={`flex-1 py-4 text-sm font-medium border-b-2 transition-colors ${activeTab === 'rooms' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
            >
              Floor Plan
            </button>
            <button 
              onClick={() => setActiveTab('infra')}
              className={`flex-1 py-4 text-sm font-medium border-b-2 transition-colors ${activeTab === 'infra' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
            >
              Infrastructure
            </button>
            <button 
              onClick={() => setActiveTab('cost')}
              className={`flex-1 py-4 text-sm font-medium border-b-2 transition-colors ${activeTab === 'cost' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
            >
              Estimation
            </button>
          </div>

          {/* Tab Content */}
          <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
            
            {activeTab === 'rooms' && (
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground mb-4">{template.description}</p>
                <h3 className="font-semibold flex items-center gap-2 text-foreground"><Home className="w-4 h-4 text-primary" /> Rooms Directory</h3>
                <div className="space-y-2 mt-2">
                  {template.rooms.map((r, i) => (
                    <div key={i} className="flex justify-between items-center p-3 bg-gray-50 rounded-xl border border-gray-100 hover:border-gray-200 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: r.color || '#ccc' }}></div>
                        <span className="font-medium text-sm text-foreground">{r.name}</span>
                      </div>
                      <span className="text-xs font-mono text-muted-foreground bg-white px-2 py-1 rounded-md border border-gray-100">
                        {r.width}x{r.length} ft
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'infra' && (
              <div className="space-y-6">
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
                    {recommendations.structural.map((st, i) => (
                      <li key={i}>{st}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {activeTab === 'cost' && (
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
          
          {/* Watermark for free tier */}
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

          {/* AI Render View */}
          {viewMode === 'render' && (
            <div className="absolute inset-0 z-10 flex flex-col bg-gray-900">
              <div className="flex-1 relative overflow-hidden">
                <img
                  src={STYLE_IMAGES[template.style] ?? STYLE_IMAGES['modern']}
                  alt={`${template.name} AI render`}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-8">
                  <div className="max-w-2xl">
                    <p className="text-xs font-bold text-white/50 uppercase tracking-widest mb-2">AI Generated Design</p>
                    <h2 className="text-3xl font-bold text-white mb-2">{template.name}</h2>
                    <p className="text-white/70 text-sm leading-relaxed">{template.description}</p>
                    <div className="flex gap-3 mt-5 flex-wrap">
                      <span className="px-3 py-1.5 bg-white/10 backdrop-blur-sm text-white text-xs font-semibold rounded-full border border-white/20">
                        {template.plotWidth} × {template.plotLength} ft
                      </span>
                      <span className="px-3 py-1.5 bg-white/10 backdrop-blur-sm text-white text-xs font-semibold rounded-full border border-white/20 capitalize">
                        {template.style.replace(/_/g, ' ')}
                      </span>
                      <span className="px-3 py-1.5 bg-white/10 backdrop-blur-sm text-white text-xs font-semibold rounded-full border border-white/20">
                        {template.rooms.length} Rooms
                      </span>
                      {!isFree && costEstimate && (
                        <span className="px-3 py-1.5 bg-primary/80 backdrop-blur-sm text-white text-xs font-semibold rounded-full border border-primary/40">
                          Est. ₹{(costEstimate.total / 100000).toFixed(1)}L
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="absolute top-6 right-6 bg-black/40 backdrop-blur-md text-white text-xs px-4 py-2 rounded-full flex items-center gap-2 border border-white/10">
                  <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                  AI Render Complete
                </div>
              </div>
              <div className="bg-gray-900 px-6 py-3 flex items-center justify-between border-t border-white/10">
                <p className="text-white/40 text-xs">Switch to 3D Blueprint to explore the floor plan interactively</p>
                <button
                  onClick={() => setViewMode('3d')}
                  className="text-xs text-primary font-semibold hover:text-primary/80 transition-colors flex items-center gap-1.5"
                >
                  View 3D Blueprint →
                </button>
              </div>
            </div>
          )}

          {/* Instructions Overlay for 3D/2D modes */}
          {viewMode !== 'render' && (
            <div className="absolute bottom-6 right-6 z-20 bg-black/60 backdrop-blur-md text-white text-xs px-4 py-2 rounded-full flex items-center gap-3">
              <Info className="w-4 h-4 text-white/70" />
              <span>{viewMode === '3d' ? 'Left click to rotate • Scroll to zoom • Right click to pan' : 'Scroll to zoom • Right click to pan'}</span>
            </div>
          )}

          {viewMode !== 'render' && (
            <Suspense fallback={
              <div className="absolute inset-0 flex items-center justify-center z-30 bg-background/50 backdrop-blur-sm">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            }>
              <Canvas shadows camera={{ position: [0, 60, 60], fov: 45 }}>
                <ThreeScene template={template} recommendations={recommendations} viewMode={viewMode as '3d' | '2d'} />
              </Canvas>
            </Suspense>
          )}

        </main>
      </div>
    </div>
  );
}
