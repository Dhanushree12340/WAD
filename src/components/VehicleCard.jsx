import { ArrowUpRight, Check, Fuel, Gauge, Plus, Zap } from 'lucide-react'
import { Link } from 'react-router-dom'
import { calculateOnRoadPrice, formatLakh } from '../utils/calculations.js'
import { VehicleImage } from './VehicleImage.jsx'

export function VehicleCard({ vehicle, cityRate, selected, isFull, onToggle }) {
  const variant = [...(vehicle.variants || [])].sort((a, b) => a.ex_showroom_price - b.ex_showroom_price)[0]
  const onRoadPrice = calculateOnRoadPrice(variant?.ex_showroom_price, cityRate)
  const actionLabel = selected ? 'Remove from comparison' : `Add ${vehicle.brand_name} ${vehicle.name} to comparison`

  return (
    <article className="vehicle-card">
      <Link to={`/vehicle/${vehicle.slug}`} className="vehicle-card__image-link">
        <VehicleImage vehicle={vehicle} className="vehicle-card__image" />
        <span className="vehicle-card__type">{vehicle.vehicle_type === 'bike' ? 'Bike' : vehicle.body_type}</span>
      </Link>
      <div className="vehicle-card__body">
        <div className="vehicle-card__heading">
          <div>
            <p className="eyebrow">{vehicle.brand_name}</p>
            <h3><Link to={`/vehicle/${vehicle.slug}`}>{vehicle.name}</Link></h3>
          </div>
          <Link className="icon-link" to={`/vehicle/${vehicle.slug}`} aria-label={`View ${vehicle.brand_name} ${vehicle.name}`}>
            <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
        </div>
        <div className="vehicle-card__prices">
          <div>
            <span>Starts at</span>
            <strong>{formatLakh(variant?.ex_showroom_price)}</strong>
            <small>Ex-showroom</small>
          </div>
          <div className="vehicle-card__onroad">
            <span>On-road · {cityRate?.city_name || 'City estimate'}</span>
            <strong>{formatLakh(onRoadPrice)}</strong>
            <small>Estimated</small>
          </div>
        </div>
        <div className="vehicle-card__specs">
          <span><Gauge size={15} aria-hidden="true" /> {variant?.real_world_mileage ? `${variant.real_world_mileage} km/l` : 'Mileage n/a'}</span>
          <span><Zap size={15} aria-hidden="true" /> {variant?.max_power_bhp ? `${variant.max_power_bhp} bhp` : 'Power n/a'}</span>
          <span><Fuel size={15} aria-hidden="true" /> {variant?.fuel_type || 'Fuel n/a'}</span>
        </div>
        <div className="vehicle-card__actions">
          <Link to={`/vehicle/${vehicle.slug}`} className="text-link">View details</Link>
          <button
            type="button"
            className={`compare-button flex items-center gap-2 ${selected ? 'is-selected' : ''}`}
            onClick={() => onToggle(vehicle.id, variant?.id)}
            disabled={!selected && isFull}
            aria-label={actionLabel}
            aria-pressed={selected}
          >
            {selected ? <Check size={16} aria-hidden="true" /> : <Plus size={16} aria-hidden="true" />}
            {selected ? 'Added' : isFull ? 'Tray full' : 'Compare'}
          </button>
        </div>
      </div>
    </article>
  )
}
