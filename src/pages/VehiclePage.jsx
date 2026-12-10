import { ArrowLeft, ArrowRight, Check, Fuel, ShieldCheck } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAutoCompare } from '../context/AutoCompareContext.jsx'
import { calculateOnRoadPrice, calculateTaxBreakdown, formatLakh } from '../utils/calculations.js'
import { VehicleImage } from '../components/VehicleImage.jsx'
import { recordVehicleActivity } from '../lib/analytics.js'

export function VehiclePage() {
  const { slug } = useParams()
  const [selectedGalleryImage, setSelectedGalleryImage] = useState(null)
  const lastTrackedVehicle = useRef('')
  const {
    vehicles,
    cityRate,
    selectedVehicleIds,
    selectedVariants,
    setSelectedVariants,
    toggleVehicle,
    isLoading,
  } = useAutoCompare()
  const vehicle = vehicles.find((item) => item.slug === slug)
  const galleryImages = vehicle?.gallery_image_urls?.length
    ? vehicle.gallery_image_urls
    : vehicle?.image_url ? [vehicle.image_url] : []
  const activeGalleryImage = galleryImages.includes(selectedGalleryImage)
    ? selectedGalleryImage
    : galleryImages[0]
  const isSelected = vehicle ? selectedVehicleIds.includes(vehicle.id) : false

  useEffect(() => {
    if (isLoading) return
    document.title = vehicle ? `${vehicle.name} | AutoCompare` : 'Vehicle not found | AutoCompare'
  }, [isLoading, vehicle])

  useEffect(() => {
    if (isLoading || !vehicle) return
    if (lastTrackedVehicle.current === vehicle.slug) return
    lastTrackedVehicle.current = vehicle.slug
    void recordVehicleActivity('vehicle_view', [vehicle.slug])
  }, [isLoading, vehicle])

  if (isLoading) {
    return (
      <main className="page-container page-main">
        <div className="page-heading"><span className="eyebrow">Vehicle details</span><h1>Loading vehicle</h1></div>
        <div className="vehicle-detail-skeleton" aria-busy="true"><div /><div /></div>
      </main>
    )
  }

  if (!vehicle) {
    return (
      <main className="page-container page-main">
        <div className="empty-state">
          <div className="empty-state__icon"><Fuel size={22} aria-hidden="true" /></div>
          <h1>Vehicle not found</h1>
          <p>It may have been removed from the catalog. Browse the vehicles we currently compare.</p>
          <Link to="/" className="button button--primary">Back to vehicles <ArrowRight size={16} aria-hidden="true" /></Link>
        </div>
      </main>
    )
  }

  const lowestPrice = Math.min(...vehicle.variants.map((variant) => variant.ex_showroom_price))
  const highestPrice = Math.max(...vehicle.variants.map((variant) => variant.ex_showroom_price))

  function addVariant(variant) {
    if (isSelected) {
      setSelectedVariants((current) => ({ ...current, [vehicle.id]: variant.id }))
      return
    }
    toggleVehicle(vehicle.id, variant.id)
  }

  return (
    <main className="page-container page-main vehicle-detail-page">
      <Link to="/" className="back-link"><ArrowLeft size={16} aria-hidden="true" /> All vehicles</Link>
      <section className="vehicle-detail-hero">
        <div className="vehicle-detail-gallery">
          <div className="vehicle-detail-hero__image-wrap">
            <VehicleImage
              key={activeGalleryImage}
              vehicle={{ ...vehicle, image_url: activeGalleryImage }}
              className="vehicle-detail-hero__image"
              loading="eager"
              fetchPriority="high"
              width={736}
              height={920}
            />
            <span className="vehicle-card__type">{vehicle.vehicle_type === 'bike' ? 'Bike' : vehicle.body_type}</span>
          </div>
          {galleryImages.length > 1 && (
            <div className="vehicle-detail-gallery__thumbnails" aria-label={`${vehicle.name} photos`}>
              {galleryImages.map((image, index) => (
                <button
                  type="button"
                  key={image}
                  className={image === activeGalleryImage ? 'vehicle-detail-gallery__thumbnail is-active' : 'vehicle-detail-gallery__thumbnail'}
                  aria-label={`Show ${vehicle.name} photo ${index + 1}`}
                  aria-pressed={image === activeGalleryImage}
                  onClick={() => setSelectedGalleryImage(image)}
                >
                  <img
                    src={image}
                    alt=""
                    width="736"
                    height="920"
                    loading="lazy"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="vehicle-detail-hero__content">
          <span className="eyebrow">{vehicle.brand_name} · {vehicle.body_type}</span>
          <h1>{vehicle.name}</h1>
          <p>{vehicle.expert_verdict || 'Explore the available variants and compare this vehicle with your shortlist.'}</p>
          <div className="detail-price-range">
            <span>Ex-showroom range</span>
            <strong>{formatLakh(lowestPrice)} <span>to</span> {formatLakh(highestPrice)}</strong>
          </div>
          <div className="detail-hero__actions">
            <Link to="/" className="button button--secondary"><ArrowLeft size={16} aria-hidden="true" /> Browse catalog</Link>
            {isSelected && <Link to="/compare" className="button button--primary">Open comparison <ArrowRight size={16} aria-hidden="true" /></Link>}
          </div>
          <div className="detail-highlights" aria-label="Vehicle highlights">
            <div><span>Starting price</span><strong>{formatLakh(lowestPrice)}</strong></div>
            <div><span>Top power</span><strong>{Math.max(...vehicle.variants.map((variant) => variant.max_power_bhp || 0))} bhp</strong></div>
            <div><span>Variants</span><strong>{vehicle.variants.length} options</strong></div>
          </div>
        </div>
      </section>

      <section className="variant-section" aria-labelledby="variants-heading">
        <div className="section-heading">
          <div>
            <span className="eyebrow">Choose your trim</span>
            <h2 id="variants-heading">Available variants</h2>
          </div>
          <p>On-road amounts are estimates for {cityRate?.city_name || 'your selected city'}.</p>
        </div>
        <div className="table-scroll variant-table-wrap" tabIndex="0" role="region" aria-label={`${vehicle.name} variant comparison`}>
          <table className="spec-table variant-table">
            <caption className="visually-hidden">Available {vehicle.name} variants, specifications, and estimated prices</caption>
            <thead>
              <tr>
                <th scope="col">Variant</th>
                <th scope="col">Engine</th>
                <th scope="col">Power</th>
                <th scope="col">Real-world mileage</th>
                <th scope="col">Ex-showroom</th>
                <th scope="col">GST / RTO estimate</th>
                <th scope="col">On-road estimate</th>
                <th scope="col"><span className="visually-hidden">Compare action</span></th>
              </tr>
            </thead>
            <tbody>
              {vehicle.variants.map((variant) => {
                const onRoadPrice = calculateOnRoadPrice(variant.ex_showroom_price, cityRate)
                const taxes = calculateTaxBreakdown(vehicle, variant, cityRate)
                const isVariantSelected = selectedVariants[vehicle.id] === variant.id && isSelected
                const isTrayFull = selectedVehicleIds.length >= 3 && !isSelected
                return (
                  <tr key={variant.id}>
                    <th scope="row">
                      <strong>{variant.variant_name}</strong>
                      <span className="variant-table__meta">{variant.fuel_type} · {variant.transmission}</span>
                    </th>
                    <td>{variant.engine_cc ? `${variant.engine_cc} cc` : '—'}</td>
                    <td>{variant.max_power_bhp ? `${variant.max_power_bhp} bhp` : '—'}</td>
                    <td>{variant.real_world_mileage ? `${variant.real_world_mileage} km/l` : '—'}</td>
                    <td>{formatLakh(variant.ex_showroom_price)}</td>
                    <td className="variant-table__taxes">
                      <span>GST {taxes?.gstRatePercentage ?? '—'}% · {formatLakh(taxes?.gstIncludedAmount)}</span>
                      <span>RTO {taxes?.rtoRatePercentage ?? '—'}% · {formatLakh(taxes?.roadTaxAmount)}</span>
                    </td>
                    <td className="variant-table__onroad">{formatLakh(onRoadPrice)}</td>
                    <td>
                      <button
                        type="button"
                        className={`button button--small ${isVariantSelected ? 'button--selected' : 'button--secondary'}`}
                        onClick={() => addVariant(variant)}
                        disabled={isTrayFull}
                        aria-pressed={isVariantSelected}
                      >
                        {isVariantSelected ? <Check size={15} aria-hidden="true" /> : <ArrowRight size={15} aria-hidden="true" />}
                        {isVariantSelected ? 'Added' : isTrayFull ? 'Tray full' : 'Compare'}
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>
      <p className="table-footnote"><ShieldCheck size={14} aria-hidden="true" /> Figures are illustrative sample data and should be verified with the manufacturer or dealer before purchase.</p>
    </main>
  )
}
