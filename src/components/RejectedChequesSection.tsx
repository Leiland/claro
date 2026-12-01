import { useState } from 'react'
import { AlertCircle, Check, Clock3, Landmark, RefreshCw } from 'lucide-react'
import type { RejectedChequeQueryState, RejectedChequeRow } from '../api/useRejectedCheques'
import { SortableHeader } from './SortableHeader'
import { nextSortState, sortRows, type SortState, type SortValue } from '../data/tableSorting'
import { formatDate, formatMoney } from '../data/reportUtils'

type RejectedChequeSortKey =
  | 'causal'
  | 'entity'
  | 'number'
  | 'rejectionDate'
  | 'amount'
  | 'paymentDate'
  | 'finePaymentDate'
  | 'fineStatus'
  | 'account'
  | 'denomination'
  | 'status'

function rejectedChequeSortValue(row: RejectedChequeRow, key: RejectedChequeSortKey): SortValue {
  const { cheque } = row
  switch (key) {
    case 'causal': return row.causal
    case 'entity': return row.entidad
    case 'number': return cheque.nroCheque
    case 'rejectionDate': return cheque.fechaRechazo
    case 'amount': return cheque.monto
    case 'paymentDate': return cheque.fechaPago
    case 'finePaymentDate': return cheque.fechaPagoMulta
    case 'fineStatus': return cheque.estadoMulta
    case 'account': return cheque.ctaPersonal
    case 'denomination': return cheque.denomJuridica
    case 'status':
      return cheque.procesoJud
        ? 'Judicial'
        : cheque.enRevision
          ? 'En revisión'
          : cheque.fechaPago
            ? 'Pagado'
            : 'Pendiente'
  }
}

