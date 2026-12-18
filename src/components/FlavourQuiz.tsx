import { useState } from 'react'
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react'
import type { Product } from '../data/catalogue'
import { useCatalogue } from '../store/catalogue'
import { ProductGrid } from './product'

const steps = [
  { question: 'Who are you shopping for?', options: ['Myself or another adult', 'A child', 'The whole family'] },
  { question: 'Which flavour profile do you prefer?', options: ['Chocolate', 'Fruit', 'Nuts', 'Indian Desserts', 'Caramel', 'Vanilla', 'Surprise me'] },
  { question: 'Which texture do you enjoy?', options: ['Chewy', 'Crunchy', 'Filled', 'Shaped', 'Any texture'] },
  { question: 'What protein content or price range do you prefer?', options: ['5 g protein', '12 g protein', '18 g protein', 'Under ₹50', '₹50–₹100', 'Any range'] },
]
function recommend(products: Product[], answers: string[]) {
  const [audience, flavour, texture, range] = answers
  const eligible = products.filter(item => audience === 'A child' ? item.kind === 'kids' || item.kind === 'packs' :
    audience === 'Myself or another adult' ? item.kind === 'bars' || item.kind === 'wafers' : true)
  function score(item: Product) {
    let points = item.kind === 'packs' && audience === 'The whole family' ? 4 : 0
    if (item.profiles.some(profile => profile === flavour)) points += 7
    if (item.texture === texture) points += 4
    if (range === item.protein + ' g protein' || (range === 'Under ₹50' && item.price < 50) || (range === '₹50–₹100' && item.price >= 50 && item.price <= 100)) points += 8
    return points
  }
  return eligible.sort((a, b) => score(b) - score(a)).slice(0, 3)
}

export function FlavourQuiz() {
  const { products } = useCatalogue()
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState<string[]>([])
  if (step === steps.length) return <div className="quiz-results">
    <div className="section-heading"><div><h3>Your flavour matches</h3><p>Three picks closest to your preferences.</p></div><button className="button secondary" onClick={() => { setStep(0); setAnswers([]) }}><RotateCcw size={17} /> Retake quiz</button></div>
    <ProductGrid products={recommend(products, answers)} className="quiz-grid" />
    <button className="text-link" onClick={() => setStep(step - 1)}><ArrowLeft size={17} /> Back to last answer</button>
  </div>
  const { question, options } = steps[step]
  return <div className="quiz-panel">
    <div className="quiz-progress"><span>Question {step + 1} of {steps.length}</span><progress aria-label="Quiz progress" value={step + 1} max={steps.length} /></div>
    <fieldset key={step}><legend>{question}</legend><div className="quiz-options">{options.map(option => <label key={option}>
      <input type="radio" name={'flavour-quiz-' + step} checked={answers[step] === option} onChange={() => {
        const next = [...answers]
        next[step] = option
        setAnswers(next)
      }} />{option}
    </label>)}</div></fieldset>
    <div className="step-actions">
      {step > 0 && <button className="button secondary" onClick={() => setStep(step - 1)}><ArrowLeft size={17} /> Back</button>}
      <button className="button brown" disabled={!answers[step]} onClick={() => setStep(step + 1)}>{step === steps.length - 1 ? 'See my matches' : 'Next question'} <ArrowRight size={17} /></button>
    </div>
  </div>
}

