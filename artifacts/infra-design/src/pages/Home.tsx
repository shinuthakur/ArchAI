import { useState } from "react";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { BrainCircuit, CheckCircle2, Cuboid, Droplets, Zap, ArrowRight, ChevronRight, Star, SlidersHorizontal } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";

const FEATURES = [
  {
    icon: Cuboid,
    title: "AI Floor Plans",
    shortDesc: "Smart spatial layouts for your exact plot",
    desc: "Our AI analyzes your plot dimensions and generates multiple optimized floor plan layouts based on modern architectural principles, vastu compliance, and local building codes. Compare configurations instantly.",
    color: "text-blue-500",
    bg: "bg-blue-500/10",
    borderActive: "border-blue-500/40",
    demo: {
      image: `${import.meta.env.BASE_URL}images/floorplan-demo.png`,
      caption: "AI-generated floor plan with room labeling and smart space utilization"
    }
  },
  {
    icon: Zap,
    title: "Smart Wiring",
    shortDesc: "Automated electrical paths & circuit planning",
    desc: "Get complete electrical wiring recommendations including circuit breaker placement, power point distribution, safety zones, and load calculations. All paths are optimized for minimum wire length while meeting IS code standards.",
    color: "text-amber-500",
    bg: "bg-amber-500/10",
    borderActive: "border-amber-500/40",
    demo: {
      image: `${import.meta.env.BASE_URL}images/demo-wiring.png`,
      caption: "Interactive 3D electrical wiring visualization with circuit paths and power distribution points"
    }
  },
  {
    icon: Droplets,
    title: "Plumbing Routes",
    shortDesc: "Efficient water & drainage pipeline design",
    desc: "Comprehensive plumbing routes connecting all wet areas — kitchen, bathrooms, and utilities — with proper gradient for drainage, rainwater harvesting points, and borewell connections visualized in your 3D model.",
    color: "text-cyan-500",
    bg: "bg-cyan-500/10",
    borderActive: "border-cyan-500/40",
    demo: {
      image: `${import.meta.env.BASE_URL}images/demo-plumbing.png`,
      caption: "Interactive 3D plumbing system visualization showing water supply and drainage routes"
    }
  },
];

type DesignCategory = "All" | "Compact" | "Modern" | "Traditional" | "Luxury";

const DESIGNS: { title: string; subtitle: string; image: string; tags: string[]; rating: string; category: DesignCategory; style: string }[] = [
  {
    title: "Modern Family Villa",
    subtitle: "2-storey contemporary design",
    image: `${import.meta.env.BASE_URL}images/house-modern-30x50.jpg`,
    tags: ["30×50 ft", "3 BHK", "2 Floors"],
    rating: "4.9",
    category: "Modern",
    style: "modern_minimalist",
  },
  {
    title: "Open-Plan 3BHK",
    subtitle: "Isometric floor plan view",
    image: `${import.meta.env.BASE_URL}images/floorplan-3br-isometric.jpg`,
    tags: ["1000 sq ft", "3 BHK", "Modern"],
    rating: "4.8",
    category: "Modern",
    style: "modern",
  },
  {
    title: "Vastu Triple-Storey",
    subtitle: "3-floor Vastu-compliant home",
    image: `${import.meta.env.BASE_URL}images/house-vastu-35x45.jpg`,
    tags: ["35×45 ft", "4 BHK", "Vastu"],
    rating: "4.9",
    category: "Traditional",
    style: "traditional_indian",
  },
  {
    title: "Heritage Luxury Villa",
    subtitle: "Colonial palatial architecture",
    image: `${import.meta.env.BASE_URL}images/house-luxury-villa.jpg`,
    tags: ["60×80 ft", "5+ BHK", "Grand"],
    rating: "5.0",
    category: "Luxury",
    style: "traditional_haveli",
  },
  {
    title: "Compact Urban Home",
    subtitle: "2-storey small-plot design",
    image: `${import.meta.env.BASE_URL}images/house-compact-urban.jpg`,
    tags: ["20×30 ft", "2 BHK", "1–2 Floors"],
    rating: "4.7",
    category: "Compact",
    style: "compact_urban",
  },
];

