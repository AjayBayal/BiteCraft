import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { readApi, writeApi, type Account, type Session } from './api'

function useAccountState() {
  const [user, setUser] = useState<Account | null>(null)
  const [whatsappNumber, setWhatsAppNumber] = useState('')
  const [status, setStatus] = useState<'loading' | 'ready' | 'offline'>('loading')
  const latest = useRef(0)

  async function refresh() {
    const requestId = ++latest.current
    setStatus('loading')
    try {
      const response = await readApi<Session>('session/')
      if (requestId === latest.current) {
        setUser(response.user)
        setWhatsAppNumber(response.whatsappNumber)
        setStatus('ready')
      }
    } catch {
      if (requestId === latest.current) { setUser(null); setStatus('offline') }
    }
  }

  useEffect(() => { void refresh() }, [])

  async function change(path: string, body?: object) {
    ++latest.current
    const response = await writeApi<Session>(path, body)
    setUser(response.user)
    setWhatsAppNumber(response.whatsappNumber)
    setStatus('ready')
    return response.user
  }
  return { user, status, refresh, change, whatsappNumber }
}

const AccountContext = createContext<ReturnType<typeof useAccountState> | null>(null)

export function AccountProvider({ children }: { children: ReactNode }) {
  const account = useAccountState()
  return <AccountContext.Provider value={account}>{children}</AccountContext.Provider>
}

export function useAccount() {
  const account = useContext(AccountContext)
  if (!account) throw new Error('AccountProvider is required')
  return account
}

