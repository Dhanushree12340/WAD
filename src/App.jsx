import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AlertCircle } from 'lucide-react'
import { CompareTray } from './components/CompareTray.jsx'
import { SiteHeader } from './components/SiteHeader.jsx'
import { AutoCompareContext } from './context/AutoCompareContext.jsx'
import { DEMO_CITY_TAX_RATES, DEMO_VEHICLES } from './data/demoVehicles.js'

const HomePage = lazy(() => import('./pages/HomePage.jsx').then((module) => ({ default: module.HomePage })))
const ComparePage = lazy(() => import('./pages/ComparePage.jsx').then((module) => ({ default: module.ComparePage })))
const VehiclePage = lazy(() => import('./pages/VehiclePage.jsx').then((module) => ({ default: module.VehiclePage })))
const AdminLoginPage = lazy(() => import('./pages/AdminPage.jsx').then((module) => ({ default: module.AdminLoginPage })))
const AdminDashboardPage = lazy(() => import('./pages/AdminPage.jsx').then((module) => ({ default: module.AdminDashboardPage })))
const COPYRIGHT_YEAR = new Date().getFullYear()

function readStoredValue(key, fallback) {
  try {
    const stored = window.localStorage.getItem(key)
    return stored ? JSON.parse(stored) : fallback
  } catch (error) {
    console.warn(`Could not restore ${key} from local storage.`, error)
    return fallback
  }
}

function getInitialVehicleIds() {
  const routeIds = new URLSearchParams(window.location.search).get('vehicles')
  if (routeIds) return [...new Set(routeIds.split(',').filter(Boolean))].slice(0, 3)
  return readStoredValue('autocompare-vehicles', [])
}

function normalizeVehicle(row) {
  const brand = Array.isArray(row.brands) ? row.brands[0] : row.brands
  const demoVehicle = DEMO_VEHICLES.find((vehicle) => vehicle.slug === row.slug)
  return {
    ...row,
    length_mm: row.length_mm == null
      ? demoVehicle?.length_mm ?? null
      : Number(row.length_mm),
    image_url: demoVehicle?.image_url || row.image_url,
    brand_name: brand?.name || 'Vehicle',
    brand_logo_url: brand?.logo_url || null,
    gallery_image_urls: Array.isArray(row.gallery_image_urls) && row.gallery_image_urls.length
      ? row.gallery_image_urls
      : demoVehicle?.gallery_image_urls || [],
    variants: (Array.isArray(row.variants) ? row.variants : [])
      .map((variant) => {
        const numericFields = [
          'ex_showroom_price',
          'engine_cc',
          'max_power_bhp',
          'max_torque_nm',
          'claimed_mileage',
          'real_world_mileage',
          'zero_to_hundred_sec',
          'ground_clearance_mm',
          'boot_space_litres',
          'seating_capacity',
          'fuel_tank_litres',
          'airbags_count',
          'ncap_rating',
        ]
        return numericFields.reduce((normalized, field) => {
          if (normalized[field] !== null && normalized[field] !== undefined) {
            normalized[field] = Number(normalized[field])
          }
          return normalized
        }, { ...variant })
      })
      .sort((left, right) => left.ex_showroom_price - right.ex_showroom_price),
  }
}

function prioritizeToyota(vehicles) {
  return [...vehicles].sort((left, right) => (
    Number(right.slug === 'toyota-land-cruiser-300') - Number(left.slug === 'toyota-land-cruiser-300')
  ))
}

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

