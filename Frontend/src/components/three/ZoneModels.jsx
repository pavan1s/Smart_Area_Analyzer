import { Text, RoundedBox } from '@react-three/drei'

function ZoneLabel({ text, y = 4.6 }) {
  return (
    <Text position={[0, y, 0]} fontSize={0.85} color="#0f172a" outlineWidth={0.06} outlineColor="#ffffff" anchorX="center">
      {text}
    </Text>
  )
}

export function FoodCounterModel({ position, block, palette }) {
  const trays = Math.max(2, Math.floor(block.h / 2.6))
  return (
    <group position={position}>
      <RoundedBox args={[block.w, 2.8, block.h]} radius={0.08} position={[0, 1.4, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={palette.cloth} roughness={0.7} />
      </RoundedBox>
      <mesh position={[0, 2.75, 0]} castShadow>
        <boxGeometry args={[block.w + 0.16, 0.16, block.h + 0.16]} />
        <meshStandardMaterial color="#ea580c" roughness={0.5} />
      </mesh>
      <mesh position={[-block.w * 0.36, 3.35, 0]}>
        <boxGeometry args={[0.06, 1.0, block.h * 0.9]} />
        <meshStandardMaterial color="#bae6fd" transparent opacity={0.42} roughness={0.1} />
      </mesh>
      {Array.from({ length: trays }).map((_, idx) => {
        const tz = ((idx + 0.5) / trays - 0.5) * (block.h * 0.8)
        return (
          <group key={idx} position={[0.1, 3.0, tz]}>
            <mesh castShadow>
              <boxGeometry args={[block.w * 0.48, 0.32, 1.45]} />
              <meshStandardMaterial color="#e2e8f0" metalness={0.75} roughness={0.2} />
            </mesh>
            <mesh position={[0, 0.25, 0]} castShadow>
              <boxGeometry args={[block.w * 0.42, 0.2, 1.3]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.15} />
            </mesh>
            <mesh position={[0, 0.4, 0]}>
              <cylinderGeometry args={[0.05, 0.05, 0.14, 10]} />
              <meshStandardMaterial color="#f59e0b" metalness={0.7} />
            </mesh>
          </group>
        )
      })}
      <ZoneLabel text="Food Counter" y={4.6} />
    </group>
  )
}

export function PhotoBoothModel({ position, block }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.03, 0]} receiveShadow>
        <boxGeometry args={[block.w, 0.06, block.h]} />
        <meshStandardMaterial color="#db2777" roughness={0.8} />
      </mesh>
      <RoundedBox args={[0.32, 7.2, block.h * 0.88]} radius={0.08} position={[-block.w / 2 + 0.25, 3.6, 0]} castShadow>
        <meshStandardMaterial color="#f472b6" roughness={0.5} />
      </RoundedBox>
      <mesh position={[-block.w / 2 + 0.45, 4.0, 0]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[1.35, 0.11, 12, 28]} />
        <meshStandardMaterial color="#fde047" emissive="#fde047" emissiveIntensity={1.3} />
      </mesh>
      <group position={[block.w * 0.25, 0, 0]}>
        <mesh position={[0, 2.2, 0]} castShadow>
          <cylinderGeometry args={[0.06, 0.42, 4.4, 8]} />
          <meshStandardMaterial color="#334155" metalness={0.5} />
        </mesh>
        <mesh position={[0, 4.5, 0]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.45, 0.06, 10, 20]} />
          <meshStandardMaterial color="#ffffff" emissive="#e0f2fe" emissiveIntensity={1.4} />
        </mesh>
        <mesh position={[0, 4.5, 0]} castShadow>
          <boxGeometry args={[0.35, 0.28, 0.35]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
      </group>
      <ZoneLabel text="Photo Booth" y={7.8} />
    </group>
  )
}

