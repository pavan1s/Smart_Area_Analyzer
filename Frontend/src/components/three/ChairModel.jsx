import { memo } from 'react'

/**
 * Optimized Designer Chiavari Banquet Chair (1 unit = 1 ft)
 * Seat @ 1.5 ft, Backrest top @ 3.05 ft
 */
export const BanquetChair = memo(function BanquetChair({ position, rotationY = 0, palette }) {
  const legOffsets = [
    [-0.45, 0.72, -0.45],
    [0.45, 0.72, -0.45],
    [-0.45, 0.72, 0.45],
    [0.45, 0.72, 0.45],
  ]

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* 4 Tapered Frame Legs grounded at y = 0 */}
      {legOffsets.map((pos, idx) => (
        <mesh key={idx} position={pos}>
          <cylinderGeometry args={[0.04, 0.03, 1.44, 6]} />
          <meshStandardMaterial color={palette.chair} metalness={0.25} roughness={0.35} />
        </mesh>
      ))}

      {/* Seat Frame & Plush Cushion */}
      <mesh position={[0, 1.47, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.12, 0.1, 1.12]} />
        <meshStandardMaterial color={palette.chair} roughness={0.4} />
      </mesh>
      <mesh position={[0, 1.56, 0]}>
        <boxGeometry args={[1.02, 0.12, 1.02]} />
        <meshStandardMaterial color={palette.cushion} roughness={0.75} />
      </mesh>

      {/* Backrest Frame + Top Rail + Ribbon Sash */}
      <mesh position={[-0.45, 2.26, -0.47]}>
        <cylinderGeometry args={[0.04, 0.04, 1.56, 6]} />
        <meshStandardMaterial color={palette.chair} metalness={0.25} roughness={0.35} />
      </mesh>
      <mesh position={[0.45, 2.26, -0.47]}>
        <cylinderGeometry args={[0.04, 0.04, 1.56, 6]} />
        <meshStandardMaterial color={palette.chair} metalness={0.25} roughness={0.35} />
      </mesh>
      <mesh position={[0, 3.0, -0.47]}>
        <boxGeometry args={[1.0, 0.14, 0.08]} />
        <meshStandardMaterial color={palette.chair} metalness={0.25} roughness={0.35} />
      </mesh>
      <mesh position={[0, 2.52, -0.47]} castShadow>
        <boxGeometry args={[0.96, 0.34, 0.09]} />
        <meshStandardMaterial color={palette.primary} roughness={0.45} />
      </mesh>
    </group>
  )
})