const CATEGORIES: DesignCategory[] = ["All", "Compact", "Modern", "Traditional", "Luxury"];

export default function Home() {
  const [activeFeature, setActiveFeature] = useState(0);
  const [activeCategory, setActiveCategory] = useState<DesignCategory>("All");

  return (
    <div className="min-h-screen bg-background flex flex-col relative overflow-hidden">
      <Navbar />

      {/* Hero Background */}
      <div className="absolute inset-0 z-0 pointer-events-none opacity-40">
        <img
          src={`${import.meta.env.BASE_URL}images/hero-bg.png`}
          alt=""
          className="w-full h-full object-cover object-top mix-blend-multiply"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-background/80 to-background" />
      </div>

      <main className="flex-1 relative z-10 pt-32 pb-24">
        {/* Hero Section */}
        <section className="px-6 max-w-7xl mx-auto flex flex-col items-center text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary font-medium text-sm mb-8"
          >
            <SparklesIcon className="w-4 h-4" />
            <span>Next-Gen Infrastructure Planning</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-5xl md:text-7xl font-bold tracking-tight max-w-4xl text-foreground"
          >
            Design Your Dream Home with{" "}
            <span className="text-gradient">Architectural Intelligence</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="mt-8 text-lg md:text-xl text-muted-foreground max-w-2xl"
          >
            Upload your plot image and let AI generate optimized 3D floor plans, smart electrical wiring paths, and efficient plumbing routes in seconds.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="mt-12 flex flex-col sm:flex-row gap-4"
          >
            <Link
              href="/upload"
              className="group px-8 py-4 rounded-xl font-bold text-white bg-gradient-to-r from-primary to-primary/80 shadow-xl shadow-primary/30 hover:shadow-2xl hover:shadow-primary/40 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-300 flex items-center justify-center gap-2"
            >
              Start Free Design{" "}
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Link>
            <a
              href="#pricing"
              className="px-8 py-4 rounded-xl font-bold text-foreground bg-white border border-border shadow-sm hover:shadow-md hover:border-primary/50 transition-all duration-300 flex items-center justify-center"
            >
              View Pricing
            </a>
          </motion.div>
        </section>

        {/* Interactive Features Section */}
        <section className="px-6 py-24 max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold">Everything AI plans for you</h2>
            <p className="mt-4 text-muted-foreground">Click any feature to see how it works</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
            {/* Feature Tabs */}
            <div className="space-y-4">
              {FEATURES.map((feat, i) => (
                <motion.button
                  key={i}
                  onClick={() => setActiveFeature(i)}
                  whileTap={{ scale: 0.98 }}
                  className={`w-full text-left p-6 rounded-2xl border-2 transition-all duration-300 group ${
                    activeFeature === i
                      ? `bg-card shadow-lg ${feat.borderActive}`
                      : "border-border/50 bg-card/50 hover:bg-card hover:border-border"
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div className={`w-12 h-12 rounded-xl ${feat.bg} ${feat.color} flex items-center justify-center shrink-0 transition-transform duration-300 ${activeFeature === i ? 'scale-110' : 'group-hover:scale-105'}`}>
                      <feat.icon className="w-6 h-6" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <h3 className="text-lg font-bold">{feat.title}</h3>
                        <ChevronRight className={`w-5 h-5 text-muted-foreground transition-transform duration-300 ${activeFeature === i ? 'rotate-90 text-primary' : ''}`} />
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">{feat.shortDesc}</p>
                      <AnimatePresence>
                        {activeFeature === i && (
                          <motion.p
                            initial={{ opacity: 0, height: 0, marginTop: 0 }}
                            animate={{ opacity: 1, height: "auto", marginTop: 12 }}
                            exit={{ opacity: 0, height: 0, marginTop: 0 }}
                            transition={{ duration: 0.3 }}
                            className="text-sm text-muted-foreground leading-relaxed overflow-hidden"
                          >
                            {feat.desc}
                          </motion.p>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                  {activeFeature === i && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mt-4 ml-16"
                    >
                      <Link
                        href="/upload"
                        className={`inline-flex items-center gap-2 text-sm font-semibold ${feat.color} hover:gap-3 transition-all`}
                        onClick={(e) => e.stopPropagation()}
                      >
                        Try it now <ArrowRight className="w-4 h-4" />
                      </Link>
                    </motion.div>
                  )}
                </motion.button>
              ))}
            </div>

            {/* Feature Demo Preview */}
            <div className="sticky top-28">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeFeature}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -16 }}
                  transition={{ duration: 0.35 }}
                  className="bg-card border border-border rounded-3xl overflow-hidden shadow-xl"
                >
                  <div className="aspect-video relative bg-muted overflow-hidden">
                    {(() => {
                      const feat = FEATURES[activeFeature];
                      const FeatureIcon = feat.icon;
                      return (
                        <>
                          <img
                            src={feat.demo.image}
                            alt={feat.title}
                            className="w-full h-full object-cover"
                          />
                          <div className={`absolute inset-0 ${feat.bg} opacity-20`} />
                          <div className={`absolute top-4 left-4 flex items-center gap-2 ${feat.color} ${feat.bg} px-3 py-1.5 rounded-full backdrop-blur-md text-xs font-bold`}>
                            <FeatureIcon className="w-3.5 h-3.5" />
                            {feat.title}
                          </div>
                        </>
                      );
                    })()}
                  </div>
                  <div className="p-5">
                    <p className="text-sm text-muted-foreground">{FEATURES[activeFeature].demo.caption}</p>
                    <Link
                      href="/upload"
                      className="mt-4 w-full py-3 rounded-xl font-semibold text-white bg-gradient-to-r from-primary to-accent flex items-center justify-center gap-2 hover:-translate-y-0.5 transition-all shadow-lg shadow-primary/20"
                    >
                      Generate My Design <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </section>

        {/* Indian Designs Gallery */}
        <section className="px-6 py-16 max-w-7xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-3xl md:text-4xl font-bold">Inspired by Indian Architecture</h2>
            <p className="mt-4 text-muted-foreground max-w-xl mx-auto">
              From compact urban homes to grand luxury villas — browse real-world Indian architectural styles and generate yours in seconds.
            </p>
          </div>

          {/* Category Filter */}
          <div className="flex items-center justify-center gap-2 mb-10 flex-wrap">
            <SlidersHorizontal className="w-4 h-4 text-muted-foreground mr-1" />
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-4 py-2 rounded-full text-sm font-semibold transition-all duration-200 ${
                  activeCategory === cat
                    ? "bg-primary text-white shadow-md shadow-primary/30"
                    : "bg-card border border-border text-muted-foreground hover:border-primary/50 hover:text-foreground"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <AnimatePresence mode="popLayout">
              {DESIGNS.filter(d => activeCategory === "All" || d.category === activeCategory).map((design, i) => (
                <motion.div
                  key={design.title}
                  layout
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.35, delay: i * 0.08 }}
                  className="group relative bg-card rounded-3xl overflow-hidden border border-border shadow-md hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
                >
                  <div className="aspect-[4/3] relative overflow-hidden">
                    <img
                      src={design.image}
                      alt={design.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                    {/* Category badge */}
                    <div className="absolute top-3 left-3">
                      <span className="text-xs font-bold text-white bg-primary/80 backdrop-blur-sm px-2.5 py-1 rounded-full">
                        {design.category}
                      </span>
                    </div>
                    <div className="absolute bottom-3 left-3 flex gap-1.5 flex-wrap">
                      {design.tags.map((tag, j) => (
                        <span key={j} className="text-xs text-white bg-white/20 backdrop-blur-sm px-2 py-1 rounded-full font-medium border border-white/10">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="p-5">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-bold text-foreground">{design.title}</h3>
                        <p className="text-sm text-muted-foreground mt-0.5">{design.subtitle}</p>
                      </div>
                      <div className="flex items-center gap-1 text-amber-500 text-sm font-semibold shrink-0 ml-2">
                        <Star className="w-4 h-4 fill-amber-500" />
                        {design.rating}
                      </div>
                    </div>
                    <Link
                      href="/upload"
                      className="mt-4 w-full py-2.5 rounded-xl text-sm font-semibold text-primary border-2 border-primary/30 hover:bg-primary hover:text-white hover:border-primary flex items-center justify-center gap-1.5 transition-all duration-200"
                    >
                      Design This Style <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </section>

        {/* Pricing Section */}
        <section id="pricing" className="px-6 py-24 bg-foreground rounded-[3rem] mx-4 max-w-7xl lg:mx-auto text-white relative overflow-hidden">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-primary/20 blur-[120px] rounded-full pointer-events-none" />

          <div className="text-center mb-16 relative z-10">
            <h2 className="text-3xl md:text-5xl font-bold">Simple, transparent pricing</h2>
            <p className="mt-4 text-white/60">Choose the plan that fits your project scope.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative z-10">
            {/* Free Tier */}
            <div className="bg-white/5 border border-white/10 rounded-3xl p-8 backdrop-blur-md flex flex-col hover:border-white/20 transition-colors">
              <h3 className="text-xl font-semibold text-white/80">Starter</h3>
              <div className="mt-4 mb-8">
                <span className="text-5xl font-bold">Free</span>
              </div>
              <ul className="space-y-4 mb-8 flex-1">
                {[
                  "Basic 2D/3D floor plan",
                  "1 design template",
                  "Watermarked export",
                  "Community support",
                ].map((item, i) => (
                  <li key={i} className="flex items-start gap-3 text-white/70">
                    <CheckCircle2 className="w-5 h-5 text-white/40 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <Link
                href="/upload"
                className="w-full py-3 rounded-xl font-medium text-center bg-white/10 hover:bg-white/20 transition-colors block"
              >
                Start Free
              </Link>
            </div>

            {/* Basic Tier */}
            <div className="bg-gradient-to-b from-primary/20 to-primary/5 border border-primary/40 rounded-3xl p-8 backdrop-blur-md relative transform md:-translate-y-4 flex flex-col shadow-2xl shadow-primary/20">
              <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-primary text-white text-xs font-bold px-4 py-1.5 rounded-full uppercase tracking-wider">
                Most Popular
              </div>
              <h3 className="text-xl font-semibold text-white">Basic</h3>
              <div className="mt-4 mb-8 flex items-baseline gap-2">
                <span className="text-5xl font-bold">₹999</span>
                <span className="text-white/60">/project</span>
              </div>
              <ul className="space-y-4 mb-8 flex-1">
                {[
                  "Multiple design variations",
                  "Smart wiring overlay",
                  "Plumbing route planning",
                  "Rough cost estimation (₹)",
                  "No watermark — HD export",
                ].map((item, i) => (
                  <li key={i} className="flex items-start gap-3 text-white">
                    <CheckCircle2 className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <Link
                href="/upload"
                className="w-full py-3.5 rounded-xl font-bold text-center bg-primary hover:bg-primary/90 text-white shadow-lg transition-all active:scale-95 block"
              >
                Get Basic Plan
              </Link>
            </div>

            {/* Premium Tier */}
            <div className="bg-white/5 border border-white/10 rounded-3xl p-8 backdrop-blur-md flex flex-col hover:border-white/20 transition-colors">
              <h3 className="text-xl font-semibold text-white/80">Premium</h3>
              <div className="mt-4 mb-8 flex items-baseline gap-2">
                <span className="text-5xl font-bold">₹2499</span>
                <span className="text-white/60">/project</span>
              </div>
              <ul className="space-y-4 mb-8 flex-1">
                {[
                  "Advanced 3D walkthroughs",
                  "Pipeline & structural analysis",
                  "Material + cost breakdown",
                  "Nearby vendor suggestions",
                  "CAD format export",
                  "Priority architect support",
                ].map((item, i) => (
                  <li key={i} className="flex items-start gap-3 text-white/80">
                    <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <Link
                href="/upload"
                className="w-full py-3 rounded-xl font-medium text-center bg-white/10 hover:bg-white/20 transition-colors block"
              >
                Get Premium Plan
              </Link>
            </div>
          </div>
        </section>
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
