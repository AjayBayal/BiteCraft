import { useEffect, useRef, useState } from 'react'
import { ArrowRight, ArrowUpRight, Check, Compass, Flag, Layers3, MapPin, MessageCircle, Package, Store, UsersRound } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { founders, policies, questions } from '../data/content'
import { Breadcrumb, Empty, FAQAccordion, PageHeading, usePageTitle } from '../components/common'
import { FlavourQuiz } from '../components/FlavourQuiz'
import { useWhatsAppLink } from '../components/WhatsAppChat'

const innovations = [
  { title: 'Dessert-style bars', text: 'Think saffron-pistachio kulfi, chocolate lava centres and marble swirls.', image: '/assets/products/kesar-pista-kulfi/styled.webp', to: '/protein-bars' },
  { title: 'Fruit and crunch', text: 'Crispy wafer layers with mango or strawberry cream-style centres.', image: '/assets/products/mango-cream/styled.webp', to: '/protein-wafers' },
  { title: 'Bini’s playful shapes', text: 'Five shapes and flavours, plus a printed jungle maze in the assorted box.', image: '/assets/banners/mobile-art/06-value-pack.webp', to: '/bini' },
]

export function AboutPage() {
  usePageTitle('Our story')
  return <div className="pb-16">
    <div className="wrap pt-6"><Breadcrumb trail={['Our Story']} /></div>
    <section className="wrap mt-5 grid overflow-hidden rounded-3xl border border-beige bg-paper md:grid-cols-2">
      <div className="flex flex-col items-start justify-center p-6 sm:p-10 lg:p-14">
        <p className="eyebrow">Our story · Jaipur, India</p>
        <h1 className="mt-3">From Jaipur,<br />with good taste.</h1>
        <p className="mt-4 max-w-md">At Taxila Business School, three management students wondered what a protein snack would taste like if it started with a favourite dessert. BiteCraft grew from that question.</p>
        <Link className="button primary mt-6" to="/shop">Explore our snacks <ArrowRight size={18} /></Link>
      </div>
      <img className="h-full min-h-60 w-full object-cover" src="/assets/banners/mobile-art/04-indian-mithai.webp" alt="BiteCraft’s Kesar Pista Kulfi and Gajar Ka Halwa protein bars" width="900" height="585" />
    </section>
    <div className="wrap grid gap-8 py-12 lg:grid-cols-2 lg:gap-14 lg:py-16">
      <section className="border-l-4 border-orange pl-5 sm:pl-7"><h2 className="text-[clamp(28px,3.1vw,42px)]!">The problem we identified</h2><p className="mt-3 max-w-xl">The team wanted protein snacks that felt at home in an everyday snack break. Familiar flavours, accessible prices and different textures gave us a place to start.</p></section>
      <section className="border-l-4 border-gold pl-5 sm:pl-7"><h2 className="text-[clamp(28px,3.1vw,42px)]!">How BiteCraft started</h2><p className="mt-3 max-w-xl">We started with familiar mithai such as kesar pista kulfi and gajar ka halwa. The range grew to include international desserts, fruit wafers and shaped snacks for the Bini range.</p></section>
    </div>
    <div className="wrap grid overflow-hidden rounded-3xl bg-espresso text-cream md:grid-cols-2">
      <section className="border-cream/20 p-6 sm:p-9 md:border-r"><Flag className="mb-3 text-gold" size={25} /><h2 className="text-cream!">Our mission</h2><p className="mt-3 max-w-md">Make protein snacking enjoyable and accessible through familiar flavours and textures people look forward to eating.</p></section>
      <section className="border-t border-cream/20 p-6 sm:p-9 md:border-t-0"><Compass className="mb-3 text-gold" size={25} /><h2 className="text-cream!">Our vision</h2><p className="mt-3 max-w-md">Build an Indian snack brand families can discover online and find in local stores.</p></section>
    </div>
    <section className="wrap section">
      <div className="section-heading"><div><p className="eyebrow"><Layers3 size={17} /> Product innovation</p><h2 className="mt-2">Different bites for different tastes.</h2></div></div>
      <div className="grid gap-4 sm:grid-cols-3">{innovations.map(item => <Link to={item.to} key={item.to} className="group overflow-hidden rounded-2xl border border-beige bg-paper">
        <img className="aspect-[3/2] w-full object-cover motion-safe:transition-transform motion-safe:group-hover:scale-[1.025]" src={item.image} alt="" loading="lazy" />
        <div className="p-5"><h3 className="flex items-center justify-between gap-2">{item.title}<ArrowRight size={17} /></h3><p className="mt-2 text-sm text-muted">{item.text}</p></div>
      </Link>)}</div>
    </section>
    <section className="border-y border-beige bg-paper py-10 lg:py-14">
      <div className="wrap grid items-start gap-6 lg:grid-cols-[0.9fr_1.4fr]">
        <div><h2>Our founders</h2><p className="mt-3 max-w-xl">Three management students from Taxila Business School, Jaipur. The founding team includes one woman and two men. The proposed BiteCraft LLP structure is based on a women-led ownership concept.</p></div>
        <div className="grid gap-3 sm:grid-cols-3">{founders.map((founder, index) => <article key={index} className="rounded-2xl border border-beige bg-cream p-4">
          <span className="mb-4 grid size-10 place-items-center rounded-full bg-gold/25 text-brown"><UsersRound size={20} aria-hidden="true" /></span>
          <h3>{founder.name || 'Co-founder'}</h3><p className="mt-2 text-sm text-muted">{founder.name ? founder.role : founder.role === 'Co-founder' ? 'Taxila Business School founding team' : 'Proposed women-led ownership'}</p>
        </article>)}</div>
      </div>
    </section>
    <div className="wrap grid gap-8 pt-10 lg:grid-cols-2">
      <section><h2 className="text-3xl!">Our approach to quality</h2><p className="mt-3 max-w-xl">BiteCraft develops its recipes in Jaipur. Manufacturing and packaging are planned with third-party contract manufacturers. Final formulation and labelling are pending.</p></section>
      <section><h2 className="text-3xl!">Why we created Bini</h2><p className="mt-3 max-w-xl">Bini gives parents a range of individually portioned snacks to explore. Its assorted pack brings all five flavours together and includes a printed jungle maze.</p><Link className="text-link mt-4" to="/contact">Talk to BiteCraft <ArrowRight size={17} /></Link></section>
    </div>
  </div>
}

