import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import '@fontsource-variable/fredoka'
import '@fontsource-variable/baloo-2'
import '@fontsource/poppins/400.css'
import '@fontsource/poppins/500.css'
import '@fontsource/poppins/600.css'
import '@fontsource/poppins/700.css'
import './styles/tailwind.css'
import { Layout } from './components/layout'
import { HomePage } from './pages/HomePage'
import { CataloguePage, CollectionPage } from './pages/CataloguePage'
import { ProductPage } from './pages/ProductPage'
import { CartPage, CheckoutPage, ConfirmationPage, OrderHistory, WishlistPage } from './pages/ShoppingPages'
import { AccountPage } from './pages/AccountPage'
import { AdminPage } from './pages/AdminPage'
import { AboutPage, ContactPage, FAQPage, NotFound, PolicyPage, QuizPage } from './pages/InfoPages'
import { ShopProvider } from './store/shop'
import { AccountProvider } from './store/account'
import { CatalogueProvider } from './store/catalogue'

const StrategyPage = lazy(() => import('./pages/strategy/StrategyPage'))

createRoot(document.getElementById('root')!).render(
  <StrictMode><BrowserRouter><AccountProvider><CatalogueProvider><ShopProvider><Routes>
    <Route path="admin/strategy" element={<Suspense fallback={<p role="status">Loading strategy workspace…</p>}><StrategyPage /></Suspense>} />
    <Route element={<Layout />}>
      <Route index element={<HomePage />} />
      <Route path="shop" element={<CataloguePage />} />
      <Route path="protein-bars" element={<CataloguePage kind="bars" />} />
      <Route path="protein-wafers" element={<CataloguePage kind="wafers" />} />
      <Route path="bini" element={<CataloguePage kind="kids" />} />
      <Route path="value-packs" element={<Navigate to="/bini?type=packs" replace />} />
      <Route path="collections/:collection" element={<CollectionPage />} />
      <Route path="products/:slug" element={<ProductPage />} />
      <Route path="search" element={<CataloguePage search />} />
      <Route path="wishlist" element={<WishlistPage />} />
      <Route path="cart" element={<CartPage />} />
      <Route path="checkout" element={<CheckoutPage />} />
      <Route path="order-confirmation/:orderId?" element={<ConfirmationPage />} />
      <Route path="about" element={<AboutPage />} />
      <Route path="contact" element={<ContactPage />} />
      <Route path="faq" element={<FAQPage />} />
      <Route path="account" element={<AccountPage />} />
      <Route path="account/orders" element={<OrderHistory />} />
      <Route path="admin" element={<AdminPage />} />
      <Route path="admin/products" element={<Navigate to="/admin" replace />} />
      <Route path="shipping-policy" element={<PolicyPage policy="shipping" />} />
      <Route path="return-policy" element={<PolicyPage policy="returns" />} />
      <Route path="privacy-policy" element={<PolicyPage policy="privacy" />} />
      <Route path="terms" element={<PolicyPage policy="terms" />} />
      <Route path="flavour-quiz" element={<QuizPage />} />
      <Route path="*" element={<NotFound />} />
    </Route>
  </Routes></ShopProvider></CatalogueProvider></AccountProvider></BrowserRouter></StrictMode>,
)

