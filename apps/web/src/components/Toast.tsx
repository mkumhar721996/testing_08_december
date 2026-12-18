import { useEffect } from 'react'

type Props = { message: string; onDismiss: () => void }

export default function Toast({ message, onDismiss }: Props) {
  useEffect(() => {
    const timer = setTimeout(onDismiss, 5000)
    return () => clearTimeout(timer)
  }, [message, onDismiss])

  return (
    <div className="toast toast-stack" role="status">
      <span>{message}</span>
    </div>
  )
}
