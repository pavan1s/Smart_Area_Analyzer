import { RoundedBox } from '@react-three/drei'

function FloralUrn({ position, palette }) {
  return (
    <group position={position}>
      {/* Pedestal Column */}
      <mesh position={[0, 0.7, 0]} castShadow>
        <cylinderGeometry args={[0.32, 0.4, 1.4, 14]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.4} />
      </mesh>
      {/* Gold Urn Bowl */}
      <mesh position={[0, 1.55, 0]} castShadow>
        <cylinderGeometry args={[0.45, 0.24, 0.45, 16]} />
        <meshStandardMaterial color="#f59e0b" metalness={0.65} roughness={0.25} />
      </mesh>
      {/* Lush Multi-Sphere Floral Crown */}
      <mesh position={[0, 2.0, 0]} castShadow>
        <sphereGeometry args={[0.48, 14, 14]} />
        <meshStandardMaterial color={palette.primary} roughness={0.65} />
      </mesh>
      <mesh position={[0.28, 1.85, 0.2]} castShadow>
        <sphereGeometry args={[0.28, 12, 12]} />
        <meshStandardMaterial color={palette.secondary} roughness={0.6} />
      </mesh>
      <mesh position={[-0.28, 1.85, -0.15]} castShadow>
        <sphereGeometry args={[0.28, 12, 12]} />
        <meshStandardMaterial color={palette.accent} roughness={0.6} />
      </mesh>
    </group>
  )
}

