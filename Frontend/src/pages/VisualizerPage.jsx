import LayoutCanvas from '../components/LayoutCanvas'

export default function VisualizerPage({
  venue, setVenue, seating, setSeating, guests, theme, onLayoutChange,
}) {
  return (
    <section className="glass-panel">
      <LayoutCanvas
        venue={venue}
        seating={seating}
        setSeating={setSeating}
        setVenue={setVenue}
        guests={guests}
        theme={theme}
        onLayoutChange={onLayoutChange}
      />
    </section>
  )
}
