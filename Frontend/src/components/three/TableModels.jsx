import { memo } from 'react'
import { BanquetChair } from './ChairModel'

function LuxuryCenterpiece({ position, palette }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.25, 0]}>
        <cylinderGeometry args={[0.18, 0.12, 0.5, 10]} />
        <meshStandardMaterial color="#f59e0b" metalness={0.6} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0.62, 0]}>
        <sphereGeometry args={[0.28, 10, 10]} />
        <meshStandardMaterial color={palette.primary} roughness={0.65} />
      </mesh>
      <mesh position={[0.22, 0.54, 0.14]}>
        <sphereGeometry args={[0.16, 8, 8]} />
        <meshStandardMaterial color={palette.secondary} roughness={0.6} />
      </mesh>
      <mesh position={[-0.22, 0.54, -0.14]}>
        <sphereGeometry args={[0.16, 8, 8]} />
        <meshStandardMaterial color={palette.accent} roughness={0.6} />
      </mesh>
    </group>
  )
}

export const RoundBanquetTable = memo(function RoundBanquetTable({ position, block, palette }) {
  const r = Math.min(block.w, block.h) / 2
  const seatCount = block.seats || 8
  const isCocktail = block.name.includes('Cocktail')
  const tableH = isCocktail ? 3.5 : 2.5

  return (
    <group position={position}>
      {/* Draped Tablecloth Skirt touching y = 0 */}
      <mesh position={[0, tableH / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[r * 0.92, isCocktail ? r * 0.45 : r * 0.98, tableH, 24]} />
        <meshStandardMaterial color={palette.cloth} roughness={0.75} />
      </mesh>

      {isCocktail && (
        <mesh position={[0, tableH * 0.52, 0]}>
          <cylinderGeometry args={[r * 0.5, r * 0.5, 0.26, 18]} />
          <meshStandardMaterial color={palette.primary} roughness={0.4} />
        </mesh>
      )}

      {/* Tabletop Rim & Accent Overlay */}
      <mesh position={[0, tableH + 0.04, 0]} receiveShadow>
        <cylinderGeometry args={[r, r, 0.1, 24]} />
        <meshStandardMaterial color={palette.cloth} roughness={0.45} />
      </mesh>
      <mesh position={[0, tableH + 0.095, 0]}>
        <cylinderGeometry args={[r * 0.48, r * 0.48, 0.02, 20]} />
        <meshStandardMaterial color={palette.primary} roughness={0.5} />
      </mesh>

      {/* Place Settings (1 sleek layered plate per seat) */}
      {!isCocktail && Array.from({ length: seatCount }).map((_, idx) => {
        const ang = (idx / seatCount) * Math.PI * 2
        const pr = r * 0.74
        return (
          <mesh key={`p-${idx}`} position={[Math.cos(ang) * pr, tableH + 0.11, Math.sin(ang) * pr]}>
            <cylinderGeometry args={[0.3, 0.26, 0.03, 10]} />
            <meshStandardMaterial color="#ffffff" roughness={0.2} />
          </mesh>
        )
      })}

      <LuxuryCenterpiece position={[0, tableH + 0.1, 0]} palette={palette} />

      {!isCocktail && Array.from({ length: seatCount }).map((_, idx) => {
        const angle = (idx / seatCount) * Math.PI * 2
        const cr = r + 0.52
        return (
          <BanquetChair
            key={idx}
            position={[Math.cos(angle) * cr, 0, Math.sin(angle) * cr]}
            rotationY={-angle - Math.PI / 2}
            palette={palette}
          />
        )
      })}
    </group>
  )
})

export const DiningBanquetTable = memo(function DiningBanquetTable({ position, block, palette }) {
  const halfChairs = Math.max(1, Math.floor((block.seats || 6) / 2))
  const isVertical = block.h > block.w
  const tableH = 2.5

  return (
    <group position={position}>
      <mesh position={[0, tableH / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[block.w * 0.94, tableH, block.h * 0.92]} />
        <meshStandardMaterial color={palette.cloth} roughness={0.75} />
      </mesh>
      <mesh position={[0, tableH + 0.04, 0]} receiveShadow>
        <boxGeometry args={[block.w, 0.1, block.h]} />
        <meshStandardMaterial color={palette.cloth} roughness={0.45} />
      </mesh>
      <mesh position={[0, tableH + 0.095, 0]}>
        <boxGeometry args={[isVertical ? block.w * 0.34 : block.w * 0.94, 0.02, isVertical ? block.h * 0.94 : block.h * 0.34]} />
        <meshStandardMaterial color={palette.primary} roughness={0.5} />
      </mesh>

      <LuxuryCenterpiece position={[0, tableH + 0.1, 0]} palette={palette} />

      {Array.from({ length: halfChairs }).map((_, idx) => {
        const span = isVertical ? block.h : block.w
        const offset = ((idx + 0.5) / halfChairs - 0.5) * (span * 0.78)
        if (isVertical) {
          return (
            <group key={idx}>
              <BanquetChair position={[block.w / 2 + 0.55, 0, offset]} rotationY={-Math.PI / 2} palette={palette} />
              <BanquetChair position={[-block.w / 2 - 0.55, 0, offset]} rotationY={Math.PI / 2} palette={palette} />
            </group>
          )
        }
        return (
          <group key={idx}>
            <BanquetChair position={[offset, 0, block.h / 2 + 0.55]} rotationY={Math.PI} palette={palette} />
            <BanquetChair position={[offset, 0, -block.h / 2 - 0.55]} rotationY={0} palette={palette} />
          </group>
        )
      })}
    </group>
  )
})
