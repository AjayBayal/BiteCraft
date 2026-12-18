import { pricing } from './pricing'

export const categories = {
  bars: { name: 'Adult Protein Bars', singular: 'Protein Bar', path: '/protein-bars', weight: 60, protein: 18, sugar: 'Zero Added Sugar' },
  wafers: { name: 'Protein Wafer Bars', singular: 'Protein Wafer Bar', path: '/protein-wafers', weight: 45, protein: 12, sugar: 'Zero Added Sugar' },
  kids: { name: 'Kids Protein Snacks', singular: 'Kids Protein Snack', path: '/bini', weight: 30, protein: 5, sugar: 'Low Sugar' },
  packs: { name: 'Value Packs', singular: 'Assorted Value Pack', path: '/bini?type=packs', weight: 300, protein: 5, sugar: 'Low Sugar' },
} as const
export type Kind = keyof typeof categories

export const collections = [
  { id: 'chocolate-dessert', name: 'Chocolate & Dessert', lead: 'biscoff-cheesecake', tint: '#f6e0c6' },
  { id: 'indian-mithai', name: 'Indian Mithai & Dessert', lead: 'kesar-pista-kulfi', tint: '#f6e6b8' },
  { id: 'fruit-wafer', name: 'Fruit Wafer', lead: 'mango-cream', tint: '#fde4b5' },
  { id: 'nut-crunch', name: 'Nut & Crunch', lead: 'almond-cranberry', tint: '#ecdfcb' },
  { id: 'lava-fill', name: 'Lava-Fill', lead: 'chocolate-lava', tint: '#ecd0ba' },
  { id: 'marble', name: 'Marble', lead: 'strawberry-chocolate', tint: '#f8dbe3' },
  { id: 'bitecraft-bini', name: 'BiteCraft Bini', lead: 'chocozoo', tint: '#f8e596' },
] as const
export const profiles = ['Chocolate', 'Fruit', 'Nuts', 'Indian Desserts', 'Caramel', 'Vanilla'] as const
type Profile = typeof profiles[number]
type Collection = typeof collections[number]['id']

interface ProductInput {
  id: string
  name: string
  kind: Kind
  collection: Collection
  flavour?: string
  profiles: Profile[]
  texture: 'Chewy' | 'Crunchy' | 'Filled' | 'Shaped'
  description: string
  features: string[]
}
export interface Product extends Required<ProductInput> {
  slug: string
  brand: string
  type: string
  price: number
  mrp: number
  weight: number
  serving: number
  protein: number
  sugar: string
  vegetarian: boolean
  ingredients: string | null
  nutrition: { nutrient: string; hundred: string; serving: string }[]
  allergens: string | null
  storage: string
  front: string
  styled: string
  back?: string
  related: string[]
  keywords: string[]
}

