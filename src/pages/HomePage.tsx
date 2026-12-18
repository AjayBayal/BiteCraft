import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Banknote, CirclePause, CirclePlay, Quote, Tag, Truck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { categories, featuredIds, type Kind } from '../data/catalogue'
import { questions } from '../data/content'
import { money, promotion } from '../data/pricing'
import { FAQAccordion, usePageTitle } from '../components/common'
import { ProductGrid } from '../components/product'
import { FlavourQuiz } from '../components/FlavourQuiz'
import { useCatalogue } from '../store/catalogue'

interface BannerData {
  asset: string
  label: string
  lines: [string, string]
  description: string
  extra?: string
  type: Kind
  cta: string
  to: string
}
const banners: BannerData[] = [
  { asset: '01-protein-bars', label: categories.bars.name, lines: ['Big on Taste.', 'Packed with Goodness.'], description: 'Delicious protein bars and crispy wafers for every generation.', extra: categories.bars.protein + ' g protein per ' + categories.bars.weight + ' g bar', type: 'bars', cta: 'Shop Protein Bars', to: categories.bars.path },
  { asset: '02-protein-wafers', label: categories.wafers.name, lines: ['Crisp Layers.', 'Fruity Centres.'], description: 'Strawberry Cream & Mango Cream.', extra: categories.wafers.protein + ' g protein per ' + categories.wafers.weight + ' g wafer bar', type: 'wafers', cta: 'Shop Wafers', to: categories.wafers.path },
  { asset: '03-bini-hero', label: 'BiteCraft Bini', lines: ['Little Bites.', 'Big Smiles.'], description: 'Five playful shapes for little snack breaks.', extra: categories.kids.protein + ' g protein per ' + categories.kids.weight + ' g pouch', type: 'kids', cta: 'Explore Bini', to: categories.kids.path },
]

function BannerPicture({ banner, first = false }: { banner: BannerData; first?: boolean }) {
  return <picture className="banner-picture">
    <source media="(max-width: 960px)" srcSet={'/assets/banners/mobile-art/' + banner.asset + '.webp'} />
    <img src={'/assets/banners/backgrounds/' + banner.asset + '.webp'} alt="" width={1920} height={768} loading={first ? 'eager' : 'lazy'} fetchPriority={first ? 'high' : 'auto'} />
  </picture>
}
function BannerCopy({ banner }: { banner: BannerData }) {
  return <div className="banner-copy">
    <p className="eyebrow"><span className="eyebrow-dot" />{banner.label}</p>
    <h1>{banner.lines[0]} <span>{banner.lines[1]}</span></h1>
    <p className="banner-description">{banner.description}</p>
    {banner.extra && <p className="banner-extra">{banner.extra}</p>}
    <div className="banner-actions"><Link className="button primary" to={banner.to}>{banner.cta}<ArrowRight size={18} /></Link></div>
  </div>
}

export function HeroCarousel() {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [hover, setHover] = useState(false)
  const [focus, setFocus] = useState(false)
  const touch = useRef(0)
  const slides = banners
  useEffect(() => {
    const preference = matchMedia('(prefers-reduced-motion: reduce)')
    function change(event: MediaQueryListEvent) { if (event.matches) setPaused(true) }
    preference.addEventListener('change', change)
    return () => preference.removeEventListener('change', change)
  }, [])
  useEffect(() => {
    if (hover || focus || paused) return
    const timer = setTimeout(() => setIndex(value => (value + 1) % 3), 5000)
    return () => clearTimeout(timer)
  }, [index, hover, focus, paused])
  function move(delta: number) { setIndex(value => (value + delta + slides.length) % slides.length) }
  return <section className={'hero hero-' + slides[index].type} aria-label="Featured ranges" aria-roledescription="carousel"
    onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)} onFocus={() => setFocus(true)}
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget as Node)) setFocus(false) }}
    onTouchStart={event => { touch.current = event.touches[0].clientX }}
    onTouchEnd={event => { const delta = event.changedTouches[0].clientX - touch.current; if (Math.abs(delta) > 48) move(delta < 0 ? 1 : -1) }}>
    <div className="hero-slides" aria-live={paused || focus || hover ? 'polite' : 'off'}>
      {slides.map((banner, slide) => <div key={banner.asset} className="hero-slide" hidden={slide !== index} role="group" aria-roledescription="slide" aria-label={(slide + 1) + ' of ' + slides.length}>
        <BannerPicture banner={banner} first={slide === 0} /><div className="wrap hero-inner"><BannerCopy banner={banner} /></div>
      </div>)}
    </div>
    <div className="wrap hero-controls">
      <div className="slide-dots" aria-label="Choose slide">{slides.map((banner, slide) => <button key={banner.asset} type="button" aria-label={'Show ' + banner.label} aria-current={index === slide ? 'true' : undefined} onClick={() => setIndex(slide)}><span /></button>)}</div>
      <div className="slide-arrows">
        <button className="icon-button" type="button" aria-label={paused ? 'Play carousel' : 'Pause carousel'} onClick={() => setPaused(value => !value)}>{paused ? <CirclePlay size={18} /> : <CirclePause size={18} />}</button>
        <button className="icon-button" type="button" aria-label="Previous slide" onClick={() => move(-1)}><ArrowLeft size={18} /></button>
        <button className="icon-button" type="button" aria-label="Next slide" onClick={() => move(1)}><ArrowRight size={18} /></button>
      </div>
    </div>
  </section>
}

