export type SortDirection = 'asc' | 'desc'
export type SortValue = string | number | boolean | null | undefined
export type SortState<Key extends string> = {
  key: Key
  direction: SortDirection
}

export function nextSortState<Key extends string>(
  current: SortState<Key> | null,
  key: Key,
): SortState<Key> {
  return {
    key,
    direction: current?.key === key && current.direction === 'asc' ? 'desc' : 'asc',
  }
}

export function sortRows<T, Key extends string>(
  rows: readonly T[],
  sort: SortState<Key> | null,
  getValue: (row: T, key: Key) => SortValue,
): T[] {
  if (!sort) return [...rows]

  return rows
    .map((row, index) => ({ row, index }))
    .sort((left, right) => {
      const leftValue = getValue(left.row, sort.key)
      const rightValue = getValue(right.row, sort.key)

      if (leftValue == null || rightValue == null) {
        if (leftValue == null && rightValue == null) return left.index - right.index
        return leftValue == null ? 1 : -1
      }

      let comparison: number
      if (typeof leftValue === 'number' && typeof rightValue === 'number') {
        comparison = leftValue - rightValue
      } else if (typeof leftValue === 'boolean' && typeof rightValue === 'boolean') {
        comparison = Number(leftValue) - Number(rightValue)
      } else {
        comparison = String(leftValue).localeCompare(String(rightValue), 'es', {
          numeric: true,
          sensitivity: 'base',
        })
      }

      if (comparison === 0) return left.index - right.index
      return sort.direction === 'asc' ? comparison : -comparison
    })
    .map(({ row }) => row)
}
