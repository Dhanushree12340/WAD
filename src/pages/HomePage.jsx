import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowDown, ArrowRight, Check, ChevronDown, CircleHelp, Fuel, Search, ShieldCheck, Sparkles } from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAutoCompare } from '../context/AutoCompareContext.jsx'
import { VehicleCard } from '../components/VehicleCard.jsx'
import { recordVehicleActivity } from '../lib/analytics.js'

const POPULAR_PAIRS = [
  { slugs: ['tata-nexon', 'hyundai-creta'], type: 'SUV showdown' },
  { slugs: ['maruti-brezza', 'mahindra-xuv-3xo'], type: 'Compact SUVs' },
  { slugs: ['royal-enfield-classic-350', 'yamaha-r15-v4'], type: 'Two very different rides' },
  { slugs: ['kia-seltos', 'honda-elevate'], type: 'Family SUV picks' },
]

function getStartingPrice(vehicle) {
  return Math.min(...(vehicle.variants || []).map((variant) => Number(variant.ex_showroom_price)).filter(Number.isFinite))
}

function VehicleSelect({ id, label, value, onChange, vehicles, disabledIds }) {
  return (
    <label className="hero-picker">
      <span>{label}</span>
      <span className="hero-picker__control">
        <select id={id} value={value} onChange={(event) => onChange(event.target.value)} aria-label={label}>
          <option value="">Choose a vehicle</option>
          {vehicles.map((vehicle) => (
            <option key={vehicle.id} value={vehicle.id} disabled={disabledIds.includes(vehicle.id) && value !== vehicle.id}>
              {vehicle.brand_name} {vehicle.name}
            </option>
          ))}
        </select>
        <ChevronDown size={16} aria-hidden="true" />
      </span>
    </label>
  )
}

function VehicleSkeleton() {
  return (
    <>
      <p className="visually-hidden" role="status">Loading vehicle catalog</p>
      <div className="vehicle-grid skeleton-grid" aria-busy="true" inert aria-hidden="true">
        {Array.from({ length: 6 }, (_, index) => (
          <article className="vehicle-card skeleton-card" key={index}>
            <div className="skeleton-card__image" />
            <div className="skeleton-card__lines">
              <span />
              <span />
              <span />
            </div>
          </article>
        ))}
      </div>
    </>
  )
}

