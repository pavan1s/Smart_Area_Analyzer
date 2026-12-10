import SavedEvents from '../components/SavedEvents'

export default function SavedEventsPage({ user, venue, theme, seating, budget, guests, layoutSnapshot, onLoad }) {
  return (
    <section className="glass-panel">
      <SavedEvents
        user={user}
        venue={venue}
        theme={theme}
        seating={seating}
        budget={budget}
        guests={guests}
        layout={layoutSnapshot?.blocks}
        onLoad={onLoad}
      />
    </section>
  )
}
