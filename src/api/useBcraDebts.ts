import { useEffect, useState } from 'react'
import {
  fetchCurrentDebt,
  fetchHistoricalDebt,
  type BcraDebtResponse,
} from './bcra'

export type BcraDebtQueryState =
  | { status: 'loading' }
  | { status: 'success'; response: BcraDebtResponse }
  | { status: 'error'; message: string }

type BcraDebtStates = {
  queryKey: string
  current: BcraDebtQueryState
  historical: BcraDebtQueryState
}

const loadingState: BcraDebtQueryState = { status: 'loading' }

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'No se pudo consultar la Central de Deudores del BCRA.'
}

export function useBcraDebts(identification: string) {
  const [states, setStates] = useState<BcraDebtStates>({
    queryKey: '',
    current: loadingState,
    historical: loadingState,
  })
  const [retryToken, setRetryToken] = useState(0)
  const queryKey = `${identification}:${retryToken}`

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    fetchCurrentDebt(identification, controller.signal)
      .then((response) => {
        if (active) {
          setStates((previous) => ({
            queryKey,
            current: { status: 'success', response },
            historical: previous.queryKey === queryKey ? previous.historical : loadingState,
          }))
        }
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') return
        if (active) {
          setStates((previous) => ({
            queryKey,
            current: { status: 'error', message: errorMessage(error) },
            historical: previous.queryKey === queryKey ? previous.historical : loadingState,
          }))
        }
      })

    fetchHistoricalDebt(identification, controller.signal)
      .then((response) => {
        if (active) {
          setStates((previous) => ({
            queryKey,
            current: previous.queryKey === queryKey ? previous.current : loadingState,
            historical: { status: 'success', response },
          }))
        }
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') return
        if (active) {
          setStates((previous) => ({
            queryKey,
            current: previous.queryKey === queryKey ? previous.current : loadingState,
            historical: { status: 'error', message: errorMessage(error) },
          }))
        }
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [identification, queryKey])

  const retry = () => {
    setRetryToken((value) => value + 1)
  }

  const isCurrentQuery = states.queryKey === queryKey
  return {
    currentState: isCurrentQuery ? states.current : loadingState,
    historicalState: isCurrentQuery ? states.historical : loadingState,
    retry,
  }
}
