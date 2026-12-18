export const pricing = { bars: 89, wafers: 59, kids: 25, packs: 199 } as const
export const promotion = { code: 'BITE10', discount: 0.1, minimum: 299, freeShipping: 499, shipping: 49 }

export function money(value: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
  }).format(value)
}

export function totals(subtotal: number, coupon = '') {
  const eligible = coupon.trim().toUpperCase() === promotion.code && subtotal >= promotion.minimum
  const discount = eligible ? Math.round(subtotal * promotion.discount * 100) / 100 : 0
  const shipping = subtotal > 0 && subtotal < promotion.freeShipping ? promotion.shipping : 0
  return { subtotal, discount, shipping, total: Math.round((subtotal - discount + shipping) * 100) / 100 }
}