export function DJBoothModel({ position, block }) {
  return (
    <group position={position}>
      <RoundedBox args={[block.w, 3.3, block.h * 0.65]} radius={0.08} position={[0, 1.65, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#0f172a" roughness={0.4} />
      </RoundedBox>
      <mesh position={[0, 1.65, block.h * 0.33]}>
        <boxGeometry args={[block.w * 0.84, 2.2, 0.08]} />
        <meshStandardMaterial color="#6366f1" emissive="#6366f1" emissiveIntensity={1.15} />
      </mesh>
      <mesh position={[-1.1, 3.34, 0]}><cylinderGeometry args={[0.55, 0.55, 0.08, 18]} /><meshStandardMaterial color="#cbd5e1" metalness={0.6} /></mesh>
      <mesh position={[1.1, 3.34, 0]}><cylinderGeometry args={[0.55, 0.55, 0.08, 18]} /><meshStandardMaterial color="#cbd5e1" metalness={0.6} /></mesh>
      <mesh position={[0, 3.36, 0]}><boxGeometry args={[0.8, 0.12, 0.9]} /><meshStandardMaterial color="#334155" /></mesh>
      <mesh position={[0, 3.7, -0.35]} rotation={[-0.35, 0, 0]}><boxGeometry args={[0.9, 0.65, 0.05]} /><meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.8} /></mesh>
      <ZoneLabel text="DJ Booth" y={4.6} />
    </group>
  )
}

export function PoojaModel({ position, block }) {
  return (
    <group position={position}>
      {/* Carved Wooden Chowki Base + Saffron Silk Runner */}
      <RoundedBox args={[block.w, 1.8, block.h]} radius={0.08} position={[0, 0.9, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#78350f" roughness={0.55} />
      </RoundedBox>
      <mesh position={[0, 1.82, 0]} receiveShadow>
        <boxGeometry args={[block.w * 0.88, 0.08, block.h * 0.86]} />
        <meshStandardMaterial color="#ea580c" roughness={0.65} />
      </mesh>

      {/* Rear Toran Arch with Marigold Garland Spheres */}
      {[-block.w * 0.4, block.w * 0.4].map((px, i) => (
        <mesh key={i} position={[px, 3.4, -block.h * 0.36]} castShadow>
          <cylinderGeometry args={[0.1, 0.14, 3.2, 10]} />
          <meshStandardMaterial color="#b45309" metalness={0.4} />
        </mesh>
      ))}
      <mesh position={[0, 5.0, -block.h * 0.36]} castShadow>
        <boxGeometry args={[block.w * 0.88, 0.18, 0.18]} />
        <meshStandardMaterial color="#b45309" metalness={0.4} />
      </mesh>
      {[-1.5, -0.9, -0.3, 0.3, 0.9, 1.5].map((gx, i) => (
        <mesh key={i} position={[gx, 4.78, -block.h * 0.36]}>
          <sphereGeometry args={[0.2, 10, 10]} />
          <meshStandardMaterial color={i % 2 === 0 ? '#f59e0b' : '#f97316'} />
        </mesh>
      ))}

      {/* Brass Kalash + Coconut + Mango Leaves */}
      <group position={[0, 1.86, -0.2]}>
        <mesh position={[0, 0.42, 0]} castShadow><cylinderGeometry args={[0.28, 0.42, 0.84, 18]} /><meshStandardMaterial color="#f59e0b" metalness={0.75} roughness={0.2} /></mesh>
        <mesh position={[0, 0.96, 0]} castShadow><sphereGeometry args={[0.26, 14, 14]} /><meshStandardMaterial color="#78350f" roughness={0.8} /></mesh>
        {[-0.22, 0, 0.22].map((lx, idx) => (
          <mesh key={idx} position={[lx, 0.88, 0]} rotation={[0, 0, -lx * 1.4]}>
            <boxGeometry args={[0.12, 0.38, 0.04]} />
            <meshStandardMaterial color="#16a34a" />
          </mesh>
        ))}
      </group>

      {/* Dual Standing Brass Diya Lamps with Flame Glow */}
      {[-1.4, 1.4].map((dx, i) => (
        <group key={i} position={[dx, 1.86, 0.3]}>
          <mesh position={[0, 0.35, 0]} castShadow><cylinderGeometry args={[0.1, 0.28, 0.7, 14]} /><meshStandardMaterial color="#fbbf24" metalness={0.75} roughness={0.2} /></mesh>
          <mesh position={[0, 0.72, 0]}><cylinderGeometry args={[0.25, 0.12, 0.14, 14]} /><meshStandardMaterial color="#f59e0b" metalness={0.7} /></mesh>
          <mesh position={[0, 0.88, 0]}><coneGeometry args={[0.07, 0.2, 8]} /><meshStandardMaterial color="#fde047" emissive="#f97316" emissiveIntensity={1.8} /></mesh>
        </group>
      ))}

      {/* Prasad Brass Thali Plate */}
      <mesh position={[0, 1.9, 0.8]} castShadow>
        <cylinderGeometry args={[0.5, 0.44, 0.06, 18]} />
        <meshStandardMaterial color="#fbbf24" metalness={0.7} roughness={0.2} />
      </mesh>
      <ZoneLabel text="Pooja Counter" y={5.7} />
    </group>
  )
}

export function CakeGiftModel({ position, block, palette }) {
  return (
    <group position={position}>
      {/* Draped Display Table */}
      <RoundedBox args={[block.w, 2.5, block.h]} radius={0.08} position={[0, 1.25, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={palette.cloth} roughness={0.7} />
      </RoundedBox>
      <mesh position={[0, 2.52, 0]}>
        <boxGeometry args={[block.w * 0.92, 0.05, block.h * 0.45]} />
        <meshStandardMaterial color={palette.primary} roughness={0.5} />
      </mesh>

      {/* Cake Pedestal Stand + 3-Tier Frosted Cake */}
      <group position={[-0.9, 2.55, 0]}>
        <mesh position={[0, 0.15, 0]} castShadow><cylinderGeometry args={[0.78, 0.35, 0.3, 20]} /><meshStandardMaterial color="#e2e8f0" metalness={0.6} roughness={0.2} /></mesh>
        <mesh position={[0, 0.62, 0]} castShadow><cylinderGeometry args={[0.72, 0.72, 0.65, 22]} /><meshStandardMaterial color="#f9a8d4" /></mesh>
        <mesh position={[0, 1.15, 0]} castShadow><cylinderGeometry args={[0.5, 0.5, 0.45, 22]} /><meshStandardMaterial color="#ffffff" /></mesh>
        <mesh position={[0, 1.54, 0]} castShadow><cylinderGeometry args={[0.3, 0.3, 0.34, 22]} /><meshStandardMaterial color="#f472b6" /></mesh>
        <mesh position={[0, 1.82, 0]}><sphereGeometry args={[0.1, 10, 10]} /><meshStandardMaterial color="#fbbf24" metalness={0.8} /></mesh>
      </group>

      {/* Stacked Gift Boxes with Ribbons */}
      <group position={[1.0, 2.55, 0]}>
        <mesh position={[0, 0.38, 0.25]} castShadow><boxGeometry args={[0.95, 0.76, 0.95]} /><meshStandardMaterial color="#38bdf8" /></mesh>
        <mesh position={[0, 0.38, 0.25]}><boxGeometry args={[0.98, 0.78, 0.14]} /><meshStandardMaterial color="#fde047" /></mesh>
        <mesh position={[0.15, 0.98, 0.25]} castShadow><boxGeometry args={[0.6, 0.45, 0.6]} /><meshStandardMaterial color="#ec4899" /></mesh>
        <mesh position={[-0.1, 0.28, -0.75]} castShadow><boxGeometry args={[0.72, 0.56, 0.72]} /><meshStandardMaterial color="#a78bfa" /></mesh>
      </group>
      <ZoneLabel text="Cake & Gift" y={4.8} />
    </group>
  )
}

export function RegistrationModel({ position, block, palette }) {
  return (
    <group position={position}>
      {/* Sleek Reception Counter */}
      <RoundedBox args={[block.w, 2.9, block.h * 0.65]} radius={0.08} position={[0, 1.45, 0.3]} castShadow receiveShadow>
        <meshStandardMaterial color="#0f766e" roughness={0.45} />
      </RoundedBox>
      {/* Countertop Lip */}
      <mesh position={[0, 2.95, 0.3]} castShadow>
        <boxGeometry args={[block.w + 0.2, 0.12, block.h * 0.72]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.3} />
      </mesh>

      {/* Dual Check-in Laptops / Systems */}
      {[-1.4, 1.2].map((lx, i) => (
        <group key={i} position={[lx, 3.02, 0.3]}>
          <mesh position={[0, 0.03, 0.15]}><boxGeometry args={[0.9, 0.05, 0.6]} /><meshStandardMaterial color="#334155" /></mesh>
          <mesh position={[0, 0.36, -0.15]} rotation={[-0.25, 0, 0]}><boxGeometry args={[0.9, 0.62, 0.04]} /><meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.75} /></mesh>
        </group>
      ))}

      {/* Printed Guest List Paper Stack + Pen Cup */}
      <mesh position={[0, 3.07, 0.4]} castShadow><boxGeometry args={[0.75, 0.1, 0.95]} /><meshStandardMaterial color="#ffffff" /></mesh>
      <mesh position={[0.55, 3.16, 0.2]}><cylinderGeometry args={[0.1, 0.08, 0.3, 10]} /><meshStandardMaterial color={palette.primary} /></mesh>

      {/* Freestanding Welcome Signboard Easel on Left */}
      <group position={[-block.w / 2 - 0.8, 0, 0]}>
        <mesh position={[0, 2.1, 0]} rotation={[0.12, 0, 0]} castShadow><boxGeometry args={[1.3, 2.2, 0.08]} /><meshStandardMaterial color="#ffffff" /></mesh>
        <mesh position={[0, 1.6, -0.15]} rotation={[-0.15, 0, 0]}><boxGeometry args={[0.12, 3.2, 0.12]} /><meshStandardMaterial color="#475569" /></mesh>
      </group>
      <ZoneLabel text="Registration" y={4.5} />
    </group>
  )
}

export function KidsZoneModel({ position, block }) {
  const colors = ['#38bdf8', '#f472b6', '#fbbf24', '#4ade80']
  const halfW = block.w / 2
  const halfH = block.h / 2

  return (
    <group position={position}>
      {/* 4-Color Interlocking EVA Soft Mat */}
      {[
        [-halfW / 2, -halfH / 2, colors[0]],
        [halfW / 2, -halfH / 2, colors[1]],
        [-halfW / 2, halfH / 2, colors[2]],
        [halfW / 2, halfH / 2, colors[3]],
      ].map(([mx, mz, col], i) => (
        <mesh key={i} position={[mx, 0.08, mz]} receiveShadow>
          <boxGeometry args={[halfW - 0.08, 0.14, halfH - 0.08]} />
          <meshStandardMaterial color={col} roughness={0.8} />
        </mesh>
      ))}

      {/* Mini Ball-Pit Ring */}
      <group position={[-halfW * 0.42, 0.16, 0]}>
        <mesh position={[0, 0.35, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[1.3, 0.25, 12, 24]} />
          <meshStandardMaterial color="#ec4899" />
        </mesh>
        {[[-0.4, 0.2], [0.4, -0.3], [0, 0.4], [-0.3, -0.4], [0.5, 0.3]].map(([bx, bz], i) => (
          <mesh key={i} position={[bx, 0.28, bz]}>
            <sphereGeometry args={[0.22, 10, 10]} />
            <meshStandardMaterial color={colors[i % 4]} />
          </mesh>
        ))}
      </group>

      {/* Mini Playground Slide */}
      <group position={[halfW * 0.4, 0.16, 0]}>
        <mesh position={[0, 1.0, -0.8]} castShadow><boxGeometry args={[1.1, 2.0, 0.9]} /><meshStandardMaterial color="#0284c7" /></mesh>
        <mesh position={[0, 1.0, 0.4]} rotation={[0.68, 0, 0]} castShadow><boxGeometry args={[1.0, 0.14, 2.3]} /><meshStandardMaterial color="#fbbf24" /></mesh>
      </group>
      <ZoneLabel text="Kids Play Zone" y={3.1} />
    </group>
  )
}

export function DanceFloorModel({ position, block }) {
  const cols = 4
  const rows = 4
  const tileW = block.w / cols
  const tileH = block.h / rows

  return (
    <group position={position}>
      {Array.from({ length: rows }).map((_, r) =>
        Array.from({ length: cols }).map((__, c) => {
          const isEven = (r + c) % 2 === 0
          const tx = (c + 0.5) * tileW - block.w / 2
          const tz = (r + 0.5) * tileH - block.h / 2
          return (
            <mesh key={`${r}-${c}`} position={[tx, 0.05, tz]} receiveShadow>
              <boxGeometry args={[tileW - 0.08, 0.08, tileH - 0.08]} />
              <meshStandardMaterial color={isEven ? '#f3e8ff' : '#a855f7'} roughness={0.2} metalness={0.15} />
            </mesh>
          )
        })
      )}
      <ZoneLabel text="Dance Floor" y={1.2} />
    </group>
  )
}

export function EntranceModel({ position, block, palette }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.03, 0]} receiveShadow>
        <boxGeometry args={[block.w, 0.05, block.h]} />
        <meshStandardMaterial color={palette.runner} roughness={0.8} />
      </mesh>
      {/* Dual Arch Columns + Overhead Sign */}
      <mesh position={[-block.w / 2 + 0.35, 3.6, 0]} castShadow><cylinderGeometry args={[0.25, 0.34, 7.2, 14]} /><meshStandardMaterial color={palette.primary} /></mesh>
      <mesh position={[block.w / 2 - 0.35, 3.6, 0]} castShadow><cylinderGeometry args={[0.25, 0.34, 7.2, 14]} /><meshStandardMaterial color={palette.primary} /></mesh>
      <RoundedBox args={[block.w, 0.55, 0.55]} radius={0.1} position={[0, 7.2, 0]} castShadow>
        <meshStandardMaterial color={palette.primary} />
      </RoundedBox>
      {/* Velvet Rope Stanchions */}
      {[-block.w / 2 + 0.35, block.w / 2 - 0.35].map((sx, i) => (
        <mesh key={i} position={[sx, 1.4, block.h * 0.42]} castShadow>
          <cylinderGeometry args={[0.08, 0.22, 2.8, 10]} />
          <meshStandardMaterial color="#f59e0b" metalness={0.7} roughness={0.25} />
        </mesh>
      ))}
      <ZoneLabel text="Entrance" y={8.1} />
    </group>
  )
}

export function ZoneModel({ position, block, palette }) {
  const name = block.name
  if (name === 'Food') return <FoodCounterModel position={position} block={block} palette={palette} />
  if (name === 'Photo') return <PhotoBoothModel position={position} block={block} />
  if (name === 'DJ Booth') return <DJBoothModel position={position} block={block} />
  if (name === 'Pooja Area') return <PoojaModel position={position} block={block} />
  if (name === 'Cake / Gift') return <CakeGiftModel position={position} block={block} palette={palette} />
  if (name === 'Dance Floor') return <DanceFloorModel position={position} block={block} />
  if (name === 'Entrance') return <EntranceModel position={position} block={block} palette={palette} />
  if (name === 'Registration') return <RegistrationModel position={position} block={block} palette={palette} />
  if (name === 'Kids Zone') return <KidsZoneModel position={position} block={block} />

  return (
    <group position={position}>
      <RoundedBox args={[block.w, 2.6, block.h]} radius={0.08} position={[0, 1.3, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={block.color || palette.primary} roughness={0.55} />
      </RoundedBox>
      <ZoneLabel text={name} y={3.4} />
    </group>
  )
}
