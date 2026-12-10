import ZoneCalculator from '../components/ZoneCalculator'
import SeatingSimulator from '../components/SeatingSimulator'

export default function SpaceSeatingPage({ venue, guests, ecosystem }) {
  return (
    <div className="grid-2">
      <section className="glass-panel">
        <ZoneCalculator venue={venue} liveEcosystem={ecosystem} />
      </section>
      <section className="glass-panel">
        <SeatingSimulator venue={venue} guests={guests} />
      </section>
    </div>
  )
}