export function HomePage({ isLoading }) {
  const { vehicles, cityRate, selectedVehicleIds, toggleVehicle, setComparisonVehicles } = useAutoCompare()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()

  useEffect(() => {
    document.title = 'AutoCompare — Find the right ride'
  }, [])

  const [heroIds, setHeroIds] = useState(['', ''])
  const [search, setSearch] = useState('')
  const [fuel, setFuel] = useState('')
  const [bodyType, setBodyType] = useState('')
  const [budget, setBudget] = useState('')
  const selectedType = searchParams.get('type') || 'all'
  const lastTrackedSearch = useRef('')
  const carCount = vehicles.filter((vehicle) => vehicle.vehicle_type === 'car').length
  const bikeCount = vehicles.filter((vehicle) => vehicle.vehicle_type === 'bike').length

  const filteredVehicles = useMemo(() => vehicles.filter((vehicle) => {
    const matchesType = selectedType === 'all' || vehicle.vehicle_type === selectedType
    const matchesQuery = `${vehicle.brand_name} ${vehicle.name} ${vehicle.body_type}`.toLowerCase().includes(search.trim().toLowerCase())
    const matchesBody = !bodyType || vehicle.body_type === bodyType
    const matchesFuel = !fuel || vehicle.variants.some((variant) => variant.fuel_type === fuel)
    const startPrice = getStartingPrice(vehicle)
    const matchesBudget = !budget
      || (budget === 'under10' && startPrice < 1000000)
      || (budget === '10to15' && startPrice >= 1000000 && startPrice <= 1500000)
      || (budget === 'over15' && startPrice > 1500000)
    return matchesType && matchesQuery && matchesBody && matchesFuel && matchesBudget
  }), [vehicles, selectedType, search, bodyType, fuel, budget])
  const searchSignature = search.trim().toLowerCase()
  const matchedVehicleSlugs = useMemo(
    () => filteredVehicles.map((vehicle) => vehicle.slug),
    [filteredVehicles],
  )

  useEffect(() => {
    if (!searchSignature || !matchedVehicleSlugs.length) {
      lastTrackedSearch.current = ''
      return undefined
    }

    const signature = `${searchSignature}|${matchedVehicleSlugs.join(',')}`
    const timeout = window.setTimeout(() => {
      if (lastTrackedSearch.current === signature) return
      lastTrackedSearch.current = signature
      void recordVehicleActivity('search', matchedVehicleSlugs)
    }, 650)

    return () => window.clearTimeout(timeout)
  }, [searchSignature, matchedVehicleSlugs])

  const getPair = (slugs) => slugs.map((slug) => vehicles.find((vehicle) => vehicle.slug === slug)).filter(Boolean)

  function startComparison(ids) {
    const availableIds = ids.filter((id) => vehicles.some((vehicle) => vehicle.id === id))
    if (availableIds.length >= 2) {
      setComparisonVehicles(availableIds)
      navigate(`/compare?vehicles=${availableIds.join(',')}`)
    }
  }

  function startHeroComparison() {
    if (heroIds[0] && heroIds[1] && heroIds[0] !== heroIds[1]) {
      startComparison(heroIds)
      return
    }
    if (!heroIds[0] || !heroIds[1]) {
      document.getElementById(!heroIds[0] ? 'hero-vehicle-one' : 'hero-vehicle-two')?.focus()
    }
  }

  const availableBodies = [...new Set(vehicles
    .filter((vehicle) => selectedType === 'all' || vehicle.vehicle_type === selectedType)
    .map((vehicle) => vehicle.body_type))]

  return (
    <main>
      <section className="hero-section">
        <div className="page-container">
          <div className="hero-copy">
            <span className="hero-kicker"><Sparkles size={14} aria-hidden="true" /> Your next ride, made clearer</span>
            <h1>Compare vehicles.<br /><span>Choose with confidence.</span></h1>
            <p>Real-world specs, transparent city pricing, and the details that make the difference.</p>
            <div className="hero-proof">
              <span><Check size={15} aria-hidden="true" /> Compare trims, not just models</span>
              <span><Check size={15} aria-hidden="true" /> On-road estimates for your city</span>
            </div>
          </div>

          <div className="hero-compare-card">
            <div className="hero-compare-card__heading">
              <div>
                <span className="eyebrow">Start comparing</span>
                <h2>Which one fits your drive?</h2>
              </div>
              <span className="step-count">01 <span>/ 02</span></span>
            </div>
            <div className="hero-compare-card__fields">
              <VehicleSelect
                id="hero-vehicle-one"
                label="Vehicle one"
                value={heroIds[0]}
                onChange={(value) => setHeroIds([value, heroIds[1]])}
                vehicles={vehicles}
                disabledIds={[heroIds[1]]}
              />
              <span className="versus-badge">VS</span>
              <VehicleSelect
                id="hero-vehicle-two"
                label="Vehicle two"
                value={heroIds[1]}
                onChange={(value) => setHeroIds([heroIds[0], value])}
                vehicles={vehicles}
                disabledIds={[heroIds[0]]}
              />
              <button
                type="button"
                className="button button--primary hero-compare-card__submit"
                onClick={startHeroComparison}
                disabled={!heroIds[0] || !heroIds[1] || heroIds[0] === heroIds[1]}
              >
                Compare now <ArrowRight size={17} aria-hidden="true" />
              </button>
            </div>
            <p className="hero-compare-card__hint"><CircleHelp size={14} aria-hidden="true" /> Pick any two cars or bikes. Add a third on the compare page.</p>
          </div>
          <div className="hero-stats" aria-label="Catalog summary">
            <span><strong>{carCount}</strong> cars</span>
            <span><strong>{bikeCount}</strong> bikes</span>
            <span><strong>5</strong> city estimates</span>
            <ArrowDown size={16} aria-hidden="true" />
          </div>
        </div>
      </section>

      <div className="page-container home-content">
        <section className="popular-section" aria-labelledby="popular-heading">
          <div className="section-heading">
            <div>
              <span className="eyebrow">A good place to start</span>
              <h2 id="popular-heading">Popular comparisons</h2>
            </div>
            <p>Side-by-side matchups shoppers are looking at</p>
          </div>
          <div className="popular-grid">
            {POPULAR_PAIRS.map((pair) => {
              const [first, second] = getPair(pair.slugs)
              if (!first || !second) return null
              return (
                <button className="popular-card" key={pair.slugs.join('-')} type="button" onClick={() => startComparison([first.id, second.id])}>
                  <span className="popular-card__eyebrow">{pair.type}</span>
                  <span className="popular-card__models">
                    <span>{first.name}</span>
                    <span className="popular-card__vs">vs</span>
                    <span>{second.name}</span>
                  </span>
                  <span className="popular-card__footer">
                    <span>{first.brand_name} <b>·</b> {second.brand_name}</span>
                    <ArrowRight size={16} aria-hidden="true" />
                  </span>
                </button>
              )
            })}
          </div>
        </section>

        <section className="catalog-section" id="vehicles" aria-labelledby="catalog-heading">
          <div className="section-heading catalog-heading">
            <div>
              <span className="eyebrow">Browse the lineup</span>
              <h2 id="catalog-heading">Find your next vehicle</h2>
            </div>
            <span className="catalog-count">{filteredVehicles.length} vehicles</span>
          </div>
          <div className="catalog-toolbar">
            <div className="catalog-tabs" aria-label="Filter by vehicle type">
              {[
                ['all', 'All vehicles'],
                ['car', 'Cars'],
                ['bike', 'Bikes'],
              ].map(([type, label]) => (
                <Link
                  to={type === 'all' ? '/' : `/?type=${type}`}
                  key={type}
                  className={`catalog-tab ${selectedType === type ? 'is-active' : ''}`}
                  aria-current={selectedType === type ? 'page' : undefined}
                >
                  {label}
                </Link>
              ))}
            </div>
            <label className="catalog-search">
              <Search size={17} aria-hidden="true" />
              <span className="visually-hidden">Search vehicles</span>
              <input
                type="search"
                name="vehicle-search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search makes and models"
              />
              <kbd>/</kbd>
            </label>
          </div>
          <p className="catalog-search-privacy">
            Search analytics count matching vehicle models only. Typed terms, accounts, and IP addresses are not stored.
          </p>
          <div className="filter-row">
            <span className="filter-row__title"><Fuel size={15} aria-hidden="true" /> Refine</span>
            <label className="filter-select">
              <span>Budget</span>
              <select value={budget} onChange={(event) => setBudget(event.target.value)} aria-label="Filter by starting budget">
                <option value="">Any budget</option>
                <option value="under10">Under ₹10 lakh</option>
                <option value="10to15">₹10–15 lakh</option>
                <option value="over15">Above ₹15 lakh</option>
              </select>
              <ChevronDown size={14} aria-hidden="true" />
            </label>
            <label className="filter-select">
              <span>Fuel</span>
              <select value={fuel} onChange={(event) => setFuel(event.target.value)} aria-label="Filter by fuel type">
                <option value="">All fuels</option>
                {['Petrol', 'Diesel', 'CNG', 'Electric'].map((option) => <option key={option}>{option}</option>)}
              </select>
              <ChevronDown size={14} aria-hidden="true" />
            </label>
            <label className="filter-select">
              <span>Body style</span>
              <select value={bodyType} onChange={(event) => setBodyType(event.target.value)} aria-label="Filter by body style">
                <option value="">All styles</option>
                {availableBodies.map((option) => <option key={option}>{option}</option>)}
              </select>
              <ChevronDown size={14} aria-hidden="true" />
            </label>
            {(search || fuel || bodyType || budget) && (
              <button type="button" className="clear-filters" onClick={() => {
                setSearch('')
                setFuel('')
                setBodyType('')
                setBudget('')
              }}>
                Clear filters
              </button>
            )}
          </div>
          {isLoading ? (
            <VehicleSkeleton />
          ) : filteredVehicles.length ? (
            <div className="vehicle-grid">
              {filteredVehicles.map((vehicle) => (
                <VehicleCard
                  vehicle={vehicle}
                  cityRate={cityRate}
                  selected={selectedVehicleIds.includes(vehicle.id)}
                  isFull={selectedVehicleIds.length >= 3}
                  onToggle={toggleVehicle}
                  key={vehicle.id}
                />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-state__icon"><Search size={22} aria-hidden="true" /></div>
              <h3>No matching vehicles</h3>
              <p>Try a different search or clear some filters to see more options.</p>
              <button type="button" className="button button--secondary" onClick={() => {
                setSearch('')
                setFuel('')
                setBodyType('')
                setBudget('')
              }}>Clear filters</button>
            </div>
          )}
        </section>

        <section className="trust-band" aria-label="About AutoCompare">
          <div className="trust-band__icon"><ShieldCheck size={21} aria-hidden="true" /></div>
          <div>
            <h2>Useful numbers. Clear context.</h2>
            <p>Scores are relative to the vehicles you choose. City prices are estimates based on sample RTO and insurance rates.</p>
          </div>
          <span className="trust-band__tag">Built for better decisions</span>
        </section>
      </div>
    </main>
  )
}