export function ContactPage() {
  usePageTitle('Contact us')
  const whatsappLink = useWhatsAppLink()
  const [params] = useSearchParams()
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle')
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  return <div className="wrap page"><PageHeading title="Contact us" intro="Have a question about a flavour, a product concept or a demo order?" />
    <div className="contact-layout">
      <form className="surface contact-form" onSubmit={event => {
        event.preventDefault()
        event.currentTarget.reset()
        setStatus('sending')
        timer.current = setTimeout(() => setStatus('sent'), 400)
      }}>
        <h2>Send a demo message</h2>
        <label className="field">Name<input type="text" required pattern=".*\S.*" /></label>
        <label className="field">Email<input type="email" required /></label>
        <label className="field">Topic<select required defaultValue={params.get('topic') === 'review' ? 'Customer feedback' : ''}><option value="">Choose a topic</option><option>Product question</option><option>Demo order</option><option>Customer feedback</option><option>Brand and retail</option><option>Something else</option></select></label>
        <label className="field">Message<textarea required rows={5} minLength={5} maxLength={1200} /></label>
        <button className="button primary" type="submit" disabled={status === 'sending'}>{status === 'sending' ? 'Submitting…' : 'Send message'} <ArrowRight size={17} /></button>
        {status === 'sent' && <p className="form-success" role="status"><Check size={18} /> Demo message submitted.</p>}
      </form>
      <aside className="grid min-w-0 gap-4" aria-labelledby="customer-support">
        <section className="rounded-2xl bg-espresso p-5 text-cream sm:p-6">
          <MessageCircle className="mb-2 text-gold" size={24} aria-hidden="true" />
          <h2 id="customer-support" className="text-3xl! text-cream!">Customer support</h2>
          <p className="mt-2 text-sm text-beige">Get help choosing a flavour, finding information about ingredients or checking how demo delivery works.</p>
          {whatsappLink && <a href={whatsappLink} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full bg-[#067744] px-4 text-sm font-semibold text-white hover:bg-[#075e54]">Chat on WhatsApp <ArrowUpRight size={16} /></a>}
        </section>
        <section className="surface grid gap-4">
          <div className="flex items-start gap-3"><Package size={20} className="mt-0.5 text-rust" aria-hidden="true" /><div><h3>Help with an order</h3><p className="mt-1 text-sm text-muted">Include your demo order reference if you have one. You can find it in your order history.</p><Link to="/faq" className="text-link mt-2">Read the FAQs <ArrowRight size={15} /></Link></div></div>
          <div className="flex items-start gap-3 border-t border-beige pt-4"><Store size={20} className="mt-0.5 text-rust" aria-hidden="true" /><div><h3>Retail and partnerships</h3><p className="mt-1 text-sm text-muted">Choose Brand and retail in the form. Tell us about your business, your city and the BiteCraft range you’re interested in.</p></div></div>
          <div className="flex items-start gap-3 border-t border-beige pt-4"><MapPin size={20} className="mt-0.5 text-rust" aria-hidden="true" /><div><h3>Based in Jaipur</h3><p className="mt-1 text-sm text-muted">A student-led concept from Taxila Business School, Jaipur, Rajasthan.</p></div></div>
        </section>
      </aside>
    </div>
  </div>
}

export function FAQPage() {
  usePageTitle('FAQs')
  return <div className="wrap page reading-page"><PageHeading title="FAQs" intro="Answers about the range, shipping and simulated checkout." /><FAQAccordion items={questions} /><Link className="text-link" to="/contact">Contact us <ArrowRight size={17} /></Link></div>
}

export function PolicyPage({ policy }: { policy: keyof typeof policies }) {
  const content = policies[policy]
  usePageTitle(content.title)
  return <div className="wrap page reading-page"><PageHeading title={content.title} />{content.sections.map(([title, text]) => <section key={title}><h2>{title}</h2><p>{text}</p></section>)}</div>
}

export function QuizPage() {
  usePageTitle('Find your flavour')
  return <div className="wrap page quiz-page"><PageHeading title="Find your flavour" intro="Tell us what you enjoy and explore up to three BiteCraft picks." /><FlavourQuiz /></div>
}

export function NotFound() {
  usePageTitle('Page not found')
  return <div className="wrap page"><PageHeading title="Page not found" /><Empty title="This flavour of page went missing." message="Explore all the snacks in the BiteCraft shop." action="Shop all snacks" /></div>
}

