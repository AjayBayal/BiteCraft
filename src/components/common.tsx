import { useEffect, useRef, type ComponentProps, type ReactNode } from 'react'
import { ArrowRight, Check, ChevronDown, ChevronRight, Minus, Plus, Search, ShoppingBag, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useShop } from '../store/shop'

export function SearchField(props: Omit<ComponentProps<'input'>, 'type' | 'className'>) {
  return <label className="group flex min-w-0 flex-1 cursor-text items-center gap-2 rounded-xl border border-beige bg-white pl-3.5 text-brown transition-colors hover:border-rust focus-within:border-rust focus-within:ring-2 focus-within:ring-rust/25 max-[600px]:basis-full">
    <Search size={19} aria-hidden="true" className="transition-colors group-focus-within:text-rust" />
    <input {...props} type="search" className="w-full min-w-0 flex-1 border-0! bg-transparent! pl-0! outline-none! focus-visible:outline-none!" />
  </label>
}

export function Breadcrumb({ trail }: { trail: (string | [string, string])[] }) {
  return <nav className="breadcrumbs" aria-label="Breadcrumb">
    <Link to="/">Home</Link>{trail.map(item => <span key={typeof item === 'string' ? item : item[0]}>
      <ChevronRight size={13} aria-hidden="true" />{typeof item === 'string' ? <span aria-current="page">{item}</span> : <Link to={item[1]}>{item[0]}</Link>}
    </span>)}
  </nav>
}
export function PageHeading({ title, intro, trail = [title] }: { title: string; intro?: string; trail?: (string | [string, string])[] }) {
  return <div className="page-heading"><Breadcrumb trail={trail} /><h1>{title}</h1>{intro && <p>{intro}</p>}</div>
}
export function Empty({ title, message, action = 'Continue shopping', to = '/shop' }: { title: string; message: string; action?: string; to?: string }) {
  return <div className="empty"><ShoppingBag size={34} aria-hidden="true" /><h2>{title}</h2><p>{message}</p><Link className="button primary" to={to}>{action}<ArrowRight size={17} /></Link></div>
}
export function QuantitySelector({ value, onChange, label = 'Quantity' }: { value: number; onChange: (value: number) => void; label?: string }) {
  return <div className="quantity" role="group" aria-label={label}>
    <button type="button" aria-label="Decrease quantity" disabled={value <= 1} onClick={() => onChange(value - 1)}><Minus size={16} /></button>
    <output aria-label={label}>{value}</output>
    <button type="button" aria-label="Increase quantity" onClick={() => onChange(value + 1)}><Plus size={16} /></button>
  </div>
}
export function FAQAccordion({ items }: { items: readonly (readonly [string, ReactNode])[] }) {
  return <div className="accordion">{items.map(([question, answer]) => <details key={question}>
    <summary>{question}<ChevronDown size={18} aria-hidden="true" /></summary><div>{answer}</div>
  </details>)}</div>
}
export function Dialog({ title, close, children, variant = '' }: { title: string; close: () => void; children: ReactNode; variant?: string }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      dialog?.close()
      document.body.style.overflow = previous
    }
  }, [])
  return <dialog ref={ref} className={'dialog ' + variant} aria-label={title} onCancel={event => { event.preventDefault(); close() }} onClick={event => {
    if (event.target !== event.currentTarget) return
    const rect = event.currentTarget.getBoundingClientRect()
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) close()
  }}>
    <div className="dialog-head"><h2>{title}</h2><button type="button" className="icon-button" aria-label="Close" onClick={close}><X size={23} /></button></div>
    {children}
  </dialog>
}
export function ToastNotification() {
  const { toast } = useShop()
  return <div className="toast-region" role="status" aria-live="polite">{toast && <div className="toast" key={toast}><Check size={18} />{toast}<Link to="/cart">View bag</Link></div>}</div>
}
export function usePageTitle(title: string) {
  useEffect(() => { document.title = title ? title + ' | BiteCraft' : 'BiteCraft | Crafted for Taste. Made for Goodness.' }, [title])
}

