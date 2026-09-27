import { useEffect, useMemo } from 'react';
import { Text } from '@react-three/drei';
import * as THREE from 'three';

export interface ModelRoom {
  name: string;
  x: number;
  y: number;
  width: number;
  length: number;
  height: number;
  color?: string;
  type?: string;
}

const S = 10;
type Edge = 'north' | 'south' | 'east' | 'west';
type Finish = 'tile' | 'stone' | 'wood' | 'grass' | 'water' | 'paving';

function category(room: ModelRoom) {
  return `${room.type || ''} ${room.name}`.toLowerCase();
}

function finishFor(room: ModelRoom): Finish {
  const name = category(room);
  if (/pool|swim/.test(name)) return 'water';
  if (/garden|lawn|jardim/.test(name)) return 'grass';
  if (/parking|garage|drive|porch/.test(name)) return 'paving';
  if (/courtyard|chowk|mutram|angan|uthon|nadumuttam|terrace|balcony/.test(name)) return 'stone';
  if (/bed|study|office|living|family|drawing/.test(name)) return 'wood';
  return 'tile';
}

function makeFloorTexture(finish: Finish, width: number, length: number) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const base: Record<Finish, string> = {
    tile: '#ddd6c8', stone: '#cbb99e', wood: '#b98f69',
    grass: '#849c6e', water: '#5fadb1', paving: '#b7aea0',
  };
  ctx.fillStyle = base[finish];
  ctx.fillRect(0, 0, 256, 256);
  // Seamless, deliberately quiet material marks; one texture shared over each room surface.
  if (finish === 'wood') {
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i % 2 ? '#c79d77' : '#aa805f';
      ctx.fillRect(0, i * 32 + 2, 256, 29);
      ctx.strokeStyle = 'rgba(73,49,31,.22)';
      ctx.strokeRect(0, i * 32, 256, 32);
      ctx.beginPath();
      ctx.moveTo(i % 2 ? 96 : 192, i * 32);
      ctx.lineTo(i % 2 ? 96 : 192, i * 32 + 32);
      ctx.stroke();
      for (let j = 0; j < 3; j++) {
        ctx.strokeStyle = 'rgba(255,238,210,.12)';
        ctx.beginPath();
        ctx.moveTo(0, i * 32 + 8 + j * 7);
        ctx.bezierCurveTo(65, i * 32 + 5 + j * 7, 145, i * 32 + 12 + j * 7, 256, i * 32 + 8 + j * 7);
        ctx.stroke();
      }
    }
  } else if (finish === 'tile' || finish === 'stone' || finish === 'paving') {
    const cell = finish === 'tile' ? 64 : 128;
    ctx.strokeStyle = finish === 'tile' ? 'rgba(105,96,86,.36)' : 'rgba(97,82,64,.25)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 256; i += cell) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256);
      ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke();
    }
    if (finish === 'tile') {
      ctx.fillStyle = 'rgba(255,255,255,.12)';
      for (let y = 0; y < 256; y += cell) for (let x = 0; x < 256; x += cell) ctx.fillRect(x + 6, y + 6, cell - 12, 3);
    }
  } else if (finish === 'grass') {
    for (let i = 0; i < 470; i++) {
      const x = (i * 97.31) % 256, y = (i * 43.73) % 256;
      ctx.strokeStyle = i % 3 ? 'rgba(39,81,45,.20)' : 'rgba(228,225,166,.25)';
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 2, y - 5); ctx.stroke();
    }
  } else {
    for (let i = 0; i < 12; i++) {
      ctx.strokeStyle = `rgba(223,247,236,${i % 2 ? .19 : .11})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse((i * 79) % 256, (i * 49) % 256, 31, 5, -.22, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(Math.max(1, width / 48), Math.max(1, length / 48));
  texture.anisotropy = 4;
  return texture;
}

function Block({ position, size, color, roughness = .78, metalness = 0 }: {
  position: [number, number, number]; size: [number, number, number];
  color: string; roughness?: number; metalness?: number;
}) {
  return <mesh position={position} castShadow receiveShadow>
    <boxGeometry args={size} />
    <meshStandardMaterial color={color} roughness={roughness} metalness={metalness} />
  </mesh>;
}

function findNeighbor(room: ModelRoom, rooms: ModelRoom[], edge: Edge) {
  const tolerance = .18;
  return rooms.find(other => {
    if (other === room || other.height === 0) return false;
    const overlap = edge === 'north' || edge === 'south'
      ? Math.min(room.x + room.width, other.x + other.width) - Math.max(room.x, other.x)
      : Math.min(room.y + room.length, other.y + other.length) - Math.max(room.y, other.y);
    if (overlap < 2.6) return false;
    if (edge === 'north') return Math.abs(other.y + other.length - room.y) < tolerance;
    if (edge === 'south') return Math.abs(other.y - room.y - room.length) < tolerance;
    if (edge === 'west') return Math.abs(other.x + other.width - room.x) < tolerance;
    return Math.abs(other.x - room.x - room.width) < tolerance;
  });
}

function WallEdge({ edge, room, rooms, x, z, width, length, height, tint, trim }: {
  edge: Edge; room: ModelRoom; rooms: ModelRoom[];
  x: number; z: number; width: number; length: number; height: number; tint: string;
  trim: string;
}) {
  const horizontal = edge === 'north' || edge === 'south';
  const span = horizontal ? width : length;
  const axis = horizontal ? x : z;
  const fixed = horizontal ? z + (edge === 'south' ? length / 2 : -length / 2)
    : x + (edge === 'east' ? width / 2 : -width / 2);
  const neighbor = findNeighbor(room, rooms, edge);
  const opening: 'door' | 'window' = neighbor || edge === 'south' ? 'door' : 'window';
  const neighborCenter = neighbor
    ? horizontal
      ? (Math.max(room.x, neighbor.x) + Math.min(room.x + room.width, neighbor.x + neighbor.width)) * S / 2
      : (Math.max(room.y, neighbor.y) + Math.min(room.y + room.length, neighbor.y + neighbor.length)) * S / 2
    : 0;
  const localCenter = neighbor ? neighborCenter - (horizontal ? (room.x + room.width / 2) * S : (room.y + room.length / 2) * S) : 0;
  const gap = Math.min(opening === 'door' ? 12 : 16, span * .37);
  const center = THREE.MathUtils.clamp(localCenter, -span / 2 + gap / 2 + 2, span / 2 - gap / 2 - 2);
  const left = center - gap / 2, right = center + gap / 2;
  const thickness = 1.25;
  const pieces = [
    { at: (-span / 2 + left) / 2, extent: left + span / 2, bottom: 0, top: height },
    { at: (right + span / 2) / 2, extent: span / 2 - right, bottom: 0, top: height },
    { at: center, extent: gap, bottom: opening === 'door' ? height * .71 : height * .73, top: height },
  ];
  if (opening === 'window') pieces.push({ at: center, extent: gap, bottom: 0, top: height * .30 });
  const pos = (along: number, y: number, depth = 0): [number, number, number] =>
    horizontal ? [axis + along, y, fixed + depth] : [fixed + depth, y, axis + along];
  const shape = (extent: number, tall: number, depth = thickness): [number, number, number] =>
    horizontal ? [extent, tall, depth] : [depth, tall, extent];
  return <group>
    {pieces.filter(piece => piece.extent > .1).map((piece, i) =>
      <Block key={i} position={pos(piece.at, (piece.bottom + piece.top) / 2)}
        size={shape(piece.extent, piece.top - piece.bottom)} color={tint} />)}
    <Block position={pos(0, height + .22)} size={shape(span + .5, .45, 1.8)} color={trim} />
    {opening === 'window' ? <>
      <mesh position={pos(center, height * .515)} castShadow>
        <boxGeometry args={shape(gap - .8, height * .41, .2)} />
        <meshStandardMaterial color="#a3cbd0" transparent opacity={.45} metalness={.2} roughness={.15} side={THREE.DoubleSide} />
      </mesh>
      <Block position={pos(center, height * .515, .28)} size={shape(.48, height * .42, .45)} color="#89715b" />
      <Block position={pos(center, height * .515, .28)} size={shape(gap, .42, .45)} color="#89715b" />
      <Block position={pos(center, height * .30, .28)} size={shape(gap + 1.2, .55, 1.9)} color="#ddd0b9" />
    </> : <>
      <Block position={pos(center, height * .71)} size={shape(gap + 1, .5, 1.65)} color="#9e8062" />
      {/* An open timber leaf reads as a doorway while keeping the sightline clear. */}
      {!neighbor && edge === 'south' && <group position={pos(left + .35, height * .34, 1.6)} rotation={[0, horizontal ? -.68 : .68, 0]}>
        <Block position={[gap * .28, 0, 0]} size={[gap * .56, height * .66, .65]} color="#937254" />
        <Block position={[gap * .46, -.6, .57]} size={[.6, .6, .35]} color="#c3aa72" metalness={.5} />
      </group>}
    </>}
  </group>;
}

function Furnishing({ room, x, z, width, length }: {
  room: ModelRoom; x: number; z: number; width: number; length: number;
}) {
  const name = category(room);
  const w = Math.min(width * .52, 21), l = Math.min(length * .48, 24);
  if (Math.min(width, length) < 18) return null;
  if (/bed|sleep|master/.test(name)) return <group position={[x, 0, z - length * .08]}>
    <Block position={[0, 1.2, 0]} size={[w, 2.2, l]} color="#866f5c" />
    <Block position={[0, 3, 1]} size={[w - 1.2, 1.3, l - 3]} color="#d7c7b2" />
    <Block position={[0, 3.9, -l * .29]} size={[w - 2, 1.1, l * .32]} color="#eee4d6" />
    <Block position={[-w * .24, 4.35, -l * .28]} size={[w * .37, .65, 4]} color="#f8f0e4" />
    <Block position={[w * .24, 4.35, -l * .28]} size={[w * .37, .65, 4]} color="#f8f0e4" />
    <Block position={[0, 5.8, -l * .52]} size={[w, 11, 1.3]} color="#806a58" />
  </group>;
  if (/kitchen|pantry|cook/.test(name)) return <group>
    <Block position={[x, 4, z - length * .32]} size={[width * .56, 7, 5.5]} color="#aaa18e" />
    <Block position={[x, 7.7, z - length * .32]} size={[width * .58, .8, 6]} color="#d9d4c8" />
    <Block position={[x - width * .12, 8.18, z - length * .32]} size={[4.7, .2, 4]} color="#4d5350" />
    <Block position={[x + width * .14, 8.18, z - length * .32]} size={[5, .2, 3]} color="#aebcbb" />
    <Block position={[x, 4, z + length * .16]} size={[Math.min(13, width * .38), 7, 6]} color="#bba987" />
    <Block position={[x, 7.8, z + length * .16]} size={[Math.min(14, width * .4), .6, 7]} color="#e1d7c3" />
  </group>;
  if (/bath|toilet|wash|wc/.test(name)) return <group>
    <Block position={[x - width * .18, 1.3, z - length * .18]} size={[Math.min(11, width * .38), 2, Math.min(14, length * .48)]} color="#ede8de" />
    <Block position={[x - width * .18, 2.45, z - length * .18]} size={[Math.min(10, width * .36), .32, Math.min(13, length * .46)]} color="#bad4d4" />
    <Block position={[x + width * .21, 2.8, z + length * .12]} size={[6, 4, 8]} color="#e9e5dc" />
    <mesh position={[x + width * .21, 5.2, z + length * .12]} rotation={[-Math.PI / 2, 0, 0]}>
      <torusGeometry args={[2.1, .65, 8, 20]} /><meshStandardMaterial color="#f1efe8" />
    </mesh>
  </group>;
  if (/dining/.test(name)) return <group>
    <Block position={[x, 5.1, z]} size={[w * .7, .85, l * .65]} color="#94785e" />
    <Block position={[x, 2.7, z]} size={[w * .54, 4.5, l * .46]} color="#85715f" />
    {[-1, 1].map(side => <Block key={side} position={[x + side * w * .49, 2.5, z]} size={[5, 4.5, 6]} color="#b4997c" />)}
  </group>;
  if (/living|drawing|family|lounge|sitting/.test(name)) return <group>
    <Block position={[x, .4, z]} size={[w * 1.22, .28, l * 1.1]} color="#cdbfa9" />
    <Block position={[x, 3, z - l * .31]} size={[w, 5, 7]} color="#b6a797" />
    <Block position={[x, 5.5, z - l * .48]} size={[w, 6, 2]} color="#948475" />
    <Block position={[x, 2.2, z + l * .15]} size={[w * .48, 3.6, 7]} color="#997b60" />
    <Block position={[x, 4.2, z + l * .15]} size={[w * .52, .35, 7.5]} color="#d2b99a" />
  </group>;
  return null;
}

export function ArchitecturalRoom({ room, rooms, offsetX, offsetZ, style = '' }: {
  room: ModelRoom; rooms: ModelRoom[]; offsetX: number; offsetZ: number; style?: string;
}) {
  const width = room.width * S, length = room.length * S;
  const x = (room.x + room.width / 2) * S - offsetX;
  const z = (room.y + room.length / 2) * S - offsetZ;
  const finish = finishFor(room);
  const outside = room.height === 0 || /garden|lawn|pool|courtyard|terrace|balcony|chowk|mutram|uthon|angan|nadumuttam|parking|porch/.test(category(room));
  const wallHeight = Math.max(12, Math.min(27, room.height * S * .42));
  const texture = useMemo(() => makeFloorTexture(finish, width, length), [finish, width, length]);
  useEffect(() => () => texture.dispose(), [texture]);
  const wallColor = room.color && /^#[\da-f]{6}$/i.test(room.color)
    ? new THREE.Color(room.color).lerp(new THREE.Color('#eee5d5'), .77).getStyle()
    : '#e2d5c1';
  const heritage = /traditional|haveli|kerala|tamil|karnataka|bengali|heritage|vernacular|andhra/.test(style.toLowerCase());
  const trim = heritage ? '#a57458' : '#ad9880';
  return <group>
    <Block position={[x, -.18, z]} size={[width - .25, .7, length - .25]} color="#a99c86" />
    <mesh position={[x, .19, z]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[width - .6, length - .6]} />
      <meshStandardMaterial map={texture} roughness={finish === 'water' ? .21 : .86} metalness={finish === 'water' ? .14 : 0} />
    </mesh>
    {outside ? <>
      {finish === 'water' && <>
        <Block position={[x, .42, z]} size={[width - 2.5, .25, length - 2.5]} color="#438f9c" roughness={.22} />
        <Block position={[x, .58, z - length / 2 + .9]} size={[width, .5, 1.8]} color="#e2d9c7" />
        <Block position={[x, .58, z + length / 2 - .9]} size={[width, .5, 1.8]} color="#e2d9c7" />
        <Block position={[x - width / 2 + .9, .58, z]} size={[1.8, .5, length]} color="#e2d9c7" />
        <Block position={[x + width / 2 - .9, .58, z]} size={[1.8, .5, length]} color="#e2d9c7" />
      </>}
      {finish === 'grass' && width > 25 && length > 25 && <>
        {[[-.29, -.25], [.31, .28]].map(([dx, dz], i) => <group key={i} position={[x + width * dx, 0, z + length * dz]}>
          <mesh position={[0, 3, 0]} castShadow><cylinderGeometry args={[.8, 1.1, 6, 6]} /><meshStandardMaterial color="#746c53" /></mesh>
          <mesh position={[0, 8, 0]} castShadow><dodecahedronGeometry args={[5, 0]} /><meshStandardMaterial color={i ? '#688167' : '#788961'} roughness={1} /></mesh>
        </group>)}
      </>}
      {finish === 'stone' && width > 32 && length > 32 && <>
        <Block position={[x - width * .32, 2.3, z - length * .32]} size={[7, 4, 7]} color="#d2bca0" />
        <Block position={[x + width * .32, 2.3, z + length * .32]} size={[7, 4, 7]} color="#d2bca0" />
      </>}
      {/terrace|balcony|verandah|veranda/.test(category(room)) && width > 35 && length > 26 && <>
        {/* Open pergola suggests a roofline without concealing the room below. */}
        {[-1, 1].map(side => <group key={side}>
          <Block position={[x + side * width * .36, 9, z - length * .26]}
            size={[1.5, 17, 1.5]} color={trim} />
          <Block position={[x + side * width * .36, 9, z + length * .02]}
            size={[1.5, 17, 1.5]} color={trim} />
        </group>)}
        {Array.from({ length: 5 }, (_, i) =>
          <Block key={i} position={[x - width * .32 + i * width * .16, 18, z - length * .12]}
            size={[1.35, 1.1, length * .36]} color={trim} />)}
      </>}
    </> : <>
      {(['north', 'south', 'east', 'west'] as Edge[]).map(edge =>
        <WallEdge key={edge} edge={edge} room={room} rooms={rooms} x={x} z={z}
          width={width} length={length} height={wallHeight} tint={wallColor} trim={trim} />)}
      <Furnishing room={room} x={x} z={z} width={width} length={length} />
    </>}
    {width > 25 && length > 25 && <Text position={[x, outside ? 2.2 : wallHeight + 2.4, z]}
      rotation={[-Math.PI / 2, 0, 0]} fontSize={Math.max(2.7, Math.min(4.5, width * .09))}
      maxWidth={Math.max(15, width - 8)} color="#35443f" anchorX="center" anchorY="middle"
      outlineWidth={.14} outlineColor="#eee9dc">
      {room.name}
    </Text>}
  </group>;
}