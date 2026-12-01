import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react'
import type { SortState } from '../data/tableSorting'

export function SortableHeader<Key extends string>({
  label,
  sortKey,
  sort,
  onSort,
}: {
  label: string
  sortKey: Key
  sort: SortState<Key> | null
  onSort: (key: Key) => void
}) {
  const direction = sort?.key === sortKey ? sort.direction : null
  const Icon = direction === 'asc' ? ArrowUp : direction === 'desc' ? ArrowDown : ArrowUpDown
  const nextDirection = direction === 'asc' ? 'descendente' : 'ascendente'

  return (
    <th aria-sort={direction === 'asc' ? 'ascending' : direction === 'desc' ? 'descending' : 'none'}>
      <button
        aria-label={`Ordenar por ${label} ${nextDirection}`}
        aria-pressed={direction !== null}
        className="sortable-header"
        onClick={() => onSort(sortKey)}
        type="button"
      >
        {label}<Icon aria-hidden="true" size={11} />
      </button>
    </th>
  )
}
