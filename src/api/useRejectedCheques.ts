import { useEffect, useMemo, useState } from 'react'
import { fetchRejectedCheques, type RejectedChequeResponse } from './bcra'

export type RejectedChequeRow = {
  causal: string
  entidad: number
  cheque: RejectedChequeResponse['results']['causales'][number]['entidades'][number]['detalle'][number]
}

export type RejectedChequeQueryState =
  | { status: 'loading' }
  | { status: 'success'; response: RejectedChequeResponse }
  | { status: 'no-data' }
  | { status: 'error'; message: string }

export function useRejectedCheques(identification: string) {
  const [queryState, setQueryState] = useState<RejectedChequeQueryState>({ status: 'loading' })
  const [retryToken, setRetryToken] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    fetchRejectedCheques(identification, controller.signal)
      .then((result) => {
        if (!active) return
        setQueryState(
          result.status === 'found'
            ? { status: 'success', response: result.response }
            : { status: 'no-data' },
        )
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') return
        if (active) {
          setQueryState({
            status: 'error',
            message: error instanceof Error ? error.message : 'No se pudo consultar la API del BCRA.',
          })
        }
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [identification, retryToken])

  const cheques = useMemo<RejectedChequeRow[]>(() => {
    if (queryState.status !== 'success') return []
    return queryState.response.results.causales.flatMap((causal) =>
      causal.entidades.flatMap((entidad) =>
        entidad.detalle.map((cheque) => ({
          causal: causal.causal,
          entidad: entidad.entidad,
          cheque,
        })),
      ),
    )
  }, [queryState])

  const retry = () => {
    setQueryState({ status: 'loading' })
    setRetryToken((value) => value + 1)
  }

  return {
    queryState,
    cheques,
    retry,
  }
}