const benefits = [
  { Icon: Tag, title: 'A little extra off', description: 'Use ' + promotion.code + ' for ' + promotion.discount * 100 + '% off from ' + money(promotion.minimum) + '.' },
  { Icon: Banknote, title: 'Cash on delivery', description: 'Available as a demo checkout option.' },
  { Icon: Truck, title: 'Free shipping', description: 'On orders of ' + money(promotion.freeShipping) + ' or more.' },
]

const exampleReviews = [
  { display_name: 'Sample review', product: 'Biscoff Cheesecake', quote: 'The caramelised biscuit flavour is the first thing I would reach for with an afternoon coffee.' },
  { display_name: 'Sample review', product: 'Mango Cream', quote: 'A crispy wafer and a mango cream centre sound like a good change from my usual chocolate snack.' },
  { display_name: 'Sample review', product: 'Bini Assorted Value Pack', quote: 'I like the idea of trying all five flavours and keeping the jungle maze for after snack time.' },
]

function CustomerReviews() {
  const { reviews } = useCatalogue()
  return <section className="wrap section" aria-labelledby="customer-reviews">
    <div className="section-heading">
      <div><h2 id="customer-reviews">Customer reviews</h2>
        {reviews.length === 0 && <p>Illustrative feedback for the presentation. Approved customer reviews will appear here.</p>}
      </div>
      <Link className="text-link" to="/contact?topic=review">Share feedback <ArrowRight size={17} /></Link>
    </div>
    <div className="grid gap-4 md:grid-cols-3">
      {(reviews.length ? reviews.slice(0, 3) : exampleReviews).map(review => <figure key={review.product + review.display_name} className="m-0 flex flex-col rounded-2xl border border-beige bg-paper p-5 sm:p-6">
        <Quote size={22} className="mb-3 text-rust" aria-hidden="true" />
        <blockquote className="mb-4 grow text-brown">“{review.quote}”</blockquote>
        <figcaption className="border-t border-beige pt-3 text-sm"><strong className="block text-brown">{review.product}</strong><span className="text-muted">{review.display_name}</span></figcaption>
      </figure>)}
    </div>
  </section>
}

export function HomePage() {
  usePageTitle('')
  const { byId, products } = useCatalogue()
  const featured = featuredIds.flatMap(id => byId[id] ? [byId[id]!] : [])
  featured.push(...products.filter(item => !featuredIds.includes(item.id)).slice(0, 3 - featured.length))
  return <>
    <HeroCarousel />
    <section className="border-b border-beige bg-paper" aria-label="BiteCraft shopping benefits">
      <div className="wrap grid grid-cols-2 gap-x-5 gap-y-5 py-6 sm:py-8 lg:grid-cols-4">
        {benefits.map(({ Icon, title, description }) => <div className="flex flex-col gap-2 sm:flex-row sm:items-start" key={title}>
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-gold/25 text-brown"><Icon size={20} aria-hidden="true" /></span>
          <div><h2 className="font-body! text-[0.95rem]! font-semibold!">{title}</h2><p className="mt-1 text-[0.79rem] leading-relaxed text-muted">{description}</p></div>
        </div>)}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
          <img src="/assets/logos/made-in-india.svg" alt="" width="40" height="40" className="size-10 shrink-0" />
          <div><h2 className="font-body! text-[0.95rem]! font-semibold! tracking-wide">MADE IN INDIA</h2><p className="mt-1 text-[0.79rem] leading-relaxed text-muted">Snack concepts developed in Jaipur.</p></div>
        </div>
      </div>
    </section>
    <section className="bg-cream"><div className="wrap max-w-[1080px] py-[clamp(34px,4vw,64px)]">
      <div className="section-heading"><div><h2>Featured Flavours</h2><p>From dessert-inspired bars to fruity wafers and little Bini bites.</p></div><Link className="text-link" to="/shop">Shop all flavours <ArrowRight size={18} /></Link></div>
      <ProductGrid className="feature-grid gap-3! sm:gap-5!" products={featured} />
    </div></section>
    <section className="quiz-section"><div className="wrap section"><div className="section-heading"><div><h2>Find Your Flavour</h2><p>Answer four questions to find a snack that suits your taste.</p></div><Link className="text-link" to="/flavour-quiz">Open the quiz <ArrowRight size={18} /></Link></div><FlavourQuiz /></div></section>
    <CustomerReviews />
    <section className="wrap section home-faq"><div className="section-heading"><h2>A few good questions</h2><Link className="text-link" to="/faq">View all FAQs <ArrowRight size={18} /></Link></div><FAQAccordion items={questions.slice(0, 4)} /></section>
  </>
}

