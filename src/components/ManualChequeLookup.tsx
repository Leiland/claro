import { useEffect, useRef, useState, type FormEvent } from 'react'
import { AlertCircle, Check, Search, ShieldCheck } from 'lucide-react'
import {
  fetchBcraChequeEntities,
  fetchBcraDenouncedCheque,
  type BcraChequeEntity,
  type BcraDenouncedChequeResponse,
} from '../api/bcra'
import { formatDate } from '../data/reportUtils'

const MAX_CHEQUE_NUMBER = 9223372036854775807n

type EntityCatalogState =
  | { status: 'loading' }
  | { status: 'success'; entities: BcraChequeEntity[] }
  | { status: 'error'; message: string }

type LookupState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'found'; response: BcraDenouncedChequeResponse }
  | { status: 'no-data' }
  | { status: 'error'; message: string }

export function ManualChequeLookup() {
  const [catalogState, setCatalogState] = useState<EntityCatalogState>({ status: 'loading' })
  const [catalogRetry, setCatalogRetry] = useState(0)
  const [selectedEntity, setSelectedEntity] = useState('')
  const [chequeNumber, setChequeNumber] = useState('')
  const [lookupState, setLookupState] = useState<LookupState>({ status: 'idle' })
  const lookupController = useRef<AbortController | null>(null)

  useEffect(() => {
    const controller = new AbortController()

    fetchBcraChequeEntities(controller.signal)
      .then(({ results }) => {
        if (!controller.signal.aborted) {
          setCatalogState({ status: 'success', entities: results })
        }
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        setCatalogState({
          status: 'error',
          message: error instanceof Error ? error.message : 'No se pudo cargar el catálogo de entidades.',
        })
      })

    return () => {
      controller.abort()
      lookupController.current?.abort()
    }
  }, [catalogRetry])

  const submitLookup = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!selectedEntity || !/^\d+$/.test(chequeNumber)) {
      setLookupState({ status: 'error', message: 'Seleccioná una entidad e ingresá un número de cheque válido.' })
      return
    }
    const parsedChequeNumber = BigInt(chequeNumber)
    if (parsedChequeNumber <= 0n || parsedChequeNumber > MAX_CHEQUE_NUMBER) {
      setLookupState({ status: 'error', message: 'Ingresá un número de cheque positivo de hasta 19 dígitos.' })
      return
    }

    lookupController.current?.abort()
    const controller = new AbortController()
    lookupController.current = controller
    setLookupState({ status: 'loading' })

    try {
      const result = await fetchBcraDenouncedCheque(
        Number(selectedEntity),
        chequeNumber,
        controller.signal,
      )
      if (controller.signal.aborted) return
      setLookupState(
        result.status === 'found'
          ? { status: 'found', response: result.response }
          : { status: 'no-data' },
      )
    } catch (error) {
      if (controller.signal.aborted) return
      setLookupState({
        status: 'error',
        message: error instanceof Error ? error.message : 'No se pudo consultar el cheque en el BCRA.',
      })
    }
  }

  return (
    <section className="manual-cheque-lookup">
      <div className="manual-cheque-heading">
        <div className="table-title-icon"><Search size={17} /></div>
        <div>
          <strong>Buscar un cheque denunciado</strong>
          <span>Consulta manual en Cheques v1.0 del BCRA</span>
        </div>
      </div>
      <p className="manual-cheque-description">
        Elegí la entidad por su denominación e ingresá el número de cheque. Esta búsqueda es independiente de la lista de cheques rechazados.
      </p>

      {catalogState.status === 'error' ? (
        <div className="manual-cheque-error" role="alert">
          <AlertCircle size={15} />
          <span>{catalogState.message}</span>
          <button
            type="button"
            onClick={() => {
              setCatalogState({ status: 'loading' })
              setCatalogRetry((value) => value + 1)
            }}
          >
            Reintentar
          </button>
        </div>
      ) : (
        <form className="manual-cheque-form" onSubmit={submitLookup}>
          <label>
            Entidad bancaria
            <select
              disabled={catalogState.status !== 'success'}
              onChange={(event) => setSelectedEntity(event.target.value)}
              required
              value={selectedEntity}
            >
              <option value="">
                {catalogState.status === 'loading' ? 'Cargando entidades…' : 'Seleccioná una entidad'}
              </option>
              {catalogState.status === 'success' && catalogState.entities.map((entity) => (
                <option key={entity.codigoEntidad} value={entity.codigoEntidad}>
                  {entity.denominacion ?? `Entidad ${entity.codigoEntidad}`}
                </option>
              ))}
            </select>
          </label>
          <label>
            Número de cheque
            <input
              autoComplete="off"
              inputMode="numeric"
              maxLength={19}
              onChange={(event) => setChequeNumber(event.target.value.replace(/\D/g, ''))}
              pattern="\d+"
              placeholder="Ej.: 123456"
              required
              type="text"
              value={chequeNumber}
            />
          </label>
          <button
            className="primary-button manual-cheque-submit"
            disabled={catalogState.status !== 'success' || lookupState.status === 'loading'}
            type="submit"
          >
            <Search size={14} /> Consultar
          </button>
        </form>
      )}

      {lookupState.status === 'loading' && (
        <div className="manual-cheque-feedback" role="status">Consultando el servicio del BCRA…</div>
      )}
      {lookupState.status === 'error' && (
        <div className="manual-cheque-feedback manual-cheque-feedback-error" role="alert">
          <AlertCircle size={15} /> {lookupState.message}
        </div>
      )}
      {lookupState.status === 'no-data' && (
        <div className="manual-cheque-feedback" role="status">
          <AlertCircle size={15} /> El BCRA no encontró un cheque denunciado para esa entidad y número.
        </div>
      )}
      {lookupState.status === 'found' && (
        <ManualChequeResult response={lookupState.response} />
      )}

      <div className="manual-cheque-note">
        <ShieldCheck size={14} />
        La respuesta puede incluir sucursal, cuenta, causal y fecha de procesamiento; no informa la identidad del titular.
      </div>
    </section>
  )
}

function ManualChequeResult({ response }: { response: BcraDenouncedChequeResponse }) {
  const cheque = response.results
  const details = cheque.detalles ?? []

  return (
    <div className="manual-cheque-result" role="status">
      <div className="manual-cheque-result-heading">
        <span className={`manual-cheque-status ${cheque.denunciado ? 'is-denounced' : ''}`}>
          {cheque.denunciado ? <AlertCircle size={14} /> : <Check size={14} />}
          {cheque.denunciado ? 'Denunciado' : 'No denunciado'}
        </span>
        <strong>{cheque.denominacionEntidad ?? 'Entidad seleccionada'}</strong>
        <span>Cheque {cheque.numeroCheque}</span>
        <span>Procesado: {formatDate(cheque.fechaProcesamiento)}</span>
      </div>
      {details.length > 0 ? (
        <div className="manual-cheque-details">
          {details.map((detail, index) => (
            <div className="manual-cheque-detail" key={`${detail.sucursal}-${detail.numeroCuenta}-${index}`}>
              <span>Sucursal <strong>{detail.sucursal}</strong></span>
              <span>Cuenta <strong>{detail.numeroCuenta}</strong></span>
              <span>Causal <strong>{detail.causal ?? 'No informada'}</strong></span>
            </div>
          ))}
        </div>
      ) : (
        <p className="manual-cheque-no-details">El BCRA no informó detalles adicionales para este registro.</p>
      )}
    </div>
  )
}
