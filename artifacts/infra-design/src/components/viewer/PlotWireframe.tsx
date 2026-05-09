import { useRef, useState, Suspense, Component, type ReactNode } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Line, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';

// ── Error boundary so WebGL failures fall back to 2D ─────────────────────────
class WebGLBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

// ── 2D SVG fallback (blueprint style) ────────────────────────────────────────
function Blueprint2D({ width, length }: { width: number; length: number }) {
  const aspect = Math.max(width, 10) / Math.max(length, 10);
  const svgW = 320;
  const svgH = Math.round(svgW / Math.max(aspect, 0.5));
  const pad = 28;
  const bw = svgW - pad * 2;
  const bh = svgH - pad * 2;

  const rooms = [
    { x: 0,    y: 0,    w: bw*0.55, h: bh*0.45, label: 'Living' },
    { x: bw*0.55, y: 0, w: bw*0.45, h: bh*0.45, label: 'Master' },
    { x: 0,    y: bh*0.45, w: bw*0.35, h: bh*0.55, label: 'Kitchen' },
    { x: bw*0.35, y: bh*0.45, w: bw*0.35, h: bh*0.55, label: 'Bedroom' },
    { x: bw*0.70, y: bh*0.45, w: bw*0.30, h: bh*0.55, label: 'Bath' },
  ];

  // Sewage pipe nodes along the bottom
  const sewage: [number,number][] = [
    [pad + bw*0.15, pad + bh + 6],
    [pad + bw*0.40, pad + bh + 6],
    [pad + bw*0.75, pad + bh + 6],
  ];
  // Electrical nodes along the top
  const electric: [number,number][] = [
    [pad + bw*0.25, pad - 6],
    [pad + bw*0.5,  pad - 6],
    [pad + bw*0.75, pad - 6],
  ];

  return (
    <div className="w-full h-full flex flex-col items-center justify-center p-4">
      <svg
        viewBox={`0 0 ${svgW} ${svgH + 20}`}
        className="w-full max-h-full"
        style={{ filter: 'drop-shadow(0 4px 24px rgba(99,102,241,0.13))' }}
      >
        <defs>
          <style>{`
            @keyframes dash { to { stroke-dashoffset: -20; } }
            @keyframes pulse-blue { 0%,100%{opacity:0.4} 50%{opacity:1} }
            @keyframes pulse-yellow { 0%,100%{opacity:0.3} 50%{opacity:1} }
            .pipe { animation: dash 1.2s linear infinite; }
            .elec { animation: dash 0.7s linear infinite; }
          `}</style>
        </defs>

        {/* Blueprint background */}
        <rect x="0" y="0" width={svgW} height={svgH+20} rx="16" fill="#f0f4ff" />

        {/* Grid lines */}
        {Array.from({ length: 8 }).map((_, i) => (
          <line key={`gx-${i}`} x1={i*(svgW/8)} y1="0" x2={i*(svgW/8)} y2={svgH+20} stroke="#c7d2fe" strokeWidth="0.5" />
        ))}
        {Array.from({ length: 6 }).map((_, i) => (
          <line key={`gy-${i}`} x1="0" y1={i*((svgH+20)/6)} x2={svgW} y2={i*((svgH+20)/6)} stroke="#c7d2fe" strokeWidth="0.5" />
        ))}

        {/* Rooms */}
        {rooms.map((r, i) => (
          <g key={i}>
            <rect
              x={pad + r.x} y={pad + r.y} width={r.w} height={r.h}
              fill="white" fillOpacity="0.6"
              stroke="#6366f1" strokeWidth="1.5" rx="2"
            />
            <text
              x={pad + r.x + r.w/2} y={pad + r.y + r.h/2}
              textAnchor="middle" dominantBaseline="middle"
              fontSize="9" fill="#4338ca" fontWeight="600"
            >{r.label}</text>
          </g>
        ))}

        {/* Outer boundary */}
        <rect x={pad} y={pad} width={bw} height={bh}
          fill="none" stroke="#4f46e5" strokeWidth="2.5" rx="2" />

        {/* Sewage pipes — blue dashed, underground */}
        <line
          x1={pad + bw*0.15} y1={pad + bh} x2={pad + bw*0.75} y2={pad + bh}
          stroke="#3b82f6" strokeWidth="3" strokeDasharray="6,4"
          className="pipe" opacity="0.85"
        />
        {sewage.map(([x,y], i) => (
          <g key={i}>
            <circle cx={x} cy={y} r="5" fill="#3b82f6" opacity="0.9">
              <animate attributeName="r" values="4;6;4" dur="1.8s" begin={`${i*0.6}s`} repeatCount="indefinite" />
              <animate attributeName="opacity" values="0.6;1;0.6" dur="1.8s" begin={`${i*0.6}s`} repeatCount="indefinite" />
            </circle>
            <text x={x} y={y+16} textAnchor="middle" fontSize="7" fill="#3b82f6">drain</text>
          </g>
        ))}
        {/* Vertical drops to drain */}
        {[bw*0.15, bw*0.40, bw*0.75].map((xFrac, i) => (
          <line key={i}
            x1={pad + xFrac} y1={pad + bh*0.5} x2={pad + xFrac} y2={pad + bh}
            stroke="#93c5fd" strokeWidth="2" strokeDasharray="4,3"
            className="pipe" opacity="0.7"
          />
        ))}

        {/* Electrical — yellow dashed, overhead */}
        <line
          x1={pad + bw*0.1} y1={pad + bh*0.1} x2={pad + bw*0.9} y2={pad + bh*0.1}
          stroke="#f59e0b" strokeWidth="2" strokeDasharray="5,3"
          className="elec" opacity="0.85"
        />
        <line
          x1={pad + bw*0.5} y1={pad + bh*0.1} x2={pad + bw*0.5} y2={pad + bh*0.85}
          stroke="#f59e0b" strokeWidth="2" strokeDasharray="5,3"
          className="elec" opacity="0.75"
        />
        {electric.map(([x,y], i) => (
          <circle key={i} cx={x} cy={y} r="4" fill="#fbbf24" opacity="0.9">
            <animate attributeName="opacity" values="0.4;1;0.4" dur="1.2s" begin={`${i*0.4}s`} repeatCount="indefinite" />
          </circle>
        ))}

        {/* Dimension labels */}
        <text x={pad + bw/2} y={svgH+14} textAnchor="middle" fontSize="10" fill="#6366f1" fontWeight="700">
          {width} × {length} ft
        </text>
      </svg>
    </div>
  );
}

