import { Download, FileSpreadsheet } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { useToast } from '../../components/ui/Toast'
import { downloadCsv } from '../../lib/api'
import { formatDate } from '../../lib/dates'

const TYPES = [
  { id: 'meals', label: 'Meals' },
  { id: 'workouts', label: 'Workouts' },
  { id: 'expenses', label: 'Expenses' },
  { id: 'weights', label: 'Weight' },
]

/** CSV downloads for the report's date range (opens in Excel / Google Sheets). */
export function ExportCard({ from, to }) {
  const toast = useToast()
  const [busy, setBusy] = useState(null)

  const download = async (type) => {
    setBusy(type)
    try {
      await downloadCsv(type, from, to)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusy(null)
    }
  }

  return (
    <Card>
      <CardHeader
        title="Export CSV"
        subtitle={from && to ? `${formatDate(from)} – ${formatDate(to)}` : 'Your data as spreadsheets'}
        icon={FileSpreadsheet}
      />
      <div className="grid grid-cols-2 gap-2">
        {TYPES.map((t) => (
          <Button key={t.id} variant="secondary" icon={Download} loading={busy === t.id} disabled={!from} onClick={() => download(t.id)}>
            {t.label}
          </Button>
        ))}
      </div>
    </Card>
  )
}
