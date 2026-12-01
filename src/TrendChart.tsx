import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatMoney } from './data/reportUtils'

export default function TrendChart({ data }: { data: { period: string; total: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 14, right: 12, left: 8, bottom: 0 }}>
        <defs>
          <linearGradient id="debtFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#5068e8" stopOpacity={0.18} />
            <stop offset="100%" stopColor="#5068e8" stopOpacity={0.01} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke="#edf0f5" strokeDasharray="3 5" vertical={false} />
        <XAxis
          dataKey="period"
          tickLine={false}
          axisLine={false}
          tick={{ fill: '#8b94a5', fontSize: 10 }}
          tickFormatter={(value) => String(value).slice(0, 2)}
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          tick={{ fill: '#8b94a5', fontSize: 11 }}
          tickFormatter={(value) => `${(value / 1000000).toFixed(1)}M`}
          width={48}
        />
        <Tooltip
          contentStyle={{
            border: '1px solid #e8ebf1',
            borderRadius: 10,
            boxShadow: '0 8px 24px rgba(26,39,68,.10)',
            fontSize: 12,
          }}
          formatter={(value) => [formatMoney(Number(value)), 'Deuda total']}
          labelFormatter={(value) => String(value)}
        />
        <Area
          type="monotone"
          dataKey="total"
          stroke="#5068e8"
          strokeWidth={2.5}
          fill="url(#debtFill)"
          activeDot={{ r: 5, fill: '#5068e8', stroke: '#fff', strokeWidth: 3 }}
        />
      </AreaChart>
    </ResponsiveContainer>
  )
}
