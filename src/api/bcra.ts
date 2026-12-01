export type RejectedCheque = {
  nroCheque: number
  fechaRechazo: string
  monto: number
  fechaPago: string | null
  fechaPagoMulta: string | null
  estadoMulta: string | null
  ctaPersonal: boolean | null
  denomJuridica: string | null
  enRevision: boolean | null
  procesoJud: boolean | null
}

export type RejectedChequeCausal = {
  causal: string
  entidades: {
    entidad: number
    detalle: RejectedCheque[]
  }[]
}

export type RejectedChequeResponse = {
  status: number
  results: {
    identificacion: number
    denominacion: string
    causales: RejectedChequeCausal[]
  }
}

export type BcraChequeEntity = {
  codigoEntidad: number
  denominacion: string | null
}

export type BcraChequeEntitiesResponse = {
  status: number
  results: BcraChequeEntity[]
}

export type BcraDenouncedChequeResponse = {
  status: number
  results: {
    numeroCheque: number
    denunciado: boolean
    fechaProcesamiento: string | null
    denominacionEntidad: string | null
    detalles: {
      sucursal: number
      numeroCuenta: string
      causal: string | null
    }[] | null
  }
}

export type BcraDebtEntity = {
  entidad: string
  situacion: number
  fechaSit1: string | null
  // The BCRA reports debt amounts in thousands of pesos.
  monto: number
  diasAtrasoPago: number | null
  refinanciaciones: boolean | null
  recategorizacionOblig: boolean | null
  situacionJuridica: boolean | null
  irrecDisposicionTecnica: boolean | null
  enRevision: boolean | null
  procesoJud: boolean | null
}

export type BcraDebtPeriod = {
  periodo: string
  entidades: BcraDebtEntity[]
}

export type BcraDebtResponse = {
  status: number
  results: {
    identificacion: number
    denominacion: string
    periodos: BcraDebtPeriod[]
  }
}

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '')

export class BcraHttpError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
    this.name = 'BcraHttpError'
  }
}

async function fetchBcraJson<T>(
  path: string,
  signal: AbortSignal,
  resource: string,
): Promise<T> {
  let response: Response

  try {
    response = await fetch(`${API_BASE_URL}${path}`, { signal })
  } catch (error) {
    if (signal.aborted) throw error
    if (error instanceof TypeError) {
      throw new Error('No se pudo conectar con el backend. Intentá nuevamente más tarde.')
    }
    throw error
  }

  if (!response.ok) {
    let message = `${resource} falló (HTTP ${response.status}).`
    if (response.headers.get('content-type')?.includes('json')) {
      const problem = await response.json() as { detail?: string; message?: string }
      message = problem.detail ?? problem.message ?? message
    }
    throw new BcraHttpError(response.status, message)
  }

  return await response.json() as T
}

export async function fetchBcraChequeEntities(signal: AbortSignal): Promise<BcraChequeEntitiesResponse> {
  const result = await fetchBcraJson<BcraChequeEntitiesResponse>(
    '/api/cheques/denunciados/entidades',
    signal,
    'El catálogo de entidades',
  )
  if (!Array.isArray(result.results)) {
    throw new Error('El BCRA devolvió un catálogo de entidades con formato inesperado.')
  }
  return result
}

export async function fetchBcraDenouncedCheque(
  codigoEntidad: number,
  numeroCheque: string,
  signal: AbortSignal,
): Promise<
  | { status: 'found'; response: BcraDenouncedChequeResponse }
  | { status: 'no-data' }
> {
  let result: BcraDenouncedChequeResponse
  try {
    result = await fetchBcraJson<BcraDenouncedChequeResponse>(
      `/api/cheques/denunciados/${codigoEntidad}/${encodeURIComponent(numeroCheque)}`,
      signal,
      'La consulta manual de cheques denunciados',
    )
  } catch (error) {
    if (error instanceof BcraHttpError && error.status === 404) {
      return { status: 'no-data' }
    }
    throw error
  }

  if (!result.results || typeof result.results.denunciado !== 'boolean') {
    throw new Error('El BCRA devolvió una respuesta de cheque con formato inesperado.')
  }

  return { status: 'found', response: result }
}

export async function fetchRejectedCheques(
  identification: string,
  signal: AbortSignal,
): Promise<
  | { status: 'found'; response: RejectedChequeResponse }
  | { status: 'no-data' }
> {
  let result: RejectedChequeResponse
  try {
    result = await fetchBcraJson<RejectedChequeResponse>(
      `/api/cheques/${identification}`,
      signal,
      'La consulta de cheques',
    )
  } catch (error) {
    if (error instanceof BcraHttpError && error.status === 404) {
      return { status: 'no-data' }
    }
    throw error
  }

  if (!result.results || !Array.isArray(result.results.causales)) {
    throw new Error('El BCRA devolvió una respuesta de cheques con formato inesperado.')
  }

  return { status: 'found', response: result }
}

export async function fetchCurrentDebt(
  identification: string,
  signal: AbortSignal,
): Promise<BcraDebtResponse> {
  const result = await fetchBcraJson<BcraDebtResponse>(
    `/api/deudas/${identification}`,
    signal,
    'La consulta de deudas actuales',
  )
  if (!result.results || !Array.isArray(result.results.periodos)) {
    throw new Error('El BCRA devolvió una respuesta de deudas actuales con formato inesperado.')
  }
  return result
}

export async function fetchHistoricalDebt(
  identification: string,
  signal: AbortSignal,
): Promise<BcraDebtResponse> {
  const result = await fetchBcraJson<BcraDebtResponse>(
    `/api/deudas/historicas/${identification}`,
    signal,
    'La consulta de deudas históricas',
  )
  if (!result.results || !Array.isArray(result.results.periodos)) {
    throw new Error('El BCRA devolvió una respuesta de deudas históricas con formato inesperado.')
  }
  return result
}