function App() {
  const location = useLocation()
  const isAdminRoute = location.pathname === '/admin' || location.pathname.startsWith('/admin/')
  const [vehicles, setVehicles] = useState([])
  const [cityRates, setCityRates] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadWarning, setLoadWarning] = useState('')
  const [selectedCity, setSelectedCity] = useState(() => (
    window.localStorage.getItem('autocompare-city') || 'Bengaluru'
  ))
  const [selectedVehicleIds, setSelectedVehicleIds] = useState(getInitialVehicleIds)
  const [selectedVariants, setSelectedVariants] = useState(() => (
    readStoredValue('autocompare-variants', {})
  ))

  useEffect(() => {
    let active = true

    async function loadCatalog() {
      const { supabase } = await import('./lib/supabase.js')
      if (!supabase) {
        setVehicles(DEMO_VEHICLES)
        setCityRates(DEMO_CITY_TAX_RATES)
        setLoadWarning('Supabase is not configured. Showing the included sample catalog.')
        setIsLoading(false)
        return
      }

      const [vehicleResult, cityResult] = await Promise.all([
        supabase
          .from('vehicles')
          .select('*, brands(name, logo_url), variants(*)')
          .order('name'),
        supabase
          .from('city_tax_rates')
          .select('id, city_name, rto_percentage, insurance_percentage')
          .order('city_name'),
      ])
      if (!active) return

      const warnings = []
      if (vehicleResult.error || !vehicleResult.data?.length) {
        setVehicles(prioritizeToyota(DEMO_VEHICLES))
        warnings.push(vehicleResult.error
          ? `Could not load vehicle data (${vehicleResult.error.message}).`
          : 'No vehicles were returned by Supabase.')
        warnings.push('Showing sample data. Apply supabase_schema.sql to populate the database.')
      } else {
        const loadedVehicles = vehicleResult.data.map(normalizeVehicle)
        const toyotaPreview = DEMO_VEHICLES.find((vehicle) => vehicle.slug === 'toyota-land-cruiser-300')
        if (toyotaPreview && !loadedVehicles.some((vehicle) => vehicle.slug === toyotaPreview.slug)) {
          loadedVehicles.push(toyotaPreview)
          warnings.push('Toyota Land Cruiser 300 is shown from bundled sample data until the updated supabase_schema.sql is applied.')
        }
        setVehicles(prioritizeToyota(loadedVehicles))
      }

      if (cityResult.error || !cityResult.data?.length) {
        setCityRates(DEMO_CITY_TAX_RATES)
        warnings.push(cityResult.error
          ? `City tax rates could not be loaded (${cityResult.error.message}); sample rates are shown.`
          : 'No city tax rates were returned; sample rates are shown.')
      } else {
        setCityRates(cityResult.data)
      }

      setLoadWarning(warnings.join(' '))
      setIsLoading(false)
    }

    loadCatalog().catch((error) => {
      if (!active) return
      console.error('Unable to load the Supabase catalog.', error)
      setVehicles(prioritizeToyota(DEMO_VEHICLES))
      setCityRates(DEMO_CITY_TAX_RATES)
      setLoadWarning('Supabase could not be reached. Showing sample data instead.')
      setIsLoading(false)
    })

    return () => {
      active = false
    }
  }, [])

  const validIds = new Set(vehicles.map((vehicle) => vehicle.id))
  const activeVehicleIds = isLoading
    ? selectedVehicleIds
    : selectedVehicleIds.filter((id) => validIds.has(id))
  const activeVariants = Object.fromEntries(
    Object.entries(selectedVariants).filter(([id]) => activeVehicleIds.includes(id)),
  )
  const activeCity = cityRates.some((city) => city.city_name === selectedCity)
    ? selectedCity
    : cityRates.find((city) => city.city_name === 'Bengaluru')?.city_name || cityRates[0]?.city_name || selectedCity
  const cityRate = cityRates.find((city) => city.city_name === activeCity) || cityRates[0] || null

  useEffect(() => {
    window.localStorage.setItem('autocompare-city', activeCity)
  }, [activeCity])

  useEffect(() => {
    window.localStorage.setItem('autocompare-vehicles', JSON.stringify(activeVehicleIds))
  }, [activeVehicleIds])

  useEffect(() => {
    window.localStorage.setItem('autocompare-variants', JSON.stringify(activeVariants))
  }, [activeVariants])

  const contextValue = useMemo(() => {
    const addOrRemoveVehicle = (vehicleId, variantId) => {
      if (activeVehicleIds.includes(vehicleId)) {
        setSelectedVehicleIds(activeVehicleIds.filter((id) => id !== vehicleId))
        setSelectedVariants((current) => {
          const next = { ...current }
          delete next[vehicleId]
          return next
        })
        return
      }
      if (activeVehicleIds.length >= 3) return
      setSelectedVehicleIds([...activeVehicleIds, vehicleId])
      if (variantId) setSelectedVariants((current) => ({ ...current, [vehicleId]: variantId }))
    }

    const setVehicleAt = (index, vehicleId) => {
      const next = [...activeVehicleIds]
      if (!vehicleId) {
        const removedId = next[index]
        next.splice(index, 1)
        setSelectedVehicleIds(next.filter(Boolean))
        if (removedId) {
          setSelectedVariants((current) => {
            const nextVariants = { ...current }
            delete nextVariants[removedId]
            return nextVariants
          })
        }
        return
      }
      if (next.includes(vehicleId) && next[index] !== vehicleId) return
      const previousId = next[index]
      next[index] = vehicleId
      const nextIds = next.filter(Boolean).slice(0, 3)
      setSelectedVehicleIds(nextIds)
      if (previousId !== vehicleId) {
        setSelectedVariants((current) => {
          const nextVariants = { ...current }
          delete nextVariants[previousId]
          delete nextVariants[vehicleId]
          return nextVariants
        })
      }
    }

    const setComparisonVehicles = (ids) => {
      const uniqueIds = [...new Set(ids)].filter((id) => vehicles.some((vehicle) => vehicle.id === id)).slice(0, 3)
      setSelectedVehicleIds(uniqueIds)
      setSelectedVariants((current) => Object.fromEntries(
        Object.entries(current).filter(([id]) => uniqueIds.includes(id)),
      ))
    }

    return {
      vehicles,
      cityRates,
      cityRate,
      selectedCity: activeCity,
      setSelectedCity,
      selectedVehicleIds: activeVehicleIds,
      selectedVariants: activeVariants,
      setSelectedVariants,
      toggleVehicle: addOrRemoveVehicle,
      setVehicleAt,
      setComparisonVehicles,
      clearVehicles: () => {
        setSelectedVehicleIds([])
        setSelectedVariants({})
      },
      isLoading,
    }
  }, [vehicles, cityRates, cityRate, activeCity, activeVehicleIds, activeVariants, isLoading])

  return (
    <AutoCompareContext.Provider value={contextValue}>
      {isAdminRoute ? (
        <div className="admin-route-shell">
          <ScrollToTop />
          <Suspense fallback={(
            <main className="admin-route-loading">
              <p className="visually-hidden" role="status">Loading admin page</p>
              <div className="comparison-loading" aria-busy="true" inert aria-hidden="true"><div /><div /></div>
            </main>
          )}>
            <Routes>
              <Route path="/admin/login" element={<AdminLoginPage />} />
              <Route path="/admin" element={<AdminDashboardPage />} />
              <Route path="/admin/*" element={<Navigate to="/admin" replace />} />
            </Routes>
          </Suspense>
        </div>
      ) : (
        <div className="app-shell">
          <ScrollToTop />
          <SiteHeader />
          {loadWarning && (
            <div className="data-notice" role="status">
              <AlertCircle size={17} aria-hidden="true" />
              <span>{loadWarning}</span>
              <span className="data-notice__hint">Demo estimates are for comparison only.</span>
            </div>
          )}
          <Suspense fallback={(
            <main className="page-container page-main">
              <p className="visually-hidden" role="status">Loading page</p>
              <div className="comparison-loading" aria-busy="true" inert aria-hidden="true"><div /><div /></div>
            </main>
          )}>
            <Routes>
              <Route path="/" element={<HomePage isLoading={isLoading} />} />
              <Route path="/compare" element={<ComparePage />} />
              <Route path="/vehicle/:slug" element={<VehiclePage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
          <footer className="site-footer">
            <div className="page-container site-footer__inner">
              <Link to="/" className="brand-lockup brand-lockup--footer">
                <span>Auto<span>Compare</span></span>
              </Link>
              <p>Clear comparisons for confident decisions.</p>
              <span className="site-footer__note">Prices are estimates, not dealer quotations.</span>
              <span className="site-footer__copyright">&copy; {COPYRIGHT_YEAR} AutoCompare. All rights reserved.</span>
              <a className="site-footer__note" href="/image-credits.html">Image credits</a>
              <span className="site-footer__privacy-note">Anonymous daily interest only; no individual activity is tracked.</span>
              <Link className="site-footer__admin-link" to="/admin/login">Admin sign in</Link>
            </div>
          </footer>
          <CompareTray />
        </div>
      )}
    </AutoCompareContext.Provider>
  )
}

export default App
