import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { OrbitControls, Grid, Line, Text } from '@react-three/drei';
import * as THREE from 'three';
import { ArchitecturalRoom } from './ArchitecturalRoom';

interface Room {
  name: string;
  x: number;
  y: number;
  width: number;
  length: number;
  height: number;
  color?: string;
  type?: string;
}

interface InfraElement {
  id: string;
  type: string;
  description: string;
  x: number;
  y: number;
  endX?: number;
  endY?: number;
  color: string;
}

interface ThreeSceneProps {
  template: {
    plotWidth: number;
    plotLength: number;
    rooms: Room[];
    style?: string;
  };
  recommendations: {
    electrical: InfraElement[];
    plumbing: InfraElement[];
  };
  viewMode: '3d' | '2d';
}

const SCALE = 10;

// ── helpers ──────────────────────────────────────────────────────────────────

function hexToRgb(hex: string): [number, number, number] {
  try {
    const r = parseInt(hex.slice(1, 3), 16) / 255;
    const g = parseInt(hex.slice(3, 5), 16) / 255;
    const b = parseInt(hex.slice(5, 7), 16) / 255;
    return [r, g, b];
  } catch { return [0.6, 0.6, 0.6]; }
}

function darkenHex(hex: string, amt = 40): string {
  try {
    const r = Math.max(0, parseInt(hex.slice(1, 3), 16) - amt);
    const g = Math.max(0, parseInt(hex.slice(3, 5), 16) - amt);
    const b = Math.max(0, parseInt(hex.slice(5, 7), 16) - amt);
    return `rgb(${r},${g},${b})`;
  } catch { return '#333'; }
}

function lightenHex(hex: string, amt = 60): string {
  try {
    const r = Math.min(255, parseInt(hex.slice(1, 3), 16) + amt);
    const g = Math.min(255, parseInt(hex.slice(3, 5), 16) + amt);
    const b = Math.min(255, parseInt(hex.slice(5, 7), 16) + amt);
    return `rgb(${r},${g},${b})`;
  } catch { return '#eee'; }
}

// Is this room an outdoor/open space?
function isOutdoor(room: Room): boolean {
  if (room.height === 0) return true;
  const t = (room.type ?? "").toLowerCase();
  return ["garden", "pool", "courtyard", "terrace", "balcony", "chowk", "mutram",
          "uthon", "angan", "nadumuttam"].some(k => t.includes(k) || room.name.toLowerCase().includes(k));
}

function isPool(room: Room): boolean {
  const t = (room.type ?? "").toLowerCase();
  return t.includes("pool") || room.name.toLowerCase().includes("pool") || room.name.toLowerCase().includes("swim");
}

function isGarden(room: Room): boolean {
  const t = (room.type ?? "").toLowerCase();
  return t.includes("garden") || t.includes("lawn") || room.name.toLowerCase().includes("garden") || room.name.toLowerCase().includes("lawn") || room.name.toLowerCase().includes("jardim");
}

// ── Room box component ────────────────────────────────────────────────────────

