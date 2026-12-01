import { lazy, Suspense, useState, type FormEvent, type ReactNode } from 'react'
import {
  AlertCircle,
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Banknote,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronUp,
  CircleHelp,
  FileCheck2,
  FileText,
  Info,
  Landmark,
  LockKeyhole,
  RefreshCw,
  Search,
  ShieldCheck,
  WalletCards,
} from 'lucide-react'
import { useRejectedCheques } from './api/useRejectedCheques'
import { useBcraDebts } from './api/useBcraDebts'
import type { BcraDebtEntity } from './api/bcra'
import { ManualChequeLookup } from './components/ManualChequeLookup'
import { RejectedChequesSection } from './components/RejectedChequesSection'
import { SortableHeader } from './components/SortableHeader'
import { nextSortState, sortRows, type SortState, type SortValue } from './data/tableSorting'
import {
  bcraDebtAmountToPesos,
  formatBcraDebtAmount,
  formatCuil,
  formatDate,
  formatMoney,
  formatPeriod,
  isValidCuil,
  situationDescription,
} from './data/reportUtils'
import './App.css'

const TrendChart = lazy(() => import('./TrendChart'))

function SituationPill({ situation }: { situation: number }) {
  return (
    <span className={`situation-pill ${situation === 1 ? 'situation-normal' : 'situation-watch'}`}>
      {situation !== 1 && <AlertCircle aria-hidden="true" size={11} />}
      {situation}
    </span>
  )
}

type CurrentDebtSortKey = 'entity' | 'situation' | 'amount' | 'situationDate' | 'overdueDays' | 'observations'
type SituationSortKey = 'situation' | 'description' | 'amount'
type HistoricalDebtSortKey = 'period' | 'entity' | 'situation' | 'amount' | 'observations'
type HistoricalDebtRow = { period: string; entity: BcraDebtEntity }

function currentDebtSortValue(entity: BcraDebtEntity, key: CurrentDebtSortKey): SortValue {
  switch (key) {
    case 'entity': return entity.entidad
    case 'situation': return entity.situacion
    case 'amount': return bcraDebtAmountToPesos(entity.monto)
    case 'situationDate': return entity.fechaSit1
    case 'overdueDays': return entity.diasAtrasoPago
    case 'observations': return getObservationText(entity)
  }
}

function situationSortValue(
  row: { situation: number; total: number },
  key: SituationSortKey,
): SortValue {
  switch (key) {
    case 'situation': return row.situation
    case 'description': return situationDescription(row.situation)
    case 'amount': return bcraDebtAmountToPesos(row.total)
  }
}

function historicalDebtSortValue(row: HistoricalDebtRow, key: HistoricalDebtSortKey): SortValue {
  switch (key) {
    case 'period': return row.period
    case 'entity': return row.entity.entidad
    case 'situation': return row.entity.situacion
    case 'amount': return bcraDebtAmountToPesos(row.entity.monto)
    case 'observations': return getObservationText(row.entity)
  }
}

function Brand() {
  return (
    <a className="brand" href="/" aria-label="Claro, inicio">
      <span className="brand-mark"><Landmark size={19} strokeWidth={2.2} /></span>
      <span>claro<span className="brand-dot">.</span></span>
    </a>
  )
}

function App() {
  const [digits, setDigits] = useState('')
  const [reportCuil, setReportCuil] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!isValidCuil(digits)) {
      setError(digits.length === 11 ? 'Revisá el número: el dígito verificador no coincide.' : 'Ingresá un CUIL de 11 dígitos.')
      return
    }

    setError('')
    setReportCuil(digits)
  }

  const goHome = () => {
    setReportCuil('')
    setError('')
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <Brand />
          <div className="topbar-right">
            <span className="secure-label"><LockKeyhole size={13} /> Consulta al BCRA</span>
          </div>
        </div>
      </header>

      {reportCuil ? (
        <ReportPage cuil={reportCuil} onBack={goHome} />
      ) : (
        <SearchPage
          digits={digits}
          error={error}
          onChange={(value) => {
            setDigits(value)
            setError('')
          }}
          onSubmit={handleSubmit}
        />
      )}

      <footer className="site-footer">
        <Brand />
        <p>Una lectura clara de la información financiera pública.</p>
        <span>Consultas a servicios oficiales del BCRA</span>
      </footer>
    </div>
  )
}

