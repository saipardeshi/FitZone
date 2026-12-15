import { Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button, IconButton } from './Button'

/**
 * Delete button that asks once: the first tap arms it ("Delete?"), the second tap within 3 s confirms.
 */
export function ConfirmButton({ label = 'Delete', onConfirm, loading = false }) {
  const [armed, setArmed] = useState(false)

  useEffect(() => {
    if (!armed) return undefined
    const timer = setTimeout(() => setArmed(false), 3000)
    return () => clearTimeout(timer)
  }, [armed])

  if (armed || loading) {
    return (
      <Button
        variant="danger"
        size="sm"
        icon={Trash2}
        loading={loading}
        onClick={() => {
          setArmed(false)
          onConfirm()
        }}
      >
        Delete?
      </Button>
    )
  }
  return <IconButton label={label} icon={Trash2} size="icon-sm" onClick={() => setArmed(true)} />
}
