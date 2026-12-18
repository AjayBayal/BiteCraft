export interface Account {
  id: number
  email: string
  name: string
  isAdmin: boolean
  phone: string | null
  hasPassword: boolean
}
export interface Session {
  user: Account | null
  csrfToken: string
  whatsappNumber: string
}
export interface Listing {
  slug: string
  template: string
  name: string
  description: string
  price: number
  published: boolean
}
export interface Review {
  display_name: string
  product: string
  quote: string
}
export interface CatalogueResponse {
  listings: Listing[]
  hiddenSlugs: string[]
  reviews: Review[]
}

export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message) }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch('/api/' + path, { credentials: 'same-origin', ...init })
  } catch {
    throw new ApiError('The BiteCraft server is unavailable. Please try again.', 503)
  }
  const data = await response.json().catch(() => null)
  if (!response.ok || data === null) {
    throw new ApiError(data?.error || 'The BiteCraft server is unavailable. Please try again.', response.status)
  }
  return data as T
}

export function readApi<T>(path: string) {
  return request<T>(path)
}

export async function writeApi<T>(path: string, body?: object, method = 'POST') {
  const { csrfToken } = await readApi<Session>('session/')
  return request<T>(path, {
    method,
    headers: { 'Content-Type': 'application/json', 'X-CSRFToken': csrfToken },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}