const entries: ProductInput[] = [
  { id: 'biscoff-cheesecake', name: 'Biscoff Cheesecake', kind: 'bars', collection: 'chocolate-dessert', profiles: ['Caramel', 'Vanilla'], texture: 'Chewy', description: 'Caramelised biscuit flavour meets creamy cheesecake in a dessert-inspired protein bar.', features: ['Caramelised biscuit notes', 'Cheesecake-inspired flavour'] },
  { id: 'salted-caramel-brownie', name: 'Salted Caramel Brownie', kind: 'bars', collection: 'chocolate-dessert', profiles: ['Chocolate', 'Caramel'], texture: 'Chewy', description: 'A chocolate brownie-inspired bar with buttery caramel notes and a touch of salt.', features: ['Brownie-inspired flavour', 'Salted caramel notes'] },
  { id: 'kesar-pista-kulfi', name: 'Kesar Pista Kulfi', kind: 'bars', collection: 'indian-mithai', profiles: ['Indian Desserts', 'Nuts'], texture: 'Chewy', description: 'Inspired by creamy kulfi, with the familiar flavours of saffron and pistachio.', features: ['Kulfi-inspired flavour', 'Saffron and pistachio notes'] },
  { id: 'gajar-ka-halwa', name: 'Gajar Ka Halwa', kind: 'bars', collection: 'indian-mithai', profiles: ['Indian Desserts', 'Nuts'], texture: 'Chewy', description: 'The comforting taste of carrot halwa, with sweet spice notes in a portable bar.', features: ['Indian mithai inspiration', 'Carrot and warm spice notes'] },
  { id: 'almond-cranberry', name: 'Almond Cranberry', kind: 'bars', collection: 'nut-crunch', profiles: ['Nuts', 'Fruit'], texture: 'Crunchy', description: 'Toasty almond crunch meets the bright, tart flavour of cranberry.', features: ['Toasty almond notes', 'Tart cranberry flavour'] },
  { id: 'pistachio-chocolate', name: 'Pistachio Chocolate', kind: 'bars', collection: 'nut-crunch', profiles: ['Chocolate', 'Nuts'], texture: 'Crunchy', description: 'A chocolate bar concept with roasted pistachio flavour and a nutty crunch.', features: ['Pistachio crunch', 'Chocolate flavour'] },
  { id: 'chocolate-lava', name: 'Chocolate Lava', kind: 'bars', collection: 'lava-fill', profiles: ['Chocolate'], texture: 'Filled', description: 'A chocolate protein bar inspired by molten lava cake, with a soft chocolate-flavoured centre.', features: ['Soft lava-style centre', 'Double chocolate taste'] },
  { id: 'salted-caramel-lava', name: 'Salted Caramel Lava', kind: 'bars', collection: 'lava-fill', profiles: ['Chocolate', 'Caramel'], texture: 'Filled', description: 'Chocolate on the outside, a salted caramel-style centre inside.', features: ['Lava-style centre', 'Sweet-salty caramel notes'] },
  { id: 'chocolate-vanilla', name: 'Chocolate-Vanilla', kind: 'bars', collection: 'marble', profiles: ['Chocolate', 'Vanilla'], texture: 'Chewy', description: 'Chocolate and soft vanilla flavours swirled together in a marble-style bar.', features: ['Two flavours in one bar', 'Marble-style swirl'] },
  { id: 'strawberry-chocolate', name: 'Strawberry-Chocolate', kind: 'bars', collection: 'marble', profiles: ['Chocolate', 'Fruit'], texture: 'Chewy', description: 'Bright strawberry flavour swirled with chocolate in a marble-style protein bar.', features: ['Strawberry and chocolate', 'Marble-style swirl'] },
  { id: 'strawberry-cream', name: 'Strawberry Cream', kind: 'wafers', collection: 'fruit-wafer', profiles: ['Fruit', 'Vanilla'], texture: 'Crunchy', description: 'Crispy wafer layers with a strawberry cream-flavoured centre.', features: ['Crispy wafer layers', 'Strawberry cream flavour'] },
  { id: 'mango-cream', name: 'Mango Cream', kind: 'wafers', collection: 'fruit-wafer', profiles: ['Fruit'], texture: 'Crunchy', description: 'Crispy wafer layers with a sweet, tropical mango cream-style centre.', features: ['Crispy wafer layers', 'Tropical mango flavour'] },
  { id: 'chocozoo', name: 'ChocoZoo', kind: 'kids', collection: 'bitecraft-bini', flavour: 'Chocolate Banana', profiles: ['Chocolate', 'Fruit'], texture: 'Shaped', description: 'A bear-shaped chocolate banana snack in a sunny yellow pouch.', features: ['Animal-shaped bite', 'One piece per pouch'] },
  { id: 'dinomunch', name: 'DinoMunch', kind: 'kids', collection: 'bitecraft-bini', flavour: 'Chocolate Crunch', profiles: ['Chocolate'], texture: 'Crunchy', description: 'A crunchy chocolate dinosaur in a bright green pouch.', features: ['Dinosaur shape', 'One piece per pouch'] },
  { id: 'bonebuddy', name: 'BoneBuddy', kind: 'kids', collection: 'bitecraft-bini', flavour: 'Chocolate Milk', profiles: ['Chocolate'], texture: 'Shaped', description: 'A bone-shaped chocolate milk-flavoured snack in a sky-blue pouch. The concept includes added calcium.', features: ['Bone shape', 'One piece per pouch'] },
  { id: 'vitapop', name: 'VitaPop', kind: 'kids', collection: 'bitecraft-bini', flavour: 'Strawberry Vanilla', profiles: ['Fruit', 'Vanilla'], texture: 'Shaped', description: 'A star-shaped strawberry vanilla snack in a pink pouch. The concept includes selected added vitamins.', features: ['Star shape', 'One piece per pouch'] },
  { id: 'powermix', name: 'PowerMix', kind: 'kids', collection: 'bitecraft-bini', flavour: 'Chocolate Peanut Butter', profiles: ['Chocolate', 'Nuts'], texture: 'Shaped', description: 'A chocolate peanut butter lightning bolt in a purple pouch. The concept includes selected vitamins and minerals.', features: ['Lightning bolt shape', 'One piece per pouch'] },
  { id: 'bini-value-pack', name: 'BiteCraft Bini Assorted Value Pack', kind: 'packs', collection: 'bitecraft-bini', flavour: 'Five assorted flavours', profiles: ['Chocolate', 'Fruit', 'Nuts', 'Vanilla'], texture: 'Shaped', description: 'Ten individually wrapped Bini snacks, with two of each of the five flavours and a printed Bini Jungle Maze game inside the box.', features: ['10 × 30 g pouches', 'Two of each flavour', 'Printed Bini Jungle Maze', '50 g protein across all 10 pouches'] },
]