function SearchPage({
  digits,
  error,
  onChange,
  onSubmit,
}: {
  digits: string
  error: string
  onChange: (value: string) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
}) {
  return (
    <main className="search-page">
      <div className="search-layout">
        <section className="search-copy">
          <div className="eyebrow"><span className="eyebrow-line" /> INFORMACIÓN FINANCIERA, SIN VUELTAS</div>
          <h1>Tu situación financiera,<br /><span>en perspectiva.</span></h1>
          <p className="search-intro">
            Consultá información de la Central de Deudores y cheques rechazados del BCRA.
          </p>

          <form className="lookup-form" onSubmit={onSubmit} noValidate>
            <label htmlFor="cuil">CUIL o CUIT</label>
            <div className={`input-wrap ${error ? 'input-error' : ''}`}>
              <span className="input-icon"><Search size={19} /></span>
              <input
                autoComplete="off"
                id="cuil"
                inputMode="numeric"
                maxLength={13}
                onChange={(event) => onChange(event.target.value.replace(/\D/g, '').slice(0, 11))}
                placeholder="20-12345678-6"
                type="text"
                value={formatCuil(digits)}
              />
              {digits.length === 11 && isValidCuil(digits) && <Check className="input-valid" size={18} />}
            </div>
            {error ? <p className="form-message form-error">{error}</p> : <p className="form-message">Ingresá los 11 dígitos, con o sin guiones.</p>}
            <button className="primary-button lookup-button" type="submit">
              Ver informe <ArrowRight size={17} />
            </button>
          </form>

          <div className="privacy-note"><ShieldCheck size={17} /><span>El CUIT se envía al BCRA para consultar sus servicios.<br />No almacenamos los resultados de la consulta.</span></div>
        </section>

        <aside className="preview-card" aria-label="Fuentes consultadas">
          <div className="preview-orbit orbit-one" />
          <div className="preview-orbit orbit-two" />
          <div className="preview-top">
            <div className="preview-icon"><FileCheck2 size={20} /></div>
            <span className="preview-status"><span /> FUENTES OFICIALES</span>
          </div>
          <div className="preview-title">Información oficial,<br />en un solo informe.</div>
          <p className="preview-description">Consultas a servicios públicos del Banco Central.</p>
          <div className="preview-services">
            <div className="preview-service">
              <span className="preview-service-icon"><WalletCards size={16} /></span>
              <span><strong>Deuda actual</strong><small>Información por entidad</small></span>
            </div>
            <div className="preview-service">
              <span className="preview-service-icon"><CalendarDays size={16} /></span>
              <span><strong>Historial crediticio</strong><small>Períodos informados</small></span>
            </div>
            <div className="preview-service">
              <span className="preview-service-icon"><Banknote size={16} /></span>
              <span><strong>Cheques rechazados</strong><small>Registros de la consulta</small></span>
            </div>
          </div>
          <div className="preview-foot"><ShieldCheck size={14} /> La información se consulta al generar el informe.</div>
        </aside>
      </div>

      <section className="feature-strip">
        <Feature icon={<Landmark size={19} />} title="Fuente oficial" text="Información consultada a servicios públicos del BCRA." />
        <Feature icon={<CalendarDays size={19} />} title="Historial claro" text="Revisá la evolución de los últimos 24 meses." />
        <Feature icon={<LockKeyhole size={19} />} title="Privacidad primero" text="No almacenamos los resultados de la consulta." />
      </section>
    </main>
  )
}

