import BudgetDistributor from '../components/BudgetDistributor'
import DecorationList from '../components/DecorationList'
import DecorationGallery from '../components/DecorationGallery'
import { formatINR } from '../utils/formatCurrency'

export default function BudgetDecorPage({ venue, theme, budget, guests, ecosystem, layoutSnapshot }) {
  const budgetSync = ecosystem?.budget_sync

  return (
    <>
      {budgetSync && (
        <section className="glass-panel" style={{ padding: '16px 22px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <div>
              <div className="kpi-label">Live Budget Health (From Active 2D/3D Plan)</div>
              <div style={{ fontSize: '1.05rem', fontWeight: 700, marginTop: 4 }}>
                Estimated Total: {formatINR(budgetSync.committed_total)}{' '}
                <span className="muted" style={{ fontWeight: 400 }}>/ Planned: {formatINR(budgetSync.planned_budget)}</span>
              </div>
            </div>
            <span className={`badge ${budgetSync.within_budget ? 'ok' : 'bad'}`}>
              {budgetSync.within_budget
                ? `Within Budget (+${formatINR(budgetSync.variance)} buffer)`
                : `Over Budget by ${formatINR(Math.abs(budgetSync.variance))}`}
            </span>
          </div>
        </section>
      )}

      <div className="grid-2">
        <section className="glass-panel">
          <BudgetDistributor
            budget={budget}
            syncedAmounts={budgetSync?.amounts}
            syncedSplit={budgetSync?.suggested_split}
          />
        </section>
        <section className="glass-panel">
          <DecorationList
            venue={venue}
            theme={theme}
            guests={guests}
            blocks={layoutSnapshot?.blocks || []}
          />
        </section>
      </div>

      <section className="glass-panel">
        <DecorationGallery venue={venue} theme={theme} guests={guests} />
      </section>
    </>
  )
}
