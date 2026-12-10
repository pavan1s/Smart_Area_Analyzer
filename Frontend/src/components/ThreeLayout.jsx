import { Canvas, useThree } from '@react-three/fiber'
import { OrbitControls, ContactShadows } from '@react-three/drei'
import { memo, useEffect, useMemo, useState } from 'react'
import { getThemePalette } from './three/themePalettes'
import { BanquetChair } from './three/ChairModel'
import { RoundBanquetTable, DiningBanquetTable } from './three/TableModels'
import { StageModel } from './three/StageModels'
import { ZoneModel } from './three/ZoneModels'
import { RoomEnvironment, ROOM_WALL_H } from './three/RoomEnvironment'

function CameraRig({ preset, venue }) {
  const { camera } = useThree()
  const span = Math.max(venue.width || 30, venue.length || 40)

  useEffect(() => {
    if (preset === 'top') {
      camera.position.set(0, span * 1.45, 0.01)
    } else if (preset === 'stage') {
      camera.position.set(0, span * 0.36, span * 0.85)
    } else {
      camera.position.set(span * 0.85, span * 0.85, span * 0.95)
    }
    camera.lookAt(0, 0, 0)
  }, [preset, span, camera])

  return null
}

function Block3D({ block, venue, palette }) {
  const x = block.x + block.w / 2 - venue.width / 2
  const z = block.y + block.h / 2 - venue.length / 2

  if (block.type === 'stage') {
    return <StageModel position={[x, 0, z]} block={block} palette={palette} />
  }

  if (block.type === 'aisle') {
    return (
      <mesh position={[x, 0.025, z]} receiveShadow>
        <boxGeometry args={[block.w, 0.04, block.h]} />
        <meshStandardMaterial color={palette.runner} opacity={0.88} transparent />
      </mesh>
    )
  }

  if (block.type === 'obstacle') {
    return (
      <mesh position={[x, ROOM_WALL_H / 2, z]} castShadow receiveShadow>
        <boxGeometry args={[block.w, ROOM_WALL_H, block.h]} />
        <meshStandardMaterial color="#64748b" roughness={0.8} />
      </mesh>
    )
  }

  if (block.type === 'zone') {
    return <ZoneModel position={[x, 0, z]} block={block} palette={palette} />
  }

  const isRound = block.name.includes('Round') || block.name.includes('Cocktail')
  if (isRound) {
    return <RoundBanquetTable position={[x, 0, z]} block={block} palette={palette} />
  }

  if (block.seats === 1 && block.w <= 2.5 && block.h <= 2.5) {
    const rotRad = ((block.rotation || 0) * Math.PI) / 180 + Math.PI
    return <BanquetChair position={[x, 0, z]} rotationY={rotRad} palette={palette} />
  }

  return <DiningBanquetTable position={[x, 0, z]} block={block} palette={palette} />
}

const ThreeLayout = memo(function ThreeLayout({ layout, venue, theme = 'Birthday' }) {
  const [preset, setPreset] = useState('iso')
  const [showDrapes, setShowDrapes] = useState(false)
  const palette = useMemo(() => getThemePalette(theme), [theme])

  if (!layout || !layout.blocks) {
    return (
      <div style={{ height: '480px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-input)', borderRadius: 12, border: '1px solid var(--border)' }}>
        <p className="muted">Loading 3D Venue...</p>
      </div>
    )
  }

  const camDistance = Math.max(venue.width, venue.length) * 1.15

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div className="studio-bar">
        <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
          <button type="button" className={`chip ${preset === 'iso' ? 'active' : ''}`} onClick={() => setPreset('iso')}>Isometric</button>
          <button type="button" className={`chip ${preset === 'top' ? 'active' : ''}`} onClick={() => setPreset('top')}>Top-Down</button>
          <button type="button" className={`chip ${preset === 'stage' ? 'active' : ''}`} onClick={() => setPreset('stage')}>Stage View</button>
        </div>

        <button
          type="button"
          className={`chip ${showDrapes ? 'active' : ''}`}
          style={{ marginLeft: 'auto' }}
          onClick={() => setShowDrapes(v => !v)}
        >
          {showDrapes ? 'Hide Drapes' : 'Show Drapes'}
        </button>
      </div>

      <div id="three-canvas-container" style={{ width: '100%', height: '460px', background: '#e2e8f0', borderRadius: 12, overflow: 'hidden', border: '1px solid var(--border)' }}>
        <Canvas shadows dpr={[1, 1.5]} gl={{ preserveDrawingBuffer: true, antialias: true, powerPreference: 'high-performance' }} camera={{ position: [camDistance, camDistance, camDistance], fov: 46 }}>
          <color attach="background" args={['#e2e8f0']} />

          {/* Studio 3-Point + Hemisphere Lighting */}
          <hemisphereLight args={['#ffffff', '#cbd5e1', 0.8]} />
          <directionalLight
            position={[30, 50, 30]}
            intensity={1.3}
            castShadow
            shadow-mapSize={[1024, 1024]}
            shadow-bias={-0.0005}
          />
          <directionalLight position={[-25, 25, -20]} intensity={0.45} color="#e0f2fe" />

          <CameraRig preset={preset} venue={venue} />
          <RoomEnvironment venue={venue} theme={theme} palette={palette} showDrapes={showDrapes} />

          {layout.blocks.map((block, i) => (
            <Block3D key={block.id || i} block={block} venue={venue} palette={palette} />
          ))}

          <ContactShadows frames={1} resolution={256} position={[0, 0.02, 0]} opacity={0.28} scale={Math.max(venue.width, venue.length) * 1.4} blur={2.2} />
          <OrbitControls target={[0, 0, 0]} maxPolarAngle={Math.PI / 2 - 0.05} minDistance={8} maxDistance={160} enableDamping dampingFactor={0.08} />
        </Canvas>
      </div>
    </div>
  )
})

export default ThreeLayout
