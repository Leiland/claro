export const formatMoney = (amount: number) =>
  new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(amount)

export const bcraDebtAmountToPesos = (amountInThousands: number) => amountInThousands * 1000

export const formatBcraDebtAmount = (amountInThousands: number) =>
  formatMoney(bcraDebtAmountToPesos(amountInThousands))

export const formatCuil = (digits: string) => {
  if (digits.length <= 2) return digits
  if (digits.length <= 10) return `${digits.slice(0, 2)}-${digits.slice(2)}`
  return `${digits.slice(0, 2)}-${digits.slice(2, 10)}-${digits.slice(10)}`
}

export const isValidCuil = (digits: string) => {
  if (!/^\d{11}$/.test(digits)) return false

  const weights = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2]
  const sum = digits
    .slice(0, 10)
    .split('')
    .reduce((total, digit, index) => total + Number(digit) * weights[index], 0)
  const remainder = sum % 11
  const checkDigit = remainder === 0 ? 0 : remainder === 1 ? 9 : 11 - remainder

  return checkDigit === Number(digits[10])
}

export const formatPeriod = (period: string) =>
  /^\d{6}$/.test(period) ? `${period.slice(4, 6)}/${period.slice(0, 4)}` : period

export const formatDate = (value: string | null) => {
  if (!value) return '—'
  const date = new Date(`${value.slice(0, 10)}T00:00:00Z`)
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat('es-AR', { dateStyle: 'short', timeZone: 'UTC' }).format(date)
}

export const situationDescription = (situation: number) => {
  switch (situation) {
    case 0: return 'Sin deuda informada'
    case 1: return 'Normal'
    case 2: return 'Riesgo bajo'
    case 3: return 'Riesgo medio'
    case 4: return 'Riesgo alto'
    case 5: return 'Irrecuperable'
    case 6: return 'Irrecuperable por disposición técnica'
    default: return `Situación ${situation}`
  }
}
