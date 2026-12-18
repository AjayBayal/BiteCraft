import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { useAccount } from '../store/account'

export function PasswordInput({ label, name, autoComplete, requiredLength = false }: {
  label: string; name: string; autoComplete: string; requiredLength?: boolean
}) {
  const [show, setShow] = useState(false)
  return <div className="field">
    <label htmlFor={name}>{label}</label>
    <div className="relative">
      <input id={name} name={name} type={show ? 'text' : 'password'} autoComplete={autoComplete} required minLength={requiredLength ? 10 : undefined} maxLength={128} className="pr-12!" />
      <button type="button" className="icon-button absolute! top-1/2 right-1 -translate-y-1/2" aria-label={(show ? 'Hide ' : 'Show ') + label.toLowerCase()} onClick={() => setShow(!show)}>
        {show ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  </div>
}

export function useAccountForm() {
  const { change } = useAccount()
  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState<{ message: string; error?: boolean } | null>(null)
  async function submit(path: string, body?: object, message?: string) {
    setBusy(true)
    setFeedback(null)
    try {
      const user = await change(path, body)
      if (message) setFeedback({ message })
      return { user }
    } catch (error) {
      setFeedback({ message: error instanceof Error ? error.message : 'Try again.', error: true })
      return null
    } finally {
      setBusy(false)
    }
  }
  function report(message: string) { setFeedback({ message, error: true }) }
  return { submit, busy, feedback, report }
}

export function Feedback({ value }: { value: ReturnType<typeof useAccountForm>['feedback'] }) {
  if (!value) return null
  return <p className={value.error ? 'form-error mt-3' : 'form-success mt-3'} role={value.error ? 'alert' : 'status'}>{value.message}</p>
}