function RoomBox({ room, offsetX, offsetZ, viewMode }: {
  room: Room;
  offsetX: number;
  offsetZ: number;
  viewMode: '3d' | '2d';
}) {
  const outdoor = isOutdoor(room);
  const pool    = isPool(room);
  const garden  = isGarden(room);

  const wallHeight = outdoor ? 0.5 : (room.height * SCALE);
  const posX = (room.x + room.width  / 2) * SCALE - offsetX;
  const posZ = (room.y + room.length / 2) * SCALE - offsetZ;
  const posY = outdoor ? 0.25 : wallHeight / 2;

  const roomColor = room.color ?? "#94a3b8";

  // Floor material (flat colored slab for outdoor/courtyard, textured for indoor)
  const floorColor = pool ? "#38bdf8" : garden ? "#4ade80" : outdoor ? "#fed7aa" : lightenHex(roomColor, 80);
  const wallColor  = outdoor ? floorColor : roomColor;

  const floorY = outdoor ? 0.1 : 0;

  return (
    <group>
      {/* Floor slab */}
      <mesh
        position={[posX, floorY, posZ]}
        receiveShadow
      >
        <boxGeometry args={[room.width * SCALE - 0.2, 0.5, room.length * SCALE - 0.2]} />
        <meshStandardMaterial
          color={floorColor}
          roughness={pool ? 0.1 : 0.6}
          metalness={pool ? 0.2 : 0}
          transparent={pool}
          opacity={pool ? 0.85 : 1}
        />
      </mesh>

      {/* Wall box (only for enclosed rooms) */}
      {!outdoor && (
        <mesh
          position={[posX, posY, posZ]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[room.width * SCALE, wallHeight, room.length * SCALE]} />
          <meshStandardMaterial
            color={wallColor}
            transparent
            opacity={viewMode === '2d' ? 0.35 : 0.88}
            roughness={0.3}
            metalness={0.05}
          />
        </mesh>
      )}

      {/* Roof slab (thin flat slab on top of indoor rooms) */}
      {!outdoor && viewMode === '3d' && (
        <mesh
          position={[posX, wallHeight + 0.3, posZ]}
          castShadow
        >
          <boxGeometry args={[room.width * SCALE + 0.5, 0.6, room.length * SCALE + 0.5]} />
          <meshStandardMaterial
            color={darkenHex(roomColor, 20)}
            roughness={0.5}
            metalness={0}
          />
        </mesh>
      )}

      {/* Pool water shimmer effect */}
      {pool && (
        <mesh position={[posX, 0.7, posZ]}>
          <boxGeometry args={[room.width * SCALE - 1, 0.15, room.length * SCALE - 1]} />
          <meshStandardMaterial color="#7dd3fc" transparent opacity={0.6} roughness={0.05} metalness={0.3} />
        </mesh>
      )}

      {/* Garden grass dots pattern (simplified) */}
      {garden && viewMode === '3d' && (
        <mesh position={[posX, 0.5, posZ]}>
          <boxGeometry args={[room.width * SCALE - 0.5, 0.3, room.length * SCALE - 0.5]} />
          <meshStandardMaterial color="#22c55e" roughness={0.9} />
        </mesh>
      )}

      {/* Room label */}
      {room.width > 3 && room.length > 3 && (
        <Text
          position={[posX, outdoor ? 2 : wallHeight + 3, posZ]}
          rotation={[-Math.PI / 2, 0, 0]}
          fontSize={Math.max(2.5, Math.min(5, room.width * SCALE * 0.08))}
          color="#1e293b"
          anchorX="center"
          anchorY="middle"
          fontWeight="bold"
        >
          {room.name.length > 16 ? room.name.split(/[\s(/]/)[0] : room.name}
        </Text>
      )}

      {/* Dimension text */}
      {room.width > 4 && room.length > 4 && viewMode === '2d' && (
        <Text
          position={[posX, outdoor ? 1.5 : 2, posZ]}
          rotation={[-Math.PI / 2, 0, 0]}
          fontSize={2.5}
          color="#64748b"
          anchorX="center"
          anchorY="middle"
        >
          {`${room.width}×${room.length} ft`}
        </Text>
      )}
    </group>
  );
}

// ── compound wall ─────────────────────────────────────────────────────────────

function CompoundWall({ plotWidth, plotLength }: {
  plotWidth: number; plotLength: number;
}) {
  // Low boundary and open gate: a full-height compound wall would hide the plan.
  const WALL_H = 3.6;
  const WALL_T = 1.6;
  const W = plotWidth  * SCALE;
  const L = plotLength * SCALE;
  const wallColor = "#b7aa92";
  const gate = Math.min(24, W * .24);

  return (
    <group>
      {/* North wall */}
      <mesh position={[0, WALL_H / 2, -L / 2]} castShadow receiveShadow>
        <boxGeometry args={[W + WALL_T * 2, WALL_H, WALL_T]} />
        <meshStandardMaterial color={wallColor} roughness={0.7} />
      </mesh>
      {/* South entrance stays open; two stone piers describe the gate. */}
      {[-1, 1].map(side => <group key={side}>
        <mesh position={[side * (W + gate) / 4, WALL_H / 2, L / 2]} castShadow receiveShadow>
          <boxGeometry args={[(W - gate) / 2, WALL_H, WALL_T]} />
          <meshStandardMaterial color={wallColor} roughness={.8} />
        </mesh>
        <mesh position={[side * gate / 2, 3.2, L / 2]} castShadow>
          <boxGeometry args={[2.6, 6.4, 2.6]} />
          <meshStandardMaterial color="#d8c8aa" roughness={.8} />
        </mesh>
        <mesh position={[side * gate / 2, 6.6, L / 2]} castShadow>
          <boxGeometry args={[3.4, .45, 3.4]} />
          <meshStandardMaterial color="#9d896e" roughness={.75} />
        </mesh>
      </group>)}
      {/* West wall */}
      <mesh position={[-W / 2, WALL_H / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[WALL_T, WALL_H, L]} />
        <meshStandardMaterial color={wallColor} roughness={0.7} />
      </mesh>
      {/* East wall */}
      <mesh position={[W / 2, WALL_H / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[WALL_T, WALL_H, L]} />
        <meshStandardMaterial color={wallColor} roughness={0.7} />
      </mesh>
      {/* Restrained coping gives the boundary a legible finished edge. */}
      {[-1, 1].map(side => <group key={side}>
        <mesh position={[side * W / 2, WALL_H + .2, 0]}>
          <boxGeometry args={[2.1, .4, L]} />
          <meshStandardMaterial color="#e0d1b5" />
        </mesh>
        <mesh position={[side * (W + gate) / 4, WALL_H + .2, L / 2]}>
          <boxGeometry args={[(W - gate) / 2, .4, 2.1]} />
          <meshStandardMaterial color="#e0d1b5" />
        </mesh>
      </group>)}
    </group>
  );
}

// ── main scene ────────────────────────────────────────────────────────────────

export function ThreeScene({ template, recommendations, viewMode }: ThreeSceneProps) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (groupRef.current && state.clock.elapsedTime < 2.5 && viewMode === '3d') {
      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        Math.PI / 3, 0, state.clock.elapsedTime / 2.5
      );
    }
  });

  const offsetX = (template.plotWidth  * SCALE) / 2;
  const offsetZ = (template.plotLength * SCALE) / 2;
  const shadowExtent = Math.max(offsetX, offsetZ) + 55;

  function getPos(x: number, y: number, h = 0): [number, number, number] {
    return [(x * SCALE) - offsetX, h / 2, (y * SCALE) - offsetZ];
  }

  return (
    <group>
      {/* Lighting */}
      <ambientLight intensity={viewMode === '2d' ? 1.2 : 0.8} />
      <directionalLight
        position={[-85, 150, 110]}
        intensity={1.8}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0002}
        shadow-camera-far={Math.max(500, shadowExtent * 3)}
        shadow-camera-left={-shadowExtent}
        shadow-camera-right={shadowExtent}
        shadow-camera-top={shadowExtent}
        shadow-camera-bottom={-shadowExtent}
      />
      <hemisphereLight args={['#e6f0e7', '#ad9579', .65]} />

      <OrbitControls
        makeDefault
        maxPolarAngle={viewMode === '2d' ? 0 : Math.PI / 2.1}
        minPolarAngle={viewMode === '2d' ? 0 : 0}
        enableRotate={viewMode === '3d'}
        zoomSpeed={0.8}
        panSpeed={0.8}
      />

      {/* Ground plane */}
      <mesh position={[0, -0.6, 0]} receiveShadow>
        <boxGeometry args={[template.plotWidth * SCALE + 40, 1.2, template.plotLength * SCALE + 40]} />
        <meshStandardMaterial color="#d4d6c9" roughness={0.95} />
      </mesh>

      {/* Plot base */}
      <mesh position={[0, -0.3, 0]} receiveShadow>
        <boxGeometry args={[template.plotWidth * SCALE, 0.6, template.plotLength * SCALE]} />
        <meshStandardMaterial color="#eee5d4" roughness={0.85} />
      </mesh>

      <Grid
        infiniteGrid
        fadeDistance={300}
        fadeStrength={6}
        cellColor="#bbb9aa"
        sectionColor="#a6a495"
        cellSize={SCALE}
        sectionSize={SCALE * 5}
      />

      <group ref={groupRef}>
        {/* Compound wall */}
        {viewMode === '3d' && (
          <CompoundWall
            plotWidth={template.plotWidth}
            plotLength={template.plotLength}
          />
        )}

        {/* Cutaway rooms reveal the plan rather than hiding it beneath opaque roofs. */}
        {template.rooms.map((room, idx) => (
          viewMode === '3d'
            ? <ArchitecturalRoom key={`room-${idx}-${room.name}`} room={room}
                rooms={template.rooms} offsetX={offsetX} offsetZ={offsetZ} style={template.style} />
            : <RoomBox key={`room-${idx}-${room.name}`} room={room}
                offsetX={offsetX} offsetZ={offsetZ} viewMode={viewMode} />
        ))}

        {/* Electrical lines */}
        {recommendations.electrical.map((item, idx) => {
          if (item.endX !== undefined && item.endY !== undefined) {
            return (
              <Line
                key={`elec-${idx}`}
                points={[getPos(item.x, item.y, 2), getPos(item.endX, item.endY, 2)]}
                color={item.color || "#eab308"}
                lineWidth={3}
              />
            );
          }
          return (
            <mesh key={`elec-pt-${idx}`} position={getPos(item.x, item.y, 5)}>
              <sphereGeometry args={[1.2, 12, 12]} />
              <meshBasicMaterial color={item.color || "#eab308"} />
            </mesh>
          );
        })}

        {/* Plumbing lines */}
        {recommendations.plumbing.map((item, idx) => {
          if (item.endX !== undefined && item.endY !== undefined) {
            return (
              <Line
                key={`plumb-${idx}`}
                points={[getPos(item.x, item.y, 1), getPos(item.endX, item.endY, 1)]}
                color={item.color || "#3b82f6"}
                lineWidth={4}
              />
            );
          }
          return (
            <mesh key={`plumb-pt-${idx}`} position={getPos(item.x, item.y, 4)}>
              <cylinderGeometry args={[1.2, 1.2, 2.5, 12]} />
              <meshBasicMaterial color={item.color || "#3b82f6"} />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}
