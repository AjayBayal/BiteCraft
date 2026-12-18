import { useEffect, useId, useRef, useState } from 'react'
import { ArrowUpRight, MessageCircle, Phone, X } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { useAccount } from '../store/account'

export function useWhatsAppLink() {
  const { whatsappNumber } = useAccount()
  return /^[1-9][0-9]{6,14}$/.test(whatsappNumber)
    ? 'https://wa.me/' + whatsappNumber + '?text=' + encodeURIComponent('Hi BiteCraft! I have a question about your snacks.')
    : null
}

function ChatIcon({ size = 24 }: { size?: number }) {
  return <span className="relative inline-grid place-items-center" aria-hidden="true">
    <MessageCircle size={size} /><Phone size={Math.round(size * 0.44)} className="absolute -mt-px" />
  </span>
}

export function WhatsAppChat() {
  const href = useWhatsAppLink()
  const [open, setOpen] = useState(false)
  const location = useLocation()
  const panelId = useId()
  const headingId = useId()
  const toggle = useRef<HTMLButtonElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)

  useEffect(() => { setOpen(false) }, [location.pathname])
  useEffect(() => { if (open) closeButton.current?.focus() }, [open])

  function close() {
    setOpen(false)
    toggle.current?.focus()
  }

  return <div className="fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-20 sm:right-6" onKeyDown={event => {
    if (event.key === 'Escape' && open) {
      event.stopPropagation()
      close()
    }
  }}>
    {open && <section id={panelId} aria-labelledby={headingId} className="absolute right-0 bottom-[calc(100%+0.65rem)] w-[min(20rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-beige bg-white shadow-xl">
      <div className="flex items-center gap-3 bg-[#075e54] px-4 py-3 text-white">
        <ChatIcon />
        <h2 id={headingId} className="grow font-body! text-base! font-semibold! text-white!">BiteCraft support</h2>
        <button type="button" ref={closeButton} onClick={close} className="grid size-9 place-items-center rounded-full text-white hover:bg-white/20 focus-visible:outline-white" aria-label="Close WhatsApp chat"><X size={18} /></button>
      </div>
      <div className="p-4">
        <p className="rounded-xl bg-[#e6f2eb] px-3 py-2 text-sm text-cocoa">Questions about a flavour, delivery or your order? Get in touch with BiteCraft.</p>
        {href ? <a href={href} target="_blank" rel="noopener noreferrer" className="mt-4 flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#067744] px-3 text-sm font-semibold text-white hover:bg-[#075e54]">
          Open WhatsApp <ArrowUpRight size={16} />
        </a> : <Link className="button secondary mt-4 w-full" to="/contact">Contact BiteCraft</Link>}
      </div>
    </section>}
    <button ref={toggle} type="button" aria-label={open ? 'Close WhatsApp support' : 'Open WhatsApp support'} aria-expanded={open} aria-controls={open ? panelId : undefined}
      onClick={() => open ? close() : setOpen(true)} className="float-right grid size-14 place-items-center rounded-full bg-[#087b48] text-white shadow-lg transition-colors hover:bg-[#075e54]">
      {open ? <X size={24} /> : <ChatIcon size={28} />}
    </button>
  </div>
}