export function StageModel({ position, block, palette }) {
  const isMandap = block.name.includes('Mandap')
  const deckH = 2.0

  return (
    <group position={position}>
      {/* Grounded Stage Platform */}
      <mesh position={[0, deckH / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[block.w, deckH, block.h]} />
        <meshStandardMaterial color={isMandap ? '#78350f' : '#1e1b4b'} roughness={0.6} />
      </mesh>

      {/* Glowing LED Fascia Strip & Gold Trim */}
      <mesh position={[0, deckH - 0.14, block.h / 2 + 0.02]}>
        <boxGeometry args={[block.w, 0.14, 0.06]} />
        <meshStandardMaterial color={palette.secondary} emissive={palette.secondary} emissiveIntensity={0.6} metalness={0.5} />
      </mesh>
      <mesh position={[0, 0.12, block.h / 2 + 0.02]}>
        <boxGeometry args={[block.w, 0.18, 0.06]} />
        <meshStandardMaterial color={palette.primary} roughness={0.5} />
      </mesh>

      {/* Top Velvet Carpet */}
      <mesh position={[0, deckH + 0.03, 0]} receiveShadow>
        <boxGeometry args={[block.w - 0.35, 0.06, block.h - 0.35]} />
        <meshStandardMaterial color={palette.runner} roughness={0.85} />
      </mesh>

      {/* 2-Tier Front Steps with Gold Edge Nosing */}
      <group position={[0, 0, block.h / 2]}>
        <mesh position={[0, 0.45, 0.78]} castShadow receiveShadow>
          <boxGeometry args={[Math.min(7, block.w * 0.38), 0.9, 0.9]} />
          <meshStandardMaterial color={palette.primary} />
        </mesh>
        <mesh position={[0, 0.9, 0.78]}>
          <boxGeometry args={[Math.min(7, block.w * 0.38), 0.06, 0.92]} />
          <meshStandardMaterial color="#fbbf24" metalness={0.6} />
        </mesh>
        <mesh position={[0, 0.95, 0.25]} castShadow>
          <boxGeometry args={[Math.min(7, block.w * 0.38), 1.9, 0.5]} />
          <meshStandardMaterial color={palette.primary} />
        </mesh>
      </group>

      {isMandap ? (
        <group position={[0, deckH, 0]}>
          {/* 4 Carved Mandap Pillars + Floral Capitals */}
          {[
            [-block.w * 0.38, -block.h * 0.35],
            [block.w * 0.38, -block.h * 0.35],
            [-block.w * 0.38, block.h * 0.35],
            [block.w * 0.38, block.h * 0.35],
          ].map(([px, pz], idx) => (
            <group key={idx} position={[px, 0, pz]}>
              <mesh position={[0, 0.25, 0]}><boxGeometry args={[1.0, 0.5, 1.0]} /><meshStandardMaterial color="#b45309" /></mesh>
              <mesh position={[0, 2.8, 0]} castShadow><cylinderGeometry args={[0.24, 0.32, 5.2, 16]} /><meshStandardMaterial color="#d97706" metalness={0.45} roughness={0.35} /></mesh>
              <mesh position={[0, 5.15, 0]}><sphereGeometry args={[0.48, 12, 12]} /><meshStandardMaterial color="#f97316" /></mesh>
              {/* Corner Brass Kalash */}
              <mesh position={[0, 0.65, 0.45]}><cylinderGeometry args={[0.14, 0.2, 0.35, 12]} /><meshStandardMaterial color="#fbbf24" metalness={0.75} /></mesh>
            </group>
          ))}

          {/* Hanging Marigold Toran Garland Beads across front beam */}
          {[-0.28, -0.18, -0.09, 0, 0.09, 0.18, 0.28].map((f, idx) => (
            <mesh key={idx} position={[f * block.w, 5.18 - Math.abs(f) * 0.8, block.h * 0.35]}>
              <sphereGeometry args={[0.22, 10, 10]} />
              <meshStandardMaterial color={idx % 2 === 0 ? '#f59e0b' : '#f97316'} />
            </mesh>
          ))}

          {/* Tiered Canopy Roof + Center Chandelier */}
          <RoundedBox args={[block.w * 0.88, 0.32, block.h * 0.84]} radius={0.08} position={[0, 5.55, 0]} castShadow>
            <meshStandardMaterial color="#fef08a" roughness={0.5} />
          </RoundedBox>
          <RoundedBox args={[block.w * 0.62, 0.38, block.h * 0.58]} radius={0.08} position={[0, 5.9, 0]} castShadow>
            <meshStandardMaterial color="#f59e0b" roughness={0.45} />
          </RoundedBox>
          <mesh position={[0, 4.75, 0]}>
            <cylinderGeometry args={[0.45, 0.25, 0.7, 12]} />
            <meshStandardMaterial color="#fde047" emissive="#fbbf24" emissiveIntensity={1.2} />
          </mesh>

          {/* Dual Ceremonial Chairs + Sacred Havan Altar */}
          {[-1.4, 1.4].map((cx, i) => (
            <group key={i} position={[cx, 0, -block.h * 0.18]}>
              <mesh position={[0, 0.8, 0]} castShadow><boxGeometry args={[1.4, 1.6, 1.3]} /><meshStandardMaterial color="#fff1f2" /></mesh>
              <mesh position={[0, 2.0, -0.55]} castShadow><boxGeometry args={[1.4, 2.2, 0.22]} /><meshStandardMaterial color="#be185d" /></mesh>
            </group>
          ))}
          <mesh position={[0, 0.32, 0.5]} castShadow><boxGeometry args={[1.7, 0.64, 1.7]} /><meshStandardMaterial color="#92400e" /></mesh>
          <mesh position={[0, 0.74, 0.5]}>
            <coneGeometry args={[0.35, 0.52, 10]} />
            <meshStandardMaterial color="#f97316" emissive="#ea580c" emissiveIntensity={1.6} />
          </mesh>
        </group>
      ) : (
        <group position={[0, deckH, 0]}>
          {/* Main Decorative Backdrop Frame + Fluted Side Panels */}
          <RoundedBox args={[block.w * 0.86, 5.5, 0.32]} radius={0.08} position={[0, 2.75, -block.h / 2 + 0.35]} castShadow>
            <meshStandardMaterial color={palette.primary} roughness={0.5} />
          </RoundedBox>
          {/* Center Illuminated Feature Screen */}
          <RoundedBox args={[block.w * 0.54, 3.8, 0.1]} radius={0.06} position={[0, 2.75, -block.h / 2 + 0.54]}>
            <meshStandardMaterial color={palette.accent} emissive={palette.accent} emissiveIntensity={0.25} />
          </RoundedBox>
          {/* Fluted Vertical Accent Pillars flanking Center Screen */}
          {[-0.34, -0.3, 0.3, 0.34].map((f, idx) => (
            <mesh key={idx} position={[f * block.w, 2.75, -block.h / 2 + 0.55]} castShadow>
              <cylinderGeometry args={[0.14, 0.14, 4.8, 10]} />
              <meshStandardMaterial color={palette.secondary} metalness={0.45} roughness={0.35} />
            </mesh>
          ))}

          {/* Overhead Lighting Truss Gantry + 6 Stage Spotlights */}
          <mesh position={[0, 5.65, -block.h / 2 + 0.6]}>
            <boxGeometry args={[block.w * 0.9, 0.26, 0.26]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.7} roughness={0.25} />
          </mesh>
          {[-0.36, -0.22, -0.08, 0.08, 0.22, 0.36].map((f, idx) => (
            <mesh key={idx} position={[f * block.w, 5.42, -block.h / 2 + 0.72]} rotation={[0.35, 0, 0]}>
              <cylinderGeometry args={[0.14, 0.22, 0.34, 10]} />
              <meshStandardMaterial color="#fde047" emissive="#fde047" emissiveIntensity={1.6} />
            </mesh>
          ))}

          {/* Decorative Floral Urn Stands at Front Corners */}
          <FloralUrn position={[-block.w * 0.42, 0, block.h * 0.32]} palette={palette} />
          <FloralUrn position={[block.w * 0.42, 0, block.h * 0.32]} palette={palette} />

          {/* Dual Line-Array Speaker Stacks */}
          {[-block.w * 0.43, block.w * 0.43].map((sx, idx) => (
            <group key={idx} position={[sx, 0, -block.h * 0.15]}>
              <mesh position={[0, 1.5, 0]} castShadow><boxGeometry args={[1.25, 3.0, 1.2]} /><meshStandardMaterial color="#0f172a" roughness={0.6} /></mesh>
              <mesh position={[0, 2.15, 0.62]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.38, 0.38, 0.05, 16]} /><meshStandardMaterial color="#475569" /></mesh>
              <mesh position={[0, 1.15, 0.62]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.42, 0.42, 0.05, 16]} /><meshStandardMaterial color="#475569" /></mesh>
            </group>
          ))}

          {/* Angled Lectern Podium + Dual Floor Monitor Wedges */}
          <group position={[0, 0, block.h * 0.22]}>
            <mesh position={[0, 1.65, 0]} castShadow><boxGeometry args={[1.15, 3.3, 0.8]} /><meshStandardMaterial color="#334155" /></mesh>
            <mesh position={[0, 3.35, 0.05]} rotation={[0.25, 0, 0]}><boxGeometry args={[1.38, 0.1, 0.98]} /><meshStandardMaterial color="#1e293b" /></mesh>
            <mesh position={[0.2, 3.6, 0.1]}><cylinderGeometry args={[0.02, 0.02, 0.5, 6]} /><meshStandardMaterial color="#94a3b8" /></mesh>
          </group>
          {[-2.2, 2.2].map((mx, i) => (
            <mesh key={i} position={[mx, 0.25, block.h * 0.38]} rotation={[-0.45, 0, 0]} castShadow>
              <boxGeometry args={[1.1, 0.45, 0.7]} />
              <meshStandardMaterial color="#1e293b" />
            </mesh>
          ))}
        </group>
      )}
    </group>
  )
}
