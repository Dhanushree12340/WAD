import { ArrowRight, X } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAutoCompare } from '../context/AutoCompareContext.jsx'
import { VehicleImage } from './VehicleImage.jsx'

export function CompareTray() {
  const { vehicles, selectedVehicleIds, clearVehicles } = useAutoCompare()
  const navigate = useNavigate()
  const location = useLocation()
  const selected = selectedVehicleIds
    .map((id) => vehicles.find((vehicle) => vehicle.id === id))
    .filter(Boolean)

  if (!selected.length) return null

  const comparePath = `/compare?vehicles=${selected.map((vehicle) => vehicle.id).join(',')}`
  const isOnComparePage = location.pathname === '/compare'

  return (
    <aside className="compare-tray" aria-label="Selected vehicles for comparison">
      <div className="page-container compare-tray__inner">
        <div className="compare-tray__selection">
          <span className="compare-tray__label">Your comparison <strong>{selected.length}/3</strong></span>
          <div className="compare-tray__vehicles">
            {selected.map((vehicle) => (
              <span className="tray-vehicle" key={vehicle.id}>
                <VehicleImage vehicle={vehicle} className="tray-vehicle__image" alt="" />
                <span>{vehicle.name}</span>
              </span>
            ))}
            {selected.length < 2 && <span className="tray-hint">Add one more vehicle to compare</span>}
          </div>
        </div>
        <div className="compare-tray__actions">
          <button type="button" className="button button--quiet button--small" onClick={clearVehicles}>
            <X size={15} aria-hidden="true" /> Clear all
          </button>
          {isOnComparePage ? (
            <a className="button button--primary button--small" href="#comparison-table">
              View comparison <ArrowRight size={16} aria-hidden="true" />
            </a>
          ) : (
            <button type="button" className="button button--primary button--small" onClick={() => navigate(comparePath)}>
              Compare now <ArrowRight size={16} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </aside>
  )
}
