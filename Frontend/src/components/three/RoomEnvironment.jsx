import { useMemo } from 'react'
import { Grid } from '@react-three/drei'

export const ROOM_WALL_H = 9.0

export function RoomEnvironment({ venue, theme, palette, showDrapes }) {
  const w = venue.width
  const l = venue.length

  const lightPositions = useMemo(() => {
    const pts = []
    const count = 7
    for (let i = 0; i < count; i++) {
      const t = -0.45 + (i / (count - 1)) * 0.9
      pts.push([t * w, ROOM_WALL_H - 0.35, -l / 2 + 0.4])
      pts.push([t * w, ROOM_WALL_H - 0.35, l / 2 - 0.4])
    }
    return pts
  }, [w, l])

  const corners = [
    [-w / 2 + 0.55, 0, -l / 2 + 0.55],
    [w / 2 - 0.55, 0, -l / 2 + 0.55],
    [-w / 2 + 0.55, 0, l / 2 - 0.55],
    [w / 2 - 0.55, 0, l / 2 - 0.55],
  ]

  return (
    <group>
      {/* Floor at y = 0 */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[w, l]} />
        <meshStandardMaterial color={palette.floor} roughness={0.85} />
      </mesh>

      <Grid
        position={[0, 0.01, 0]}
        args={[w, l]}
        cellSize={2}
        cellThickness={0.5}
        cellColor="#cbd5e1"
        sectionSize={10}
        sectionThickness={1}
        sectionColor="#94a3b8"
        fadeDistance={140}
      />

      {/* Perimeter Walls (Back, Left, Right) from y = 0 to ROOM_WALL_H */}
      <mesh position={[0, ROOM_WALL_H / 2, -l / 2]} receiveShadow castShadow>
        <boxGeometry args={[w, ROOM_WALL_H, 0.35]} />
        <meshStandardMaterial color={palette.wall} transparent opacity={0.6} />
      </mesh>
      <mesh position={[-w / 2, ROOM_WALL_H / 2, 0]} receiveShadow castShadow>
        <boxGeometry args={[0.35, ROOM_WALL_H, l]} />
        <meshStandardMaterial color={palette.wall} transparent opacity={0.42} />
      </mesh>
      <mesh position={[w / 2, ROOM_WALL_H / 2, 0]} receiveShadow castShadow>
        <boxGeometry args={[0.35, ROOM_WALL_H, l]} />
        <meshStandardMaterial color={palette.wall} transparent opacity={0.42} />
      </mesh>

      {/* Corner Columns (y = 0 to ROOM_WALL_H) */}
      {corners.map(([cx, , cz], i) => (
        <group key={`pillar-${i}`} position={[cx, 0, cz]}>
          <mesh position={[0, ROOM_WALL_H / 2, 0]} castShadow>
            <cylinderGeometry args={[0.35, 0.45, ROOM_WALL_H, 16]} />
            <meshStandardMaterial color={palette.primary} roughness={0.5} />
          </mesh>
          {theme === 'Birthday' && (
            <group position={[0, ROOM_WALL_H + 0.3, 0]}>
              <mesh position={[0, 0.35, 0]}><sphereGeometry args={[0.42, 12, 12]} /><meshStandardMaterial color={palette.secondary} /></mesh>
              <mesh position={[0.38, 0.1, 0]}><sphereGeometry args={[0.32, 12, 12]} /><meshStandardMaterial color={palette.accent} /></mesh>
              <mesh position={[-0.38, 0.1, 0]}><sphereGeometry args={[0.32, 12, 12]} /><meshStandardMaterial color={palette.primary} /></mesh>
            </group>
          )}
        </group>
      ))}

      {/* String Lights anchored at ROOM_WALL_H */}
      {lightPositions.map((pos, i) => (
        <mesh key={`light-${i}`} position={pos}>
          <sphereGeometry args={[0.2, 10, 10]} />
          <meshStandardMaterial color={palette.light} emissive={palette.light} emissiveIntensity={1.5} />
        </mesh>
      ))}

      {/* Optional Ceiling Drapes at ROOM_WALL_H */}
      {showDrapes && (
        <group position={[0, ROOM_WALL_H, 0]}>
          {[-0.3, 0, 0.3].map((frac, idx) => (
            <mesh key={idx} position={[0, -0.15, frac * l]}>
              <boxGeometry args={[w - 0.6, 0.08, l * 0.22]} />
              <meshStandardMaterial color={palette.accent} transparent opacity={0.55} />
            </mesh>
          ))}
        </group>
      )}
    </group>
  )
}