function Feature({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  return (
    <div className="feature-item">
      <span className="feature-icon">{icon}</span>
      <span><strong>{title}</strong><small>{text}</small></span>
    </div>
  )
}

function ReportPage({ cuil, onBack }: { cuil: string; onBack: () => void }) {
  const { currentState, historicalState, retry: retryDebts } = useBcraDebts(cuil)
  const { queryState, cheques, retry } = useRejectedCheques(cuil)
  const currentResults = currentState.status === 'success' ? currentState.response.results : null
  const historicalResults = historicalState.status === 'success' ? historicalState.response.results : null
  const latestPeriod = currentResults?.periodos
    .slice()
    .sort((left, right) => right.periodo.localeCompare(left.periodo))[0] ?? null
  const currentEntities = latestPeriod?.entidades ?? []
  const latestTotal = currentEntities.reduce((total, entity) => total + entity.monto, 0)
  const historicalPeriods = historicalResults
    ? [...historicalResults.periodos].sort((left, right) => right.periodo.localeCompare(left.periodo))
    : []
  const chartData = historicalPeriods.slice(0, 12).reverse().map((period) => ({
    period: formatPeriod(period.periodo),
    total: bcraDebtAmountToPesos(
      period.entidades.reduce((total, entity) => total + entity.monto, 0),
    ),
  }))
  const situationTotalsByValue = currentEntities.reduce((totals, entity) => {
    totals.set(entity.situacion, (totals.get(entity.situacion) ?? 0) + entity.monto)
    return totals
  }, new Map<number, number>())
  const situationTotals = [...situationTotalsByValue.entries()]
    .map(([situation, total]) => ({ situation, total }))
    .filter(({ total }) => total > 0)
    .sort((left, right) => left.situation - right.situation)
  const latestSituation = currentEntities.reduce(
    (worst, entity) => Math.max(worst, entity.situacion),
    0,
  )
  const profileName = currentResults?.denominacion || historicalResults?.denominacion || 'CUIT consultado'
  const profileInitials = profileName === 'CUIT consultado'
    ? 'BC'
    : profileName.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
  const historyRange = historicalPeriods.length > 0
    ? `${formatPeriod(historicalPeriods[historicalPeriods.length - 1].periodo)} — ${formatPeriod(historicalPeriods[0].periodo)}`
    : 'Sin períodos disponibles'
  const historyRowCount = historicalPeriods.reduce((total, period) => total + period.entidades.length, 0)
  const historyRows = historicalPeriods.flatMap((period) =>
    period.entidades.map((entity) => ({ period: period.periodo, entity })),
  )
  const chequeTotal = cheques.reduce((total, row) => total + row.cheque.monto, 0)
  const [currentSort, setCurrentSort] = useState<SortState<CurrentDebtSortKey> | null>(null)
  const [situationSort, setSituationSort] = useState<SortState<SituationSortKey> | null>(null)
  const [historySort, setHistorySort] = useState<SortState<HistoricalDebtSortKey> | null>(null)
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({})
  const sortedCurrentEntities = sortRows(currentEntities, currentSort, currentDebtSortValue)
  const sortedSituationTotals = sortRows(situationTotals, situationSort, situationSortValue)
  const sortedHistoryRows = sortRows(historyRows, historySort, historicalDebtSortValue)
  const toggleSection = (number: string) => {
    setCollapsedSections((current) => ({ ...current, [number]: !current[number] }))
  }
  const [reportDate] = useState(
    () => new Intl.DateTimeFormat('es-AR', { dateStyle: 'short' }).format(new Date()),
  )
  const statusText = currentState.status === 'loading'
    ? 'Consultando al BCRA'
    : currentState.status === 'error'
      ? 'Situación no disponible'
      : latestPeriod
        ? situationDescription(latestSituation)
        : 'Sin información disponible'
  const statusDetail = latestPeriod
    ? `${currentEntities.length} entidades · Período ${formatPeriod(latestPeriod.periodo)}`
    : currentState.status === 'loading'
      ? 'Esperando respuesta de Central de Deudores'
      : 'Sin período de deuda informado'
  const situationNeedsAttention = latestPeriod !== null && latestSituation !== 1
  const situationIsNormal = latestPeriod !== null && latestSituation === 1
  const profileStatusIcon = situationNeedsAttention
    ? <AlertCircle size={18} />
    : situationIsNormal
      ? <BadgeCheck size={18} />
      : <Info size={18} />

  return (
    <main className="report-page">
      <div className="report-topline">
        <button className="back-button" onClick={onBack} type="button"><ArrowLeft size={16} /> Nueva consulta</button>
        <div className="report-top-meta"><span><LockKeyhole size={13} /> Consulta a Central de Deudores y Cheques del BCRA</span><span className="report-date">Consultado: {reportDate}</span></div>
      </div>

      <div className="report-heading">
        <div>
          <div className="eyebrow"><span className="eyebrow-line" /> INFORME DE SITUACIÓN CREDITICIA</div>
          <h1>Resumen financiero</h1>
          <p className="report-subtitle">Información reportada al BCRA, organizada por período y entidad.</p>
        </div>
        <button className="outline-button" type="button" onClick={() => window.print()}><FileText size={16} /> Imprimir informe</button>
      </div>

      <section className="report-profile">
        <div className="profile-identity">
          <div className="profile-avatar"><span>{profileInitials}</span><i /></div>
          <div>
            <div className="profile-name">{profileName}</div>
            <div className="profile-cuil">CUIL / CUIT <strong>{formatCuil(cuil)}</strong></div>
          </div>
        </div>
        <div className="profile-divider" />
        <div className={`profile-status${situationNeedsAttention ? ' profile-status-attention' : situationIsNormal ? '' : ' profile-status-pending'}`}>
          <span className="status-icon">{profileStatusIcon}</span>
          <span><strong>{statusText}</strong><small>{statusDetail}</small></span>
        </div>
        <div className="profile-updated"><CalendarDays size={15} /><span>Último período<br /><strong>{latestPeriod ? formatPeriod(latestPeriod.periodo) : '—'}</strong></span></div>
      </section>

      <section className="metric-grid" aria-label="Indicadores del informe">
        <MetricCard
          icon={<WalletCards size={18} />}
          label="Deuda informada"
          value={currentState.status === 'loading' ? '…' : latestPeriod ? formatBcraDebtAmount(latestTotal) : '—'}
          detail={latestPeriod ? `Período ${formatPeriod(latestPeriod.periodo)}` : 'Último período disponible'}
          trend={currentState.status === 'success' ? 'Suma reportada por las entidades' : currentState.status === 'error' ? 'No disponible desde el BCRA' : 'Consultando al BCRA'}
        />
        <MetricCard
          icon={<CalendarDays size={18} />}
          label="Historial consultado"
          value={historicalState.status === 'loading' ? '…' : historicalResults ? `${historicalPeriods.length} meses` : '—'}
          detail={historyRange}
          trend={historicalState.status === 'success' ? 'Períodos informados por el BCRA' : historicalState.status === 'error' ? 'No disponible desde el BCRA' : 'Consultando al BCRA'}
        />
        <MetricCard
          icon={<ShieldCheck size={18} />}
          label="Situación más reciente"
          value={currentState.status === 'loading' ? '…' : latestPeriod ? `${latestSituation} · ${situationDescription(latestSituation)}` : '—'}
          detail={latestPeriod ? 'Mayor situación entre las entidades' : statusDetail}
          trend={currentState.status === 'success' ? 'Según último período disponible' : currentState.status === 'error' ? 'No disponible desde el BCRA' : 'Consultando al BCRA'}
          positive={latestPeriod !== null && latestSituation === 1}
          attention={latestPeriod !== null && latestSituation !== 1}
        />
        <MetricCard
          icon={<Banknote size={18} />}
          label="Cheques rechazados"
          value={queryState.status === 'loading' ? '…' : queryState.status === 'success' ? String(cheques.length) : queryState.status === 'no-data' ? '—' : 'Error'}
          detail={queryState.status === 'success' ? `Suma de importes: ${formatMoney(chequeTotal)}` : queryState.status === 'no-data' ? 'Sin registros en la respuesta' : queryState.status === 'loading' ? 'Consultando al BCRA' : 'No disponible'}
          trend={queryState.status === 'success' ? 'Respuesta oficial del BCRA' : queryState.status === 'no-data' ? 'Consulta sin registros' : queryState.status === 'error' ? 'Revisá el estado de la API' : 'Esperando respuesta'}
          positive={queryState.status === 'success' && cheques.length === 0}
          attention={queryState.status === 'success' && cheques.length > 0}
        />
      </section>

      <section className="report-section">
        <SectionHeading
          number="01"
          title="Última información disponible"
          description="Financiaciones reportadas por entidad en el último período."
          tag={latestPeriod ? `PERÍODO ${formatPeriod(latestPeriod.periodo)}` : 'BCRA'}
          collapsed={collapsedSections['01'] ?? false}
          contentId="section-content-01"
          onToggle={() => toggleSection('01')}
        />
        <div id="section-content-01" hidden={collapsedSections['01'] ?? false}>
          <DebtQueryMessage
            queryState={currentState}
            retry={retryDebts}
            loadingText="Consultando la deuda actual al BCRA…"
            errorTitle="No se pudo obtener la deuda actual"
          />
          {currentState.status === 'success' && !latestPeriod && (
            <EmptyBcraState title="El BCRA no informó períodos de deuda" detail={`No se recibieron períodos para ${formatCuil(cuil)}.`} />
          )}
          {currentState.status === 'success' && latestPeriod && (
            currentEntities.length === 0
              ? <EmptyBcraState title="Sin entidades informantes en el período" detail={`El BCRA no informó entidades para ${formatPeriod(latestPeriod.periodo)}.`} />
              : <div className="table-card">
                <div className="table-card-heading">
                  <div className="table-title-icon"><Landmark size={17} /></div>
                  <div><strong>{currentResults?.denominacion || 'Central de Deudores del BCRA'}</strong><span>Detalle por entidad informante</span></div>
                  <span className="table-record-count">{currentEntities.length} entidades</span>
                </div>
                <div className="table-scroll">
                  <table className="report-table latest-table">
                    <thead><tr>
                      <SortableHeader label="Entidad" sortKey="entity" sort={currentSort} onSort={(key) => setCurrentSort((value) => nextSortState(value, key))} />
                      <th>Período</th>
                      <SortableHeader label="Situación" sortKey="situation" sort={currentSort} onSort={(key) => setCurrentSort((value) => nextSortState(value, key))} />
                      <SortableHeader label="Monto informado (ARS)" sortKey="amount" sort={currentSort} onSort={(key) => setCurrentSort((value) => nextSortState(value, key))} />
                      <SortableHeader label="Fecha situación" sortKey="situationDate" sort={currentSort} onSort={(key) => setCurrentSort((value) => nextSortState(value, key))} />
                      <SortableHeader label="Días de atraso" sortKey="overdueDays" sort={currentSort} onSort={(key) => setCurrentSort((value) => nextSortState(value, key))} />
                      <SortableHeader label="Observaciones" sortKey="observations" sort={currentSort} onSort={(key) => setCurrentSort((value) => nextSortState(value, key))} />
                    </tr></thead>
                    <tbody>
                      {sortedCurrentEntities.map((entity) => (
                        <tr className={entity.situacion !== 1 ? 'situation-highlight-row' : undefined} key={`${latestPeriod.periodo}-${entity.entidad}`}>
                          <td><span className="entity-avatar blue"><Landmark size={14} /></span><strong>{entity.entidad}</strong></td>
                          <td>{formatPeriod(latestPeriod.periodo)}</td>
                          <td><SituationPill situation={entity.situacion} /> <span className="normal-label">{situationDescription(entity.situacion)}</span></td>
                          <td className="amount-cell">{formatBcraDebtAmount(entity.monto)}</td>
                          <td>{formatDate(entity.fechaSit1)}</td>
                          <td>{entity.diasAtrasoPago ?? <span className="dash-value">—</span>}</td>
                          <td><ObservationFlags entity={entity} /></td>
                        </tr>
                      ))}
                      <tr className="total-row"><td colSpan={3}>Total informado</td><td>{formatBcraDebtAmount(latestTotal)}</td><td colSpan={3}>Suma de entidades reportantes</td></tr>
                    </tbody>
                  </table>
                </div>
                <div className="table-note"><CircleHelp size={14} /> El BCRA informa montos de deuda en miles de pesos; se convierten a pesos argentinos para mostrarlos.</div>
              </div>
          )}
        </div>
      </section>

      <section className="report-section">
        <SectionHeading
          number="02"
          title="Evolución de deuda"
          description="Suma mensual de los montos informados por entidad."
          collapsed={collapsedSections['02'] ?? false}
          contentId="section-content-02"
          onToggle={() => toggleSection('02')}
        />
        <div id="section-content-02" hidden={collapsedSections['02'] ?? false}>
          {!collapsedSections['02'] && (
            <div className="chart-card">
              <div className="chart-header">
                <div><span className="chart-overline">HISTÓRICO DE DEUDA</span><strong>{chartData.length ? `Últimos ${chartData.length} períodos` : 'Períodos informados'}</strong></div>
                <div className="chart-legend"><span><i className="legend-blue" /> Deuda total</span></div>
              </div>
              <div className="chart-area">
                {historicalState.status === 'success' && chartData.length > 0
                  ? <Suspense fallback={<div className="chart-loading">Preparando gráfico…</div>}>
                    <TrendChart data={chartData} />
                  </Suspense>
                  : <DebtQueryMessage
                    queryState={historicalState}
                    retry={retryDebts}
                    loadingText="Consultando el historial de deuda al BCRA…"
                    errorTitle="No se pudo obtener el historial"
                  />}
                {historicalState.status === 'success' && chartData.length === 0 && (
                  <EmptyBcraState title="El BCRA no informó períodos históricos" detail="No hay períodos disponibles para graficar." />
                )}
              </div>
              <div className="chart-caption"><span><ArrowDownRight size={14} /> Los valores reflejan la suma de las entidades informantes.</span><span>Montos en pesos argentinos</span></div>
            </div>
          )}
        </div>
      </section>

      <div className="report-two-col">
        <section className="report-section">
          <SectionHeading
            number="03"
            title="Resumen por situación"
            description="Distribución del monto más reciente."
            collapsed={collapsedSections['03'] ?? false}
            contentId="section-content-03"
            onToggle={() => toggleSection('03')}
          />
          <div id="section-content-03" hidden={collapsedSections['03'] ?? false}>
            <DebtQueryMessage
              queryState={currentState}
              retry={retryDebts}
              loadingText="Calculando el resumen…"
              errorTitle="Resumen no disponible"
            />
            {currentState.status === 'success' && latestPeriod && (
              <div className="table-card summary-card">
                <table className="report-table summary-table">
                  <thead><tr>
                    <SortableHeader label="Situación" sortKey="situation" sort={situationSort} onSort={(key) => setSituationSort((value) => nextSortState(value, key))} />
                    <SortableHeader label="Descripción" sortKey="description" sort={situationSort} onSort={(key) => setSituationSort((value) => nextSortState(value, key))} />
                    <SortableHeader label="Monto" sortKey="amount" sort={situationSort} onSort={(key) => setSituationSort((value) => nextSortState(value, key))} />
                  </tr></thead>
                  <tbody>
                    {situationTotals.length > 0
                      ? sortedSituationTotals.map(({ situation, total }) => (
                        <tr key={situation}>
                          <td><SituationPill situation={situation} /></td>
                          <td>{situationDescription(situation)}</td>
                          <td className="amount-cell">{formatBcraDebtAmount(total)}</td>
                        </tr>
                      ))
                      : <tr><td colSpan={3}>Sin montos informados en el período.</td></tr>}
                  </tbody>
                  <tfoot><tr><td colSpan={2}>Total</td><td>{formatBcraDebtAmount(latestTotal)}</td></tr></tfoot>
                </table>
              </div>
            )}
          </div>
        </section>

        <section className="report-section">
          <SectionHeading
            number="04"
            title="Cheques rechazados"
            description="Consulta en vivo a la API del BCRA."
            collapsed={collapsedSections['04'] ?? false}
            contentId="section-content-04"
            onToggle={() => toggleSection('04')}
          />
          <div id="section-content-04" hidden={collapsedSections['04'] ?? false}>
            <RejectedChequesSection queryState={queryState} cheques={cheques} retry={retry} />
            <div className="source-note"><ShieldCheck size={15} /><span>La identificación ingresada se envía al BCRA para consultar cheques rechazados.</span></div>
            <ManualChequeLookup />
          </div>
        </section>
      </div>

      <section className="report-section">
        <SectionHeading
          number="05"
          title="Historial por entidad"
          description="Detalle mensual reportado por el BCRA."
          tag={historicalResults ? `${historicalPeriods.length} PERÍODOS` : 'BCRA'}
          collapsed={collapsedSections['05'] ?? false}
          contentId="section-content-05"
          onToggle={() => toggleSection('05')}
        />
        <div id="section-content-05" hidden={collapsedSections['05'] ?? false}>
          <DebtQueryMessage
            queryState={historicalState}
            retry={retryDebts}
            loadingText="Consultando el historial de deuda al BCRA…"
            errorTitle="No se pudo obtener el historial"
          />
          {historicalState.status === 'success' && historicalPeriods.length === 0 && (
            <EmptyBcraState title="El BCRA no informó períodos históricos" detail={`No se recibieron períodos para ${formatCuil(cuil)}.`} />
          )}
          {historicalState.status === 'success' && historicalPeriods.length > 0 && (
            <div className="table-card">
              <div className="table-card-heading">
                <div className="table-title-icon"><CalendarDays size={17} /></div>
                <div><strong>{historicalResults?.denominacion || 'Histórico de financiaciones'}</strong><span>{historyRowCount} registros de entidad y período</span></div>
                <span className="api-live-tag"><i /> RESPUESTA BCRA</span>
              </div>
              <div className="table-scroll">
                <table className="report-table history-table">
                  <thead><tr>
                    <SortableHeader label="Período" sortKey="period" sort={historySort} onSort={(key) => setHistorySort((value) => nextSortState(value, key))} />
                    <SortableHeader label="Entidad" sortKey="entity" sort={historySort} onSort={(key) => setHistorySort((value) => nextSortState(value, key))} />
                    <SortableHeader label="Situación" sortKey="situation" sort={historySort} onSort={(key) => setHistorySort((value) => nextSortState(value, key))} />
                    <SortableHeader label="Monto informado (ARS)" sortKey="amount" sort={historySort} onSort={(key) => setHistorySort((value) => nextSortState(value, key))} />
                    <SortableHeader label="Observaciones" sortKey="observations" sort={historySort} onSort={(key) => setHistorySort((value) => nextSortState(value, key))} />
                  </tr></thead>
                  <tbody>
                    {sortedHistoryRows.map(({ period, entity }) => (
                      <tr className={entity.situacion !== 1 ? 'situation-highlight-row' : undefined} key={`${period}-${entity.entidad}`}>
                        <td className="period-cell">{formatPeriod(period)}</td>
                        <td>{entity.entidad}</td>
                        <td><SituationPill situation={entity.situacion} /> <span className="normal-label">{situationDescription(entity.situacion)}</span></td>
                        <td className="amount-cell">{formatBcraDebtAmount(entity.monto)}</td>
                        <td><ObservationFlags entity={entity} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="table-note"><CircleHelp size={14} /> El BCRA informa montos de deuda en miles de pesos; se convierten a pesos argentinos para mostrarlos.</div>
            </div>
          )}
        </div>
      </section>

      <section className="out-of-scope">
        <div className="out-of-scope-icon"><CircleHelp size={19} /></div>
        <div><strong>Alcance de este informe.</strong><p>Deuda, historial y cheques provienen de servicios oficiales del BCRA. Las marcas judiciales reflejan únicamente lo reportado por las entidades al BCRA.</p></div>
      </section>

      <div className="report-disclaimer"><LockKeyhole size={14} /> Consulta al BCRA. No almacenamos los resultados de la consulta.</div>
      <button className="floating-back" onClick={onBack} type="button"><ArrowLeft size={15} /> Nueva consulta</button>
    </main>
  )
}

function DebtQueryMessage({
  queryState,
  retry,
  loadingText,
  errorTitle,
}: {
  queryState: { status: 'loading' } | { status: 'success'; response: unknown } | { status: 'error'; message: string }
  retry: () => void
  loadingText: string
  errorTitle: string
}) {
  if (queryState.status === 'loading') {
    return (
      <div className="api-state-card" role="status">
        <span className="api-state-icon"><RefreshCw size={18} className="spin-icon" /></span>
        <div><strong>{loadingText}</strong><p>Obteniendo información de Central de Deudores.</p></div>
      </div>
    )
  }
  if (queryState.status === 'error') {
    return (
      <div className="api-state-card api-error-card" role="alert">
        <span className="api-state-icon"><AlertCircle size={18} /></span>
        <div><strong>{errorTitle}</strong><p>{queryState.message}</p></div>
        <button className="retry-button" onClick={retry} type="button"><RefreshCw size={14} /> Reintentar</button>
      </div>
    )
  }
  return null
}

function EmptyBcraState({ title, detail }: { title: string; detail: string }) {
  return (
    <div className="api-state-card api-empty-card">
      <span className="api-state-icon"><Check size={18} /></span>
      <div><strong>{title}</strong><p>{detail}</p></div>
      <span className="api-live-tag"><i /> RESPUESTA BCRA</span>
    </div>
  )
}

function ObservationFlags({ entity }: { entity: BcraDebtEntity }) {
  const observations = getObservationText(entity)

  return observations
    ? <span className="flag-chip flag-review">{observations}</span>
    : <span className="no-observation"><Check size={13} /> Sin observaciones</span>
}

function getObservationText(entity: BcraDebtEntity) {
  return [
    entity.refinanciaciones ? 'Refinanciación' : null,
    entity.recategorizacionOblig ? 'Recategorización' : null,
    entity.situacionJuridica ? 'Situación jurídica' : null,
    entity.irrecDisposicionTecnica ? 'Disposición técnica' : null,
    entity.enRevision ? 'En revisión' : null,
    entity.procesoJud ? 'Proceso judicial' : null,
  ].filter((value): value is string => value !== null).join(' · ')
}

function MetricCard({
  icon,
  label,
  value,
  detail,
  trend,
  positive = false,
  attention = false,
}: {
  icon: ReactNode
  label: string
  value: string
  detail: string
  trend: string
  positive?: boolean
  attention?: boolean
}) {
  return (
    <div className="metric-card">
      <div className="metric-card-top"><span className="metric-icon">{icon}</span><span className="metric-label">{label}</span></div>
      <strong className="metric-value">{value}</strong>
      <span className="metric-detail">{detail}</span>
      <span className={`metric-trend${positive ? ' trend-positive' : ''}${attention ? ' trend-attention' : ''}`}>
        {positive ? <Check size={13} /> : attention ? <AlertCircle size={13} /> : <Info size={13} />}
        {trend}
      </span>
    </div>
  )
}

function SectionHeading({
  number,
  title,
  description,
  tag,
  collapsed,
  contentId,
  onToggle,
}: {
  number: string
  title: string
  description: string
  tag?: string
  collapsed: boolean
  contentId: string
  onToggle: () => void
}) {
  return (
    <div className={`section-heading${collapsed ? ' is-collapsed' : ''}`}>
      <div className="section-number">{number}</div>
      <div className="section-copy">
        <h2>
          <button
            aria-controls={contentId}
            aria-expanded={!collapsed}
            className="section-title-button"
            onClick={onToggle}
            type="button"
          >
            {title}
          </button>
        </h2>
        <p>{description}</p>
      </div>
      {tag && <span className="section-tag">{tag}</span>}
      <button
        aria-controls={contentId}
        aria-expanded={!collapsed}
        aria-label={`${collapsed ? 'Expandir' : 'Contraer'} sección ${number}: ${title}`}
        className="section-toggle"
        onClick={onToggle}
        type="button"
      >
        {collapsed ? <ChevronDown size={15} /> : <ChevronUp size={15} />}
      </button>
    </div>
  )
}

export default App
