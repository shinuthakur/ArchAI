import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { OrbitControls, Grid, Line, Text, Edges } from '@react-three/drei';
import * as THREE from 'three';
import { type DesignTemplate, type Recommendations } from '@workspace/api-client-react';

interface ThreeSceneProps {
  template: DesignTemplate;
  recommendations: Recommendations;
  viewMode: '3d' | '2d';
}

const SCALE = 10;

export function ThreeScene({ template, recommendations, viewMode }: ThreeSceneProps) {
  const groupRef = useRef<THREE.Group>(null);
  
  // Animate intro rotation
  useFrame((state) => {
    if (groupRef.current && state.clock.elapsedTime < 2 && viewMode === '3d') {
      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        Math.PI / 4, 
        0, 
        state.clock.elapsedTime / 2
      );
    }
  });

  // Calculate center offset to place the building at origin
  const offsetX = (template.plotWidth * SCALE) / 2;
  const offsetZ = (template.plotLength * SCALE) / 2;

  // Transform coordinates from 2D API to 3D Space
  const getPosition = (x: number, y: number, height: number = 0) => {
    return [
      (x * SCALE) - offsetX,
      height / 2, // Y is up in ThreeJS
      (y * SCALE) - offsetZ
    ] as [number, number, number];
  };

  return (
    <group>
      {/* Lighting */}
      <ambientLight intensity={0.6} />
      <directionalLight 
        position={[50, 100, 50]} 
        intensity={1} 
        castShadow 
        shadow-mapSize={[2048, 2048]}
      />
      <pointLight position={[-50, 50, -50]} intensity={0.4} />

      {/* Controls: Lock rotation for 2D mode */}
      <OrbitControls 
        makeDefault 
        maxPolarAngle={viewMode === '2d' ? 0 : Math.PI / 2.1} 
        minPolarAngle={viewMode === '2d' ? 0 : 0}
        enableRotate={viewMode === '3d'}
        zoomSpeed={0.8}
        panSpeed={0.8}
      />

      {/* Environment Grid */}
      <Grid 
        infiniteGrid 
        fadeDistance={200} 
        fadeStrength={5} 
        cellColor="#e0e0e0" 
        sectionColor="#c0c0c0"
      />

      {/* The Building Model */}
      <group ref={groupRef}>
        
        {/* Plot Base */}
        <mesh 
          position={[0, -0.5, 0]} 
          receiveShadow
        >
          <boxGeometry args={[template.plotWidth * SCALE, 1, template.plotLength * SCALE]} />
          <meshStandardMaterial color="#f0f2f5" />
          <Edges scale={1} color="#d0d0d0" />
        </mesh>

        {/* Rooms */}
        {template.rooms.map((room, idx) => {
          const width = room.width * SCALE;
          const length = room.length * SCALE;
          const height = room.height * SCALE;
          // Room coordinates are usually top-left, we need center for BoxGeometry
          const centerX = room.x + (room.width / 2);
          const centerY = room.y + (room.length / 2);
          
          return (
            <group key={`room-${idx}`} position={getPosition(centerX, centerY, height)}>
              <mesh castShadow receiveShadow>
                <boxGeometry args={[width, height, length]} />
                <meshStandardMaterial 
                  color={room.color || '#ffffff'} 
                  transparent 
                  opacity={viewMode === '2d' ? 0.4 : 0.8} 
                  roughness={0.2}
                  metalness={0.1}
                />
                <Edges scale={1.001} color={room.color ? darkenColor(room.color) : "#444"} />
              </mesh>
              
              {/* Room Label */}
              <Text
                position={[0, (height / 2) + 2, 0]}
                rotation={[-Math.PI / 2, 0, 0]} // Lay flat to face camera in top-down
                fontSize={4}
                color="#1e293b"
                anchorX="center"
                anchorY="middle"
                font="https://fonts.gstatic.com/s/manrope/v14/xn7gYHE41ni1AdIRggexSg.woff"
              >
                {room.name}
              </Text>
            </group>
          );
        })}

        {/* Electrical Infrastructure */}
        {recommendations.electrical.map((item, idx) => {
          if (item.endX !== undefined && item.endY !== undefined) {
             // It's a path/wire
             const start = getPosition(item.x, item.y, 2); // Slightly above floor
             const end = getPosition(item.endX, item.endY, 2);
             return (
               <Line 
                 key={`elec-${idx}`}
                 points={[start, end]}
                 color={item.color || "#eab308"} // Yellow for electric
                 lineWidth={4}
                 dashed={false}
               />
             );
          }
          // It's a point (outlet/switch)
          const pos = getPosition(item.x, item.y, 5);
          return (
            <mesh key={`elec-pt-${idx}`} position={pos}>
              <sphereGeometry args={[1.5, 16, 16]} />
              <meshBasicMaterial color={item.color || "#eab308"} />
            </mesh>
          );
        })}

        {/* Plumbing Infrastructure */}
        {recommendations.plumbing.map((item, idx) => {
          if (item.endX !== undefined && item.endY !== undefined) {
             // It's a pipe
             const start = getPosition(item.x, item.y, 1); // Below electric
             const end = getPosition(item.endX, item.endY, 1);
             return (
               <Line 
                 key={`plumb-${idx}`}
                 points={[start, end]}
                 color={item.color || "#3b82f6"} // Blue for plumbing
                 lineWidth={6}
                 dashed={false}
               />
             );
          }
          // Point (sink/drain)
          const pos = getPosition(item.x, item.y, 4);
          return (
            <mesh key={`plumb-pt-${idx}`} position={pos}>
              <cylinderGeometry args={[1.5, 1.5, 3, 16]} />
              <meshBasicMaterial color={item.color || "#3b82f6"} />
            </mesh>
          );
        })}

      </group>
    </group>
  );
}

// Helper to create darker edge colors
function darkenColor(hex: string) {
  // Simple hex darken fallback if invalid format
  try {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgb(${Math.max(0, r - 50)}, ${Math.max(0, g - 50)}, ${Math.max(0, b - 50)})`;
  } catch {
    return "#333333";
  }
}
