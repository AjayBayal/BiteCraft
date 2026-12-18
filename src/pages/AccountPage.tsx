import { useState, type FormEvent } from 'react'
import { ArrowRight, Heart, LockKeyhole, LogOut, Package, UserRound } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { PageHeading, usePageTitle } from '../components/common'
import { Feedback, PasswordInput, useAccountForm } from '../components/accountForm'
import { useAccount } from '../store/account'

function PhoneField({ required = false, defaultValue }: { required?: boolean; defaultValue?: string }) {
  return <label className="field">Phone number
    <input name="phone" type="tel" autoComplete="tel" required={required} maxLength={40} defaultValue={defaultValue} placeholder="Enter 10 digits or include a country code" />
  </label>
}

function CredentialsForm() {
  const [params, setParams] = useSearchParams()
  const registration = params.get('mode') === 'register'
  const { submit, busy, feedback } = useAccountForm()
  async function authenticate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = Object.fromEntries(new FormData(event.currentTarget))
    const result = await submit(registration ? 'auth/register/' : 'auth/login/', fields)
    if (registration && result) setParams({}, { replace: true })
  }
  return <form className="surface p-5! sm:p-8!" onSubmit={authenticate}>
    <p className="eyebrow">BiteCraft account</p>
    <h2 className="mt-2">{registration ? 'Create account' : 'Sign in'}</h2>
    {registration ? <>
      <label className="field">Full name<input name="name" autoComplete="name" required maxLength={100} /></label>
      <label className="field">Email address<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
      <PhoneField required />
    </> : <label className="field">Email or phone number<input name="identifier" autoComplete="username" autoCapitalize="none" spellCheck={false} required maxLength={254} /></label>}
    <PasswordInput label="Password" name="password" autoComplete={registration ? 'new-password' : 'current-password'} requiredLength={registration} />
    {registration && <p className="text-sm text-muted">Use at least 10 characters.</p>}
    <button className="button primary mt-4 w-full" disabled={busy} type="submit">{busy ? 'Please wait…' : registration ? 'Create account' : 'Sign in'} <ArrowRight size={17} /></button>
    <Feedback value={feedback} />
    <div className="mt-5 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-beige pt-4 text-sm">
      <span>{registration ? 'Already have an account?' : 'New to BiteCraft?'}</span>
      <button className="link-button" type="button" onClick={() => setParams(registration ? {} : { mode: 'register' })}>{registration ? 'Sign in' : 'Create an account'}</button>
    </div>
    {!registration && <Link className="text-link mt-3" to="/contact">Need help signing in? <ArrowRight size={15} /></Link>}
  </form>
}

function ProfileDetails() {
  const { user } = useAccount()
  const { submit, busy, feedback } = useAccountForm()
  return <form className="surface" onSubmit={event => {
    event.preventDefault()
    void submit('profile/', Object.fromEntries(new FormData(event.currentTarget)), 'Profile updated.')
  }}>
    <h2 className="text-3xl!">Personal information</h2>
    <label className="field">Display name<input name="name" defaultValue={user?.name} autoComplete="name" required maxLength={100} /></label>
    <label className="field">Email address<input value={user?.email ?? ''} readOnly /></label>
    <PhoneField key={user?.phone ?? ''} defaultValue={user?.phone ?? ''} />
    <button className="button brown" disabled={busy} type="submit">Save profile</button>
    <Feedback value={feedback} />
  </form>
}

function ProfilePassword() {
  const { user } = useAccount()
  const { submit, busy, feedback, report } = useAccountForm()
  return <form className="surface" onSubmit={async event => {
    event.preventDefault()
    const form = event.currentTarget
    const { current_password, new_password, confirmation } = Object.fromEntries(new FormData(form))
    if (new_password !== confirmation) { report('The new passwords do not match.'); return }
    const result = await submit('profile/password/', { current_password, password: new_password }, 'Password updated.')
    if (result) form.reset()
  }}>
    <h2 className="text-3xl!">{user?.hasPassword ? 'Change password' : 'Set a password'}</h2>
    {user?.hasPassword && <PasswordInput label="Current password" name="current_password" autoComplete="current-password" />}
    <PasswordInput label="New password" name="new_password" autoComplete="new-password" requiredLength />
    <PasswordInput label="Confirm new password" name="confirmation" autoComplete="new-password" requiredLength />
    <button className="button brown" disabled={busy} type="submit">Update password</button>
    <Feedback value={feedback} />
  </form>
}

function Profile() {
  const { user } = useAccount()
  const { submit, busy, feedback } = useAccountForm()
  if (!user) return null
  return <div className="grid gap-5 lg:grid-cols-[290px_minmax(0,1fr)]">
    <aside className="self-start rounded-2xl bg-espresso p-6 text-cream">
      <span className="inline-grid size-12 place-items-center rounded-full bg-gold text-espresso"><UserRound size={24} /></span>
      <h2 className="mt-4 text-3xl! text-cream!">{user.name || 'Your profile'}</h2>
      <p className="mt-1 wrap-anywhere text-sm text-beige">{user.email}</p>
      <nav className="mt-5 grid gap-1 border-t border-cream/20 pt-3" aria-label="Account links">
        <Link className="flex min-h-11 items-center gap-2 rounded focus-visible:outline-gold hover:text-gold" to="/account/orders"><Package size={18} /> Order history</Link>
        <Link className="flex min-h-11 items-center gap-2 rounded focus-visible:outline-gold hover:text-gold" to="/wishlist"><Heart size={18} /> Wishlist</Link>
      </nav>
      <button className="mt-3 flex min-h-11 items-center gap-2 text-sm font-semibold text-gold" disabled={busy} type="button" onClick={() => { void submit('auth/logout/') }}><LogOut size={17} /> Sign out</button>
      <Feedback value={feedback} />
    </aside>
    <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
      <ProfileDetails /><ProfilePassword />
    </div>
  </div>
}

export function AccountPage() {
  usePageTitle('My account')
  const { user, status, refresh } = useAccount()
  const [params] = useSearchParams()
  return <div className="wrap page">
    <PageHeading title="My account" />
    {status === 'loading' ? <p role="status">Opening your account…</p> : status === 'offline' ? <section className="surface max-w-xl">
      <h2 className="text-3xl!">Accounts are temporarily unavailable</h2><p className="mt-2">Check that the BiteCraft server is running and try again.</p>
      <button type="button" className="button secondary mt-4" onClick={() => { void refresh() }}>Try again</button>
    </section> : user ? <Profile /> : <div className="grid max-w-5xl gap-5 md:grid-cols-2">
      <CredentialsForm key={params.get('mode') ?? 'login'} />
      <div className="relative flex min-h-56 flex-col justify-end overflow-hidden rounded-2xl bg-espresso text-cream">
        <img src="/assets/banners/mobile-art/01-protein-bars.webp" alt="" className="absolute inset-0 h-full w-full object-cover opacity-45" />
        <div className="relative p-6 sm:p-9"><LockKeyhole size={24} /><h2 className="mt-3 text-cream!">Good to see you.</h2><p className="mt-2 max-w-72">Save your favourite flavours and find your demo order history.</p></div>
      </div>
    </div>}
  </div>
}

