import { useState } from 'react'
import { Bike, CarFront } from 'lucide-react'

export function VehicleImage({
  vehicle,
  className = '',
  alt,
  loading = 'lazy',
  fetchPriority,
  width = 1200,
  height = 800,
}) {
  const [failed, setFailed] = useState(false)
  const isBike = vehicle?.vehicle_type === 'bike'

  if (!vehicle?.image_url || failed) {
    const PlaceholderIcon = isBike ? Bike : CarFront
    return (
      <div className={`vehicle-image-fallback ${className}`} role="img" aria-label={`${vehicle?.name || 'Vehicle'} image unavailable`}>
        <PlaceholderIcon size={34} aria-hidden="true" />
      </div>
    )
  }

  return (
    <img
      className={className}
      src={vehicle.image_url}
      alt={alt || `${vehicle.brand_name} ${vehicle.name}`}
      loading={loading}
      fetchPriority={fetchPriority}
      width={width}
      height={height}
      onError={() => setFailed(true)}
    />
  )
}
