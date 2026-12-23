import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts'
import { formatRupiah, formatRupiahShort } from '../lib/format'

export default function CategoryPie({ data }) {
  if (!data.length) {
    return (
      <div className="empty-state">
        
        <p>Belum ada pengeluaran konsumtif bulan ini.</p>
      </div>
    )
  }

  return (
    <div className="pie" style={{ width: '100%', height: 220 }}>
      <div className="pie-mid"><small>Belanja</small><b>{formatRupiahShort(data.reduce((a, d) => a + d.value, 0))}</b></div>
      <ResponsiveContainer>
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={64}
            outerRadius={85}
            paddingAngle={2}
            cornerRadius={5}
          >
            {data.map((entry, i) => (
              <Cell key={i} fill={entry.tone || entry.color} stroke="none" />
            ))}
          </Pie>
          <Tooltip
            formatter={(value, name) => [formatRupiah(value), name]}
            contentStyle={{ background: 'var(--surface)', border: 0, borderRadius: 14, boxShadow: '0 6px 20px rgba(40,20,50,.18)', fontSize: 12.5 }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  )
}