export function RejectedChequesSection({
  queryState,
  cheques,
  retry,
}: {
  queryState: RejectedChequeQueryState
  cheques: RejectedChequeRow[]
  retry: () => void
}) {
  const [sort, setSort] = useState<SortState<RejectedChequeSortKey> | null>(null)
  const sortedCheques = sortRows(cheques, sort, rejectedChequeSortValue)

  if (queryState.status === 'loading') {
    return (
      <div className="api-state-card" role="status">
        <span className="api-state-icon"><RefreshCw size={18} className="spin-icon" /></span>
        <div><strong>Consultando al BCRA…</strong><p>Obteniendo los cheques rechazados para esta identificación.</p></div>
      </div>
    )
  }

  if (queryState.status === 'error') {
    return (
      <div className="api-state-card api-error-card" role="alert">
        <span className="api-state-icon"><AlertCircle size={18} /></span>
        <div><strong>No se pudo obtener la información</strong><p>{queryState.message}</p></div>
        <button className="retry-button" onClick={retry} type="button"><RefreshCw size={14} /> Reintentar</button>
      </div>
    )
  }

  if (queryState.status === 'no-data') {
    return (
      <div className="api-state-card api-empty-card">
        <span className="api-state-icon"><Check size={18} /></span>
        <div><strong>Sin datos de cheques rechazados</strong><p>El BCRA no devolvió registros de cheques para esta identificación.</p></div>
        <span className="api-live-tag"><i /> CONSULTA BCRA</span>
      </div>
    )
  }

  const { denominacion, causales } = queryState.response.results

  if (cheques.length === 0) {
    return (
      <div className="api-state-card api-empty-card">
        <span className="api-state-icon"><Check size={18} /></span>
        <div><strong>El BCRA no informa cheques rechazados</strong><p>Respuesta exitosa para {denominacion}; no se recibieron registros en esta consulta.</p></div>
        <span className="api-live-tag"><i /> RESPUESTA BCRA</span>
      </div>
    )
  }

  return (
    <div className="table-card">
      <div className="table-card-heading">
        <div className="table-title-icon"><Landmark size={17} /></div>
        <div>
          <strong>{denominacion}</strong>
          <span>{cheques.length} cheques · {causales.length} causales informadas</span>
        </div>
        <span className="api-live-tag"><i /> RESPUESTA BCRA</span>
      </div>
      <div className="table-scroll">
        <table className="report-table rejected-cheques-table">
          <thead>
            <tr>
              <SortableHeader label="Causal" sortKey="causal" sort={sort} onSort={(key) => setSort((value) => nextSortState(value, key))} />
              <SortableHeader label="Entidad" sortKey="entity" sort={sort} onSort={(key) => setSort((value) => nextSortState(value, key))} />
              <SortableHeader label="N.º cheque" sortKey="number" sort={sort} onSort={(key) => setSort((value) => nextSortState(value, key))} />
              <SortableHeader label="Fecha rechazo" sortKey="rejectionDate" sort={sort} onSort={(key) => setSort((value) => nextSortState(value, key))} />
              <SortableHeader label="Monto" sortKey="amount" sort={sort} onSort={(key) => setSort((value) => nextSortState(value, key))} />
              <SortableHeader label="Fecha pago" sortKey="paymentDate" sort={sort} onSort={(key) => setSort((value) => nextSortState(value, key))} />
              <SortableHeader label="Fecha pago multa" sortKey="finePaymentDate" sort={sort} onSort={(key) => setSort((value) => nextSortState(value, key))} />
              <SortableHeader label="Pago de multa" sortKey="fineStatus" sort={sort} onSort={(key) => setSort((value) => nextSortState(value, key))} />
              <SortableHeader label="Cuenta" sortKey="account" sort={sort} onSort={(key) => setSort((value) => nextSortState(value, key))} />
              <SortableHeader label="Denominación" sortKey="denomination" sort={sort} onSort={(key) => setSort((value) => nextSortState(value, key))} />
              <SortableHeader label="Estado" sortKey="status" sort={sort} onSort={(key) => setSort((value) => nextSortState(value, key))} />
            </tr>
          </thead>
          <tbody>
            {sortedCheques.map(({ causal, entidad, cheque }, index) => (
              <tr className="rejected-cheque-row" key={`${entidad}-${cheque.nroCheque}-${cheque.fechaRechazo}-${index}`}>
                <td><span className="causal-tag"><AlertCircle aria-hidden="true" size={12} />{causal}</span></td>
                <td><span className="entity-name-unavailable" title={`No hay denominación disponible para el código ${entidad}.`}>No disponible</span></td>
                <td className="period-cell">{cheque.nroCheque}</td>
                <td>{formatDate(cheque.fechaRechazo)}</td>
                <td className="amount-cell">{formatMoney(cheque.monto)}</td>
                <td>{cheque.fechaPago ? formatDate(cheque.fechaPago) : <span className="muted-cell">Pendiente</span>}</td>
                <td>{cheque.fechaPagoMulta ? formatDate(cheque.fechaPagoMulta) : <span className="muted-cell">—</span>}</td>
                <td>
                  <span className={`fine-state ${cheque.estadoMulta ? 'fine-known' : ''}`}>
                    {cheque.estadoMulta ?? 'Sin dato'}
                  </span>
                </td>
                <td>{cheque.ctaPersonal == null ? 'Sin dato' : cheque.ctaPersonal ? 'Personal' : 'No personal'}</td>
                <td>{cheque.denomJuridica ?? <span className="muted-cell">—</span>}</td>
                <td>
                  {cheque.procesoJud
                    ? <span className="flag-chip flag-alert">Judicial</span>
                    : cheque.enRevision
                      ? <span className="flag-chip flag-review">En revisión</span>
                      : cheque.fechaPago
                        ? <span className="cheque-state cheque-paid"><Check size={12} /> Pagado</span>
                        : <span className="cheque-state cheque-pending"><Clock3 size={12} /> Pendiente</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="table-note">
        <AlertCircle size={14} />
        La API de cheques rechazados no aporta una denominación compatible con el catálogo de Cheques denunciados. Los importes no representan un saldo de deuda vigente.
      </div>
    </div>
  )
}
