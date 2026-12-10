import { ArrowDownUp, Bike, CarFront, ChevronDown, MapPin } from 'lucide-react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useAutoCompare } from '../context/AutoCompareContext.jsx'
import { ThemeToggle } from './ThemeToggle.jsx'

const navItems = [
  { label: 'All vehicles', to: '/', type: null },
  { label: 'Cars', to: '/?type=car', type: 'car' },
  { label: 'Bikes', to: '/?type=bike', type: 'bike' },
]

export function SiteHeader() {
  const { cityRates, selectedCity, setSelectedCity, selectedVehicleIds } = useAutoCompare()
  const location = useLocation()
  const activeType = new URLSearchParams(location.search).get('type')

  return (
    <header className="site-header">
      <div className="page-container site-header__inner">
        <Link to="/" className="brand-lockup" aria-label="AutoCompare home">
          <span className="brand-mark"><CarFront size={20} aria-hidden="true" /></span>
          <span>Auto<span>Compare</span></span>
        </Link>
        <nav className="primary-nav" aria-label="Primary">
          {navItems.map((item) => {
            const active = location.pathname === '/' && activeType === item.type
            return (
              <NavLink
                key={item.label}
                to={item.to}
                end={item.type === null}
                className={active ? 'primary-nav__link is-active' : 'primary-nav__link'}
              >
                {item.type === 'car' && <CarFront size={16} aria-hidden="true" />}
                {item.type === 'bike' && <Bike size={16} aria-hidden="true" />}
                {item.label}
              </NavLink>
            )
          })}
          <NavLink
            to="/compare"
            className={({ isActive }) => `primary-nav__link ${isActive ? 'is-active' : ''}`}
          >
            <ArrowDownUp size={16} aria-hidden="true" />
            Compare
            {selectedVehicleIds.length > 0 && <span className="nav-count">{selectedVehicleIds.length}</span>}
          </NavLink>
        </nav>
        <ThemeToggle />
        <label className="city-select-wrap">
          <MapPin size={16} aria-hidden="true" />
          <span className="city-select-wrap__label">City</span>
          <select
            aria-label="Select city for estimated on-road prices"
            value={selectedCity}
            onChange={(event) => setSelectedCity(event.target.value)}
          >
            {cityRates.map((city) => (
              <option value={city.city_name} key={city.city_name}>{city.city_name}</option>
            ))}
          </select>
          <ChevronDown size={14} aria-hidden="true" />
        </label>
      </div>
    </header>
  )
}