export const products: Product[] = entries.map(entry => {
  const { id, kind, collection } = entry
  const { singular: type, weight, protein, sugar } = categories[kind]
  const imageBase = '/assets/products/' + id
  const serving = kind === 'packs' ? categories.kids.weight : weight
  return {
    ...entry, slug: id, flavour: entry.flavour ?? entry.name, type,
    brand: kind === 'kids' || kind === 'packs' ? 'BiteCraft Bini' : 'BiteCraft',
    price: pricing[kind], mrp: kind === 'packs' ? pricing.kids * 10 : pricing[kind], weight, serving, protein, sugar, vegetarian: true,
    ingredients: null, allergens: null, storage: 'Suggested storage for the concept: keep in a cool, dry place away from direct sunlight.',
    nutrition: [{ nutrient: 'Protein (concept target)', hundred: '≈' + Number((protein / serving * 100).toFixed(1)) + ' g', serving: protein + ' g' }],
    front: imageBase + '/front.webp',
    styled: imageBase + '/styled.webp',
    related: entries.filter(other => other.id !== id).map(other => ({
      id: other.id,
      score: (other.collection === collection ? 8 : 0) + (other.kind === kind ? 3 : 0)
        + other.profiles.filter(profile => entry.profiles.includes(profile)).length,
    })).sort((a, b) => b.score - a.score).slice(0, 4).map(other => other.id),
    keywords: [entry.name, entry.flavour ?? '', type, categories[kind].name, collection.replaceAll('-', ' '), ...entry.profiles, entry.texture, protein + ' g', kind === 'kids' || kind === 'packs' ? 'bini kids children' : 'bitecraft'],
  }
})

export const byId = Object.fromEntries(products.map(product => [product.id, product])) as Record<string, Product | undefined>
export const productPath = (product: Product) => '/products/' + product.slug
export const proteinLabel = (product: Product) => product.protein + ' g protein' + (product.kind === 'packs' ? ' / pouch' : '')
export const matchesSearch = (product: Product, query: string) => {
  const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
  const haystack = normalize(product.keywords.join(' '))
  return normalize(query).split(' ').every(word => haystack.includes(word))
}
export const featuredIds = ['biscoff-cheesecake', 'mango-cream', 'chocozoo']