// ── 3D scene (requires WebGL) ─────────────────────────────────────────────────
const SCALE = 0.11;

function GlowPipe({ start, end, color }: { start: [number,number,number]; end: [number,number,number]; color: string }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (ref.current) {
      const mat = ref.current.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = 0.6 + Math.sin(clock.elapsedTime * 2) * 0.4;
    }
  });
  const dir = new THREE.Vector3(end[0]-start[0], end[1]-start[1], end[2]-start[2]);
  const length = dir.length();
  const mid: [number,number,number] = [(start[0]+end[0])/2, (start[1]+end[1])/2, (start[2]+end[2])/2];
  const quaternion = new THREE.Quaternion();
  quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), dir.clone().normalize());
  return (
    <mesh ref={ref} position={mid} quaternion={quaternion}>
      <cylinderGeometry args={[0.018, 0.018, length, 8]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.6} transparent opacity={0.92} />
    </mesh>
  );
}

function WireframeBuilding({ width, length }: { width: number; length: number }) {
  const groupRef = useRef<THREE.Group>(null);

  const w = Math.max(width, 10) * SCALE;
  const l = Math.max(length, 10) * SCALE;
  const h = Math.min(w, l) * 1.4;
  const roofH = h + 0.4;

  useFrame(({ clock }) => {
    if (groupRef.current) {
      groupRef.current.rotation.y = clock.elapsedTime * 0.25;
    }
  });

  const wallMat = { color: '#a5b4fc', transparent: true, opacity: 0.13, side: THREE.DoubleSide };
  const cols: [number, number][] = [[0,0],[w,0],[0,l],[w,l]];

  const sewageLines: [number,number,number][][] = [
    [[w*0.25, -0.12, l*0.35], [w*0.25, -0.12, l*0.85]],
    [[w*0.65, -0.12, l*0.25], [w*0.65, -0.12, l*0.75]],
    [[w*0.25, -0.12, l*0.85], [w*0.65, -0.12, l*0.85]],
    [[w*0.25, -0.12, l*0.35], [w*0.65, -0.12, l*0.35]],
    [[w*0.45, -0.12, l*0.1],  [w*0.45, -0.12, l*0.35]],
    [[w*0.25, 0,     l*0.6],  [w*0.25, -0.12, l*0.6]],
    [[w*0.65, 0,     l*0.5],  [w*0.65, -0.12, l*0.5]],
  ];

  const electricLines: [number,number,number][][] = [
    [[w*0.1, h*0.92, l*0.1], [w*0.9, h*0.92, l*0.1]],
    [[w*0.9, h*0.92, l*0.1], [w*0.9, h*0.92, l*0.9]],
    [[w*0.5, h*0.92, l*0.1], [w*0.5, h*0.92, l*0.9]],
    [[w*0.1, h*0.92, l*0.5], [w*0.9, h*0.92, l*0.5]],
    [[w*0.3, h*0.92, l*0.3], [w*0.3, h, l*0.3]],
    [[w*0.7, h*0.92, l*0.7], [w*0.7, h, l*0.7]],
  ];

  const wallEdges: [number,number,number][][] = [
    [[0,0,0],[w,0,0]], [[w,0,0],[w,0,l]], [[w,0,l],[0,0,l]], [[0,0,l],[0,0,0]],
    [[0,h,0],[w,h,0]], [[w,h,0],[w,h,l]], [[w,h,l],[0,h,l]], [[0,h,l],[0,h,0]],
    [[0,0,0],[0,h,0]], [[w,0,0],[w,h,0]], [[w,0,l],[w,h,l]], [[0,0,l],[0,h,l]],
  ];

  const roofPeak: [number,number,number] = [w/2, roofH, l/2];
  const roofBase: [number,number,number][] = [[0,h,0],[w,h,0],[w,h,l],[0,h,l]];
  const roofEdges = roofBase.map(pt => [pt, roofPeak] as [number,number,number][]);

  return (
    <group ref={groupRef} position={[-w/2, 0, -l/2]}>
      <mesh position={[w/2, -0.15, l/2]}>
        <boxGeometry args={[w+0.3, 0.04, l+0.3]} />
        <meshStandardMaterial color="#d1fae5" transparent opacity={0.55} />
      </mesh>
      <mesh position={[w/2, h/2, 0]}>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial {...wallMat} />
      </mesh>
      <mesh position={[w/2, h/2, l]}>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial {...wallMat} />
      </mesh>
      <mesh position={[0, h/2, l/2]} rotation={[0, Math.PI/2, 0]}>
        <planeGeometry args={[l, h]} />
        <meshStandardMaterial {...wallMat} />
      </mesh>
      <mesh position={[w, h/2, l/2]} rotation={[0, Math.PI/2, 0]}>
        <planeGeometry args={[l, h]} />
        <meshStandardMaterial {...wallMat} />
      </mesh>
      {wallEdges.map((pts, i) => (
        <Line key={`we-${i}`} points={pts} color="#6366f1" lineWidth={1.2} transparent opacity={0.6} />
      ))}
      {roofEdges.map((pts, i) => (
        <Line key={`re-${i}`} points={pts} color="#8b5cf6" lineWidth={1.5} transparent opacity={0.7} />
      ))}
      <Line points={[...roofBase, roofBase[0]]} color="#8b5cf6" lineWidth={1.5} transparent opacity={0.7} />
      {cols.map(([cx, cz], i) => (
        <mesh key={`col-${i}`} position={[cx, h/2, cz]}>
          <cylinderGeometry args={[0.06, 0.07, h, 8]} />
          <meshStandardMaterial color="#94a3b8" transparent opacity={0.75} metalness={0.3} roughness={0.4} />
        </mesh>
      ))}
      {sewageLines.map((pts, i) => (
        <GlowPipe key={`sw-${i}`} start={pts[0] as [number,number,number]} end={pts[1] as [number,number,number]} color="#3b82f6" />
      ))}
      {electricLines.map((pts, i) => (
        <Line key={`el-${i}`} points={pts} color="#fbbf24" lineWidth={1.8} />
      ))}
      {[[w*0.25,-0.12,l*0.6],[w*0.65,-0.12,l*0.5],[w*0.45,-0.12,l*0.1]].map((pos, i) => (
        <mesh key={`dn-${i}`} position={pos as [number,number,number]}>
          <sphereGeometry args={[0.055, 8, 8]} />
          <meshStandardMaterial color="#60a5fa" emissive="#3b82f6" emissiveIntensity={0.8} />
        </mesh>
      ))}
      <mesh position={[w/2, 0, l/2]}>
        <boxGeometry args={[w, 0.04, l]} />
        <meshStandardMaterial color="#e0e7ff" transparent opacity={0.35} />
      </mesh>
    </group>
  );
}

// ── WebGL detection (run once before any render) ─────────────────────────────
function detectWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

// ── Public component ──────────────────────────────────────────────────────────
export function PlotWireframe({ width, length }: { width: number; length: number }) {
  const [webglOk] = useState(() => detectWebGL());

  if (!webglOk) {
    return <Blueprint2D width={width} length={length} />;
  }

  return (
    <WebGLBoundary fallback={<Blueprint2D width={width} length={length} />}>
      <Canvas
        camera={{ position: [4, 3.5, 5], fov: 42 }}
        style={{ background: 'transparent', width: '100%', height: '100%' }}
        gl={{ alpha: true, antialias: true, failIfMajorPerformanceCaveat: false }}
      >
        <ambientLight intensity={0.9} />
        <directionalLight position={[5, 8, 5]} intensity={1.2} />
        <pointLight position={[-3, 4, -3]} intensity={0.5} color="#818cf8" />
        <pointLight position={[3, 2, 3]} intensity={0.4} color="#60a5fa" />
        <Suspense fallback={null}>
          <WireframeBuilding width={width} length={length} />
        </Suspense>
        <OrbitControls enableZoom={false} enablePan={false} enableRotate={false} />
      </Canvas>
    </WebGLBoundary>
  );
}
