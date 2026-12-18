import { promotion, money } from './pricing'

export const founders = [
  { name: 'Ajay K. Bayal', role: 'Co-founder' },
  { name: 'Mahak Bhutada', role: 'Founder' },
  { name: 'Mayur Kumar Kotriwal', role: 'Co-founder' },
]

export const questions = [
  ['How much protein is in each snack?', 'The concept targets are 18 g per 60 g adult protein bar, 12 g per 45 g protein wafer bar and 5 g per 30 g Bini pouch.'],
  ['Are BiteCraft snacks vegetarian?', 'The range is designed as vegetarian product concepts. Final ingredients and packaging declarations are pending.'],
  ['What’s inside the Bini Value Pack?', 'Ten individually wrapped snacks, two of each Bini flavour, and a printed Bini Jungle Maze inside the box. Each pouch contains one shaped snack.'],
  ['How much does shipping cost?', 'The demo adds ' + money(promotion.shipping) + ' standard shipping, with free shipping from ' + money(promotion.freeShipping) + ' in merchandise before discounts.'],
  ['Can I pay for a real order?', 'This storefront simulates checkout for the academic concept. No payment is collected and demo orders are not dispatched.'],
  ['Where can I find ingredient and allergen information?', 'Product pages show the information available for each concept. Complete ingredient lists and allergen declarations are pending.'],
] as const

export const policies = {
  shipping: { title: 'Shipping Policy', sections: [
    ['Demo delivery', 'Checkout validates Indian six-digit PIN codes and simulates delivery charges. Orders placed through this storefront are not dispatched.'],
    ['Delivery charges', 'Standard shipping is ' + money(promotion.shipping) + '. Merchandise subtotals of ' + money(promotion.freeShipping) + ' or more qualify for free shipping before coupon discounts.'],
  ] },
  returns: { title: 'Return and Refund Policy', sections: [
    ['Demo orders', 'The store records a simulated order reference. No money changes hands and no products are delivered, so demo orders are ineligible for returns or refunds.'],
    ['Order questions', 'Use the demo contact form to try the support experience. Include the demo order reference if you have one.'],
  ] },
  privacy: { title: 'Privacy Policy', sections: [
    ['Shopping preferences', 'This browser stores cart contents, wishlist items, recently viewed products, coupon settings and non-personal demo order summaries locally.'],
    ['Accounts', 'The BiteCraft server stores your name, email, phone number and a hashed password. A session cookie keeps you signed in on this browser.'],
    ['Forms and checkout', 'Form details stay in memory during the current interaction. Contact and newsletter submissions are simulated, and checkout details are discarded after the session or order. No real payment information is collected.'],
  ] },
  terms: { title: 'Terms and Conditions', sections: [
    ['Academic product concept', 'BiteCraft is a student-led product concept. The product imagery, specifications and nutritional claims are illustrative.'],
    ['Pricing and orders', 'Prices are displayed in Indian rupees and are inclusive of taxes for the demonstration. Checkout is simulated and does not establish a purchase contract.'],
  ] },
} as const

