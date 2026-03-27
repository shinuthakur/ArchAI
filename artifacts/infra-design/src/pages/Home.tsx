import { Link } from "wouter";
import { motion } from "framer-motion";
import { BrainCircuit, CheckCircle2, Cuboid, Droplets, Zap, ArrowRight, ShieldCheck } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";

export default function Home() {
  return (
    <div className="min-h-screen bg-background flex flex-col relative overflow-hidden">
      <Navbar />

      {/* Hero Background Pattern */}
      <div className="absolute inset-0 z-0 pointer-events-none opacity-40">
        <img 
          src={`${import.meta.env.BASE_URL}images/hero-bg.png`}
          alt=""
          className="w-full h-full object-cover object-top mix-blend-multiply"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-background/80 to-background"></div>
      </div>

      <main className="flex-1 relative z-10 pt-32 pb-24">
        {/* Hero Section */}
        <section className="px-6 max-w-7xl mx-auto flex flex-col items-center text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary font-medium text-sm mb-8"
          >
            <SparklesIcon className="w-4 h-4" />
            <span>Next-Gen Infrastructure Planning</span>
          </motion.div>

          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1, ease: "easeOut" }}
            className="text-5xl md:text-7xl font-bold tracking-tight max-w-4xl text-foreground"
          >
            Design Your Dream Home with <span className="text-gradient">Architectural Intelligence</span>
          </motion.h1>

          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2, ease: "easeOut" }}
            className="mt-8 text-lg md:text-xl text-muted-foreground max-w-2xl"
          >
            Upload your plot dimensions and let our AI generate optimized 3D floor plans, smart electrical wiring paths, and efficient plumbing routes in seconds.
          </motion.p>

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3, ease: "easeOut" }}
            className="mt-12 flex flex-col sm:flex-row gap-4"
          >
            <Link 
              href="/upload"
              className="group px-8 py-4 rounded-xl font-bold text-white bg-gradient-to-r from-primary to-primary/80 shadow-xl shadow-primary/30 hover:shadow-2xl hover:shadow-primary/40 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-300 flex items-center justify-center gap-2"
            >
              Start Free Design <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Link>
            <a 
              href="#pricing"
              className="px-8 py-4 rounded-xl font-bold text-foreground bg-white border border-border shadow-sm hover:shadow-md hover:border-primary/50 transition-all duration-300 flex items-center justify-center"
            >
              View Pricing
            </a>
          </motion.div>
        </section>

        {/* Features Section */}
        <section className="px-6 py-32 max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold">Intelligent infrastructure in seconds</h2>
            <p className="mt-4 text-muted-foreground">Everything you need to plan a perfect build before breaking ground.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { icon: Cuboid, title: "AI Floor Plans", desc: "Optimized spatial layouts based on modern architectural principles and your specific plot size.", color: "text-blue-500", bg: "bg-blue-500/10" },
              { icon: Zap, title: "Smart Wiring", desc: "Automated electrical pathing to minimize wire length while ensuring safety and code compliance.", color: "text-amber-500", bg: "bg-amber-500/10" },
              { icon: Droplets, title: "Plumbing Routes", desc: "Efficient water pipeline distribution connecting wet areas cleanly without structural conflicts.", color: "text-cyan-500", bg: "bg-cyan-500/10" },
            ].map((feat, i) => (
              <motion.div 
                key={i}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-100px" }}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                className="bg-card p-8 rounded-3xl border border-border/50 shadow-lg shadow-black/5 hover:shadow-xl hover:border-primary/20 transition-all duration-300 group"
              >
                <div className={`w-14 h-14 rounded-2xl ${feat.bg} ${feat.color} flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300`}>
                  <feat.icon className="w-7 h-7" />
                </div>
                <h3 className="text-xl font-bold mb-3">{feat.title}</h3>
                <p className="text-muted-foreground leading-relaxed">{feat.desc}</p>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Pricing Section */}
        <section id="pricing" className="px-6 py-24 bg-foreground rounded-[3rem] mx-4 max-w-7xl lg:mx-auto text-white relative overflow-hidden">
          {/* Decorative blur */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-primary/20 blur-[120px] rounded-full pointer-events-none"></div>
          
          <div className="text-center mb-16 relative z-10">
            <h2 className="text-3xl md:text-5xl font-bold">Simple, transparent pricing</h2>
            <p className="mt-4 text-white/60">Choose the plan that fits your project scope.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative z-10">
            {/* Free Tier */}
            <div className="bg-white/5 border border-white/10 rounded-3xl p-8 backdrop-blur-md flex flex-col">
              <h3 className="text-xl font-semibold text-white/80">Starter</h3>
              <div className="mt-4 mb-8">
                <span className="text-5xl font-bold">Free</span>
              </div>
              <ul className="space-y-4 mb-8 flex-1">
                {['Basic 2D/3D floor plan', 'Limited style templates', 'Watermarked export'].map((item, i) => (
                  <li key={i} className="flex items-start gap-3 text-white/70">
                    <CheckCircle2 className="w-5 h-5 text-white/40 shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <Link href="/upload" className="w-full py-3 rounded-xl font-medium text-center bg-white/10 hover:bg-white/20 transition-colors">
                Start Free
              </Link>
            </div>

            {/* Basic Tier */}
            <div className="bg-gradient-to-b from-primary/20 to-primary/5 border border-primary/30 rounded-3xl p-8 backdrop-blur-md relative transform md:-translate-y-4 flex flex-col shadow-2xl shadow-primary/20">
              <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-primary text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                Most Popular
              </div>
              <h3 className="text-xl font-semibold text-primary-foreground">Basic</h3>
              <div className="mt-4 mb-8 flex items-baseline">
                <span className="text-5xl font-bold">₹999</span>
                <span className="text-white/60 ml-2">/project</span>
              </div>
              <ul className="space-y-4 mb-8 flex-1">
                {['Multiple design variations', 'Smart wiring & plumbing overlays', 'High-res exports (No watermark)', 'Basic cost estimation'].map((item, i) => (
                  <li key={i} className="flex items-start gap-3 text-white">
                    <CheckCircle2 className="w-5 h-5 text-primary shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <Link href="/upload" className="w-full py-3 rounded-xl font-bold text-center bg-primary hover:bg-primary/90 text-white shadow-lg transition-all active:scale-95">
                Select Basic
              </Link>
            </div>

            {/* Premium Tier */}
            <div className="bg-white/5 border border-white/10 rounded-3xl p-8 backdrop-blur-md flex flex-col">
              <h3 className="text-xl font-semibold text-white/80">Premium</h3>
              <div className="mt-4 mb-8 flex items-baseline">
                <span className="text-5xl font-bold">₹2499</span>
                <span className="text-white/60 ml-2">/project</span>
              </div>
              <ul className="space-y-4 mb-8 flex-1">
                {['Advanced 3D walkthroughs', 'Pipeline & structural optimization', 'Detailed material & vendor costs', 'Priority architect support', 'Export to CAD formats'].map((item, i) => (
                  <li key={i} className="flex items-start gap-3 text-white/70">
                    <CheckCircle2 className="w-5 h-5 text-accent shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <Link href="/upload" className="w-full py-3 rounded-xl font-medium text-center bg-white/10 hover:bg-white/20 transition-colors">
                Select Premium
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
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinelinejoin="round" {...props}>
      <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
      <path d="M5 3v4" />
      <path d="M19 17v4" />
      <path d="M3 5h4" />
      <path d="M17 19h4" />
    </svg>
  );
}
