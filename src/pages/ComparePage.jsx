import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeftRight, ArrowRight, BadgeCheck, Check, ChevronDown, CircleHelp, Info, Plus, Scale, ShieldCheck, X } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAutoCompare } from '../context/AutoCompareContext.jsx'
import { calculateEmi, calculateOnRoadPrice, calculateTaxBreakdown, formatLakh, formatRupees, getComparisonScores, getStandoutReasons } from '../utils/calculations.js'
import { VehicleImage } from '../components/VehicleImage.jsx'
import { recordVehicleActivity } from '../lib/analytics.js'

const SPEC_SECTIONS = [
  {
    title: 'Price & EMI',
    rows: [
      { label: 'Ex-showroom price', key: 'ex_showroom_price', direction: 'lower', format: (value) => formatLakh(value) },
      { label: 'GST rate (included in ex-showroom)', key: 'gst_rate', taxKey: 'gstRatePercentage', unit: '%' },
      { label: 'GST amount already included', key: 'gst_amount', taxKey: 'gstIncludedAmount', format: (value) => formatLakh(value) },
      { label: 'Estimated road tax / RTO', key: 'road_tax', taxKey: 'roadTaxAmount', direction: 'lower', format: (value) => formatLakh(value) },
      { label: 'RTO rate used', key: 'rto_rate', taxKey: 'rtoRatePercentage', unit: '%' },
      { label: 'Estimated insurance', key: 'insurance', taxKey: 'insuranceAmount', direction: 'lower', format: (value) => formatLakh(value) },
      { label: 'Insurance rate used', key: 'insurance_rate', taxKey: 'insuranceRatePercentage', unit: '%' },
      { label: 'Estimated on-road price', key: 'on_road_price', direction: 'lower', format: (value) => formatLakh(value) },
      { label: 'Estimated monthly EMI', key: 'emi', direction: 'lower', format: (value) => formatRupees(value) },
    ],
  },
  {
    title: 'Engine & performance',
    rows: [
      { label: 'Engine displacement', key: 'engine_cc', direction: 'higher', unit: 'cc' },
      { label: 'Maximum power', key: 'max_power_bhp', direction: 'higher', unit: 'bhp' },
      { label: 'Maximum torque', key: 'max_torque_nm', direction: 'higher', unit: 'Nm' },
      { label: 'Transmission', key: 'transmission' },
      { label: '0–100 km/h', key: 'zero_to_hundred_sec', direction: 'lower', unit: 'sec' },
    ],
  },
  {
    title: 'Mileage & fuel',
    rows: [
      { label: 'Claimed mileage', key: 'claimed_mileage', direction: 'higher', unit: 'km/l' },
      { label: 'Real-world mileage', key: 'real_world_mileage', direction: 'higher', unit: 'km/l' },
      { label: 'Fuel type', key: 'fuel_type' },
      { label: 'Fuel tank', key: 'fuel_tank_litres', direction: 'higher', unit: 'L' },
    ],
  },
  {
    title: 'Dimensions & space',
    rows: [
      { label: 'Ground clearance', key: 'ground_clearance_mm', direction: 'higher', unit: 'mm' },
      { label: 'Boot space', key: 'boot_space_litres', direction: 'higher', unit: 'L', carOnly: true },
      { label: 'Seating capacity', key: 'seating_capacity', direction: 'higher', unit: 'seats' },
    ],
  },
  {
    title: 'Safety & ratings',
    rows: [
      { label: 'Airbags', key: 'airbags_count', direction: 'higher', unit: 'airbags', carOnly: true },
      { label: 'Global NCAP rating', key: 'ncap_rating', direction: 'higher', unit: '/ 5', carOnly: true },
      { label: 'Anti-lock braking (ABS)', key: 'features.abs', boolean: true, isFeature: true },
      { label: 'Driver assistance (ADAS)', key: 'features.adas', boolean: true, isFeature: true, carOnly: true },
    ],
  },
  {
    title: 'Comfort & technology',
    rows: [
      { label: 'Sunroof', key: 'features.sunroof', boolean: true, isFeature: true, carOnly: true },
      { label: 'Touchscreen', key: 'features.touchscreen_inches', unit: 'in', isTouchscreen: true },
      { label: 'Wireless smartphone connectivity', key: 'features.wireless_carplay', boolean: true, isFeature: true },
      { label: 'Cruise control', key: 'features.cruise_control', boolean: true, isFeature: true, carOnly: true },
      { label: '360° camera', key: 'features.camera_360', boolean: true, isFeature: true, carOnly: true },
    ],
  },
]

function readPath(item, key) {
  return key.split('.').reduce((value, part) => value?.[part], item)
}

function rowValues(row, variants, vehicles, cityRate, emiEnabled) {
  return variants.map((variant, index) => {
    if (!variant) return null
    if (row.key === 'on_road_price') return calculateOnRoadPrice(variant.ex_showroom_price, cityRate)
    if (row.key === 'emi') {
      if (!emiEnabled) return null
      const onRoad = calculateOnRoadPrice(variant.ex_showroom_price, cityRate)
      return onRoad ? calculateEmi(onRoad * 0.8) : null
    }
    if (row.taxKey) return calculateTaxBreakdown(vehicles[index], variant, cityRate)?.[row.taxKey] ?? null
    return readPath(variant, row.key)
  })
}

function renderValue(row, value) {
  if (value == null || value === '') return <span className="spec-unavailable">Not listed</span>
  if (row.boolean) {
    return value
      ? <span className="feature-value feature-value--yes"><Check size={15} aria-hidden="true" /> Yes</span>
      : <span className="feature-value feature-value--no"><X size={15} aria-hidden="true" /> No</span>
  }
  if (row.isTouchscreen) {
    return Number(value) > 0 ? `${value}-inch` : <span className="spec-unavailable">Not listed</span>
  }
  if (row.format) return row.format(value)
  if (typeof value === 'number') {
    return `${Number.isInteger(value) ? value : value.toFixed(1)}${row.unit ? ` ${row.unit}` : ''}`
  }
  return value
}

function winnersFor(row, values) {
  if (!row.direction) return []
  const numbers = values.map((value) => value == null || value === '' ? Number.NaN : Number(value))
  const present = numbers.filter(Number.isFinite)
  if (present.length < 2) return []
  const best = row.direction === 'lower' ? Math.min(...present) : Math.max(...present)
  if (present.every((value) => value === best)) return []
  return numbers.map((value) => (value === best ? true : false))
}

function compareValues(values) {
  const meaningful = values.filter((value) => value != null && value !== '')
  return new Set(meaningful.map((value) => String(value))).size > 1
}

function VehicleSlot({ vehicle, variant, vehicles, selectedIds, onVehicleChange, onVariantChange, index }) {
  const otherSelectedIds = selectedIds.filter((id) => id !== vehicle?.id)
  return (
    <article className={`compare-vehicle-card ${vehicle ? '' : 'compare-vehicle-card--empty'}`}>
      {vehicle ? (
        <>
          <div className="compare-vehicle-card__topline">
            <span className="eyebrow">Option {index + 1}</span>
            <button type="button" className="change-vehicle" onClick={() => document.getElementById(`vehicle-slot-${index}`)?.focus()}>
              <ArrowLeftRight size={14} aria-hidden="true" /> Change
            </button>
          </div>
          <div className="compare-vehicle-card__image-wrap">
            <VehicleImage vehicle={vehicle} className="compare-vehicle-card__image" />
          </div>
          <div className="compare-vehicle-card__identity">
            <span>{vehicle.brand_name}</span>
            <h2>{vehicle.name}</h2>
          </div>
        </>
      ) : (
        <div className="compare-vehicle-card__empty-message">
          <span className="compare-vehicle-card__empty-icon"><Plus size={20} aria-hidden="true" /></span>
          <strong>Add another vehicle</strong>
          <span>Pick an option to complete your comparison</span>
        </div>
      )}
      <label className="compare-select-label">
        <span>{vehicle ? 'Change vehicle' : 'Choose vehicle'}</span>
        <span className="select-control">
          <select
            id={`vehicle-slot-${index}`}
            value={vehicle?.id || ''}
            onChange={(event) => onVehicleChange(index, event.target.value)}
            aria-label={`Choose vehicle for option ${index + 1}`}
          >
            <option value="">Select a vehicle</option>
            {vehicles.map((option) => (
              <option key={option.id} value={option.id} disabled={otherSelectedIds.includes(option.id)}>
                {option.brand_name} {option.name}
              </option>
            ))}
          </select>
          <ChevronDown size={15} aria-hidden="true" />
        </span>
      </label>
      {vehicle && (
        <label className="compare-select-label">
          <span>Variant</span>
          <span className="select-control">
            <select
              value={variant?.id || ''}
              onChange={(event) => onVariantChange(vehicle.id, event.target.value)}
              aria-label={`Select ${vehicle.name} variant`}
            >
              {vehicle.variants.map((item) => (
                <option value={item.id} key={item.id}>{item.variant_name}</option>
              ))}
            </select>
            <ChevronDown size={15} aria-hidden="true" />
          </span>
        </label>
      )}
    </article>
  )
}

export function ComparePage() {
  const {
    vehicles,
    cityRate,
    selectedCity,
    selectedVehicleIds,
    selectedVariants,
    setSelectedVariants,
    setVehicleAt,
    isLoading,
  } = useAutoCompare()
  const [, setSearchParams] = useSearchParams()
  const [showDifferences, setShowDifferences] = useState(false)
  const [highlightWinners, setHighlightWinners] = useState(true)
  const [emiEnabled, setEmiEnabled] = useState(false)
  const [thirdSlotOpen, setThirdSlotOpen] = useState(false)
  const lastTrackedComparison = useRef('')

  const comparedVehicles = useMemo(
    () => selectedVehicleIds
      .map((id) => vehicles.find((vehicle) => vehicle.id === id))
      .filter(Boolean),
    [selectedVehicleIds, vehicles],
  )

  const variants = comparedVehicles.map((vehicle) => (
    vehicle.variants.find((variant) => variant.id === selectedVariants[vehicle.id]) || vehicle.variants[0] || null
  ))
  const scores = useMemo(() => getComparisonScores(comparedVehicles, variants, cityRate), [comparedVehicles, variants, cityRate])
  const standoutReasons = useMemo(() => getStandoutReasons(comparedVehicles, variants, cityRate), [comparedVehicles, variants, cityRate])

  useEffect(() => {
    if (comparedVehicles.length) {
      document.title = `${comparedVehicles.map((vehicle) => vehicle.name).join(' vs ')} | AutoCompare`
    } else {
      document.title = 'Compare vehicles | AutoCompare'
    }
  }, [comparedVehicles])

  useEffect(() => {
    const slugs = comparedVehicles.map((vehicle) => vehicle.slug)
    if (slugs.length < 2) {
      lastTrackedComparison.current = ''
      return
    }

    const signature = [...slugs].sort().join('|')
    if (lastTrackedComparison.current === signature) return
    lastTrackedComparison.current = signature
    void recordVehicleActivity('compare', slugs)
  }, [comparedVehicles])

  function updateVariant(vehicleId, variantId) {
    setSelectedVariants((current) => ({ ...current, [vehicleId]: variantId }))
  }

  function updateVehicleAt(index, vehicleId) {
    const next = [...selectedVehicleIds]
    if (vehicleId) next[index] = vehicleId
    else next.splice(index, 1)
    const nextIds = next.filter(Boolean).slice(0, 3)
    setVehicleAt(index, vehicleId)
    if (index === 2 && !vehicleId) setThirdSlotOpen(false)
    setSearchParams(nextIds.length ? { vehicles: nextIds.join(',') } : {}, { replace: true })
  }

  const currentVehicleType = comparedVehicles[0]?.vehicle_type
  const activeSections = SPEC_SECTIONS.map((section) => ({
    ...section,
    rows: section.rows.filter((row) => !row.carOnly || currentVehicleType !== 'bike'),
  }))
  const visibleSections = activeSections
    .map((section) => ({
      ...section,
      rows: section.rows.filter((row) => {
        if (row.key === 'emi' && !emiEnabled) return false
        return !showDifferences || compareValues(rowValues(row, variants, comparedVehicles, cityRate, emiEnabled))
      }),
    }))
    .filter((section) => section.rows.length)

  if (isLoading) {
    return (
      <main className="page-container page-main">
        <div className="page-heading">
          <span className="eyebrow">Side-by-side comparison</span>
          <h1>Loading your comparison</h1>
          <p>Getting the latest vehicle data and city estimates.</p>
        </div>
        <p className="visually-hidden" role="status">Loading comparison data</p>
        <div className="comparison-loading" aria-busy="true" inert aria-hidden="true">
          <div />
          <div />
        </div>
      </main>
    )
  }

  return (
    <main className="page-container page-main compare-page">
      <div className="page-heading page-heading--row">
        <div>
          <span className="eyebrow">Your shortlist, side by side</span>
          <h1>Compare vehicles</h1>
          <p>Choose variants to see the details that matter for your next ride.</p>
        </div>
        <Link to="/" className="button button--secondary"><ArrowRight size={16} aria-hidden="true" className="icon-rotate-180" /> Browse vehicles</Link>
      </div>

      <section className="comparison-vehicles" aria-label="Vehicles being compared">
        {Array.from({
          length: comparedVehicles.length >= 3 || thirdSlotOpen ? 3 : 2,
        }, (_, index) => (
          <VehicleSlot
            key={`slot-${index}`}
            index={index}
            vehicle={comparedVehicles[index] || null}
            variant={variants[index]}
            vehicles={vehicles}
            selectedIds={selectedVehicleIds}
            onVehicleChange={updateVehicleAt}
            onVariantChange={updateVariant}
          />
        ))}
      </section>
      {comparedVehicles.length === 2 && !thirdSlotOpen && (
        <button type="button" className="add-third-vehicle" onClick={() => setThirdSlotOpen(true)}>
          <Plus size={16} aria-hidden="true" /> Add a third vehicle
        </button>
      )}

      {comparedVehicles.length < 2 ? (
        <div className="empty-state compare-empty-state">
          <div className="empty-state__icon"><Scale size={23} aria-hidden="true" /></div>
          <h2>Add at least two vehicles</h2>
          <p>Choose vehicles above, or browse the catalog and add them to your comparison tray.</p>
          <Link to="/" className="button button--primary">Browse the catalog <ArrowRight size={16} aria-hidden="true" /></Link>
        </div>
      ) : (
        <>
          <section className="decision-section" aria-labelledby="decision-heading">
            <div className="section-heading">
              <div>
                <span className="eyebrow">Quick decision</span>
                <h2 id="decision-heading">The differences at a glance</h2>
              </div>
              <span className="estimate-note"><Info size={14} aria-hidden="true" /> City estimates for {selectedCity}</span>
            </div>
            <div className="decision-grid">
              {comparedVehicles.map((vehicle, index) => {
                const currentVariant = variants[index]
                const onRoad = calculateOnRoadPrice(currentVariant?.ex_showroom_price, cityRate)
                return (
                  <article className="decision-card" key={vehicle.id}>
                    <div className="decision-card__title">
                      <span className="decision-card__rank">0{index + 1}</span>
                      <div><span>{vehicle.brand_name}</span><h3>{vehicle.name}</h3></div>
                    </div>
                    <div className="score-head">
                      <span>Spec score</span>
                      <strong>{scores.overall[index]}<small>/100</small></strong>
                    </div>
                    <div className="score-track" role="img" aria-label={`${vehicle.name} score ${scores.overall[index]} out of 100`}>
                      <span style={{ width: `${scores.overall[index]}%` }} />
                    </div>
                    <div className="score-breakdown">
                      {scores.categories.map((category) => (
                        <div key={category.key}>
                          <span>{category.label}</span>
                          <strong>{category.values[index] == null ? '—' : category.values[index]}</strong>
                        </div>
                      ))}
                    </div>
                    <div className="decision-card__price">
                      <span>Estimated on-road</span>
                      <strong>{formatLakh(onRoad)}</strong>
                    </div>
                    <div className="standout-block">
                      <span className="standout-block__label"><BadgeCheck size={15} aria-hidden="true" /> Stands out for</span>
                      {standoutReasons[index]?.reasons.length ? (
                        <ul>
                          {standoutReasons[index].reasons.map((reason) => <li key={reason}>{reason}</li>)}
                        </ul>
                      ) : (
                        <p>Balanced against the selected alternatives on the available specs.</p>
                      )}
                    </div>
                    <div className="expert-note">
                      <ShieldCheck size={15} aria-hidden="true" />
                      <p>{vehicle.expert_verdict || 'Review the specification table to see how this vehicle compares.'}</p>
                    </div>
                    <Link to={`/vehicle/${vehicle.slug}`} className="text-link decision-card__link">Explore vehicle <ArrowRight size={14} aria-hidden="true" /></Link>
                  </article>
                )
              })}
            </div>
            <p className="score-disclaimer"><CircleHelp size={14} aria-hidden="true" /> Scores are normalized within this comparison and weight the five categories equally. They are directional summaries, not independent safety ratings.</p>
          </section>

          <section className="spec-section" id="comparison-table" aria-labelledby="spec-heading">
            <div className="section-heading section-heading--stack-mobile">
              <div>
                <span className="eyebrow">Details, not guesswork</span>
                <h2 id="spec-heading">Specification comparison</h2>
              </div>
              <div className="table-controls" role="group" aria-label="Comparison table options">
                <label className="toggle-control">
                  <input type="checkbox" checked={showDifferences} onChange={(event) => setShowDifferences(event.target.checked)} />
                  <span className="toggle-control__visual" aria-hidden="true" />
                  Show differences
                </label>
                <label className="toggle-control">
                  <input type="checkbox" checked={highlightWinners} onChange={(event) => setHighlightWinners(event.target.checked)} />
                  <span className="toggle-control__visual" aria-hidden="true" />
                  Highlight best
                </label>
                <label className="toggle-control">
                  <input type="checkbox" checked={emiEnabled} onChange={(event) => setEmiEnabled(event.target.checked)} />
                  <span className="toggle-control__visual" aria-hidden="true" />
                  Show EMI
                </label>
                <p className="table-controls__help">Differences hides matching rows · Best marks the better numeric value · EMI adds an estimated monthly payment.</p>
              </div>
            </div>

            {visibleSections.length === 0 && (
              <p className="empty-differences" role="status">No differing rows are available. Turn off “Show differences” to see all specifications.</p>
            )}
            {visibleSections.map((section) => {
              return (
                <details className="spec-group" key={section.title} open>
                  <summary>
                    <span>{section.title}</span>
                    <ChevronDown size={17} aria-hidden="true" />
                  </summary>
                  <div className="table-scroll" tabIndex="0" role="region" aria-label={`${section.title} comparison table`}>
                    <table className="spec-table">
                      <caption className="visually-hidden">{section.title} comparison for {comparedVehicles.map((vehicle) => vehicle.name).join(', ')}</caption>
                      <thead>
                        <tr>
                          <th scope="col">Specification</th>
                          {comparedVehicles.map((vehicle) => <th scope="col" key={vehicle.id}>{vehicle.brand_name} {vehicle.name}</th>)}
                        </tr>
                      </thead>
                      <tbody>
                        {section.rows.map((row) => {
                          const values = rowValues(row, variants, comparedVehicles, cityRate, emiEnabled)
                          const winners = winnersFor(row, values)
                          return (
                            <tr key={row.key}>
                              <th scope="row">{row.label}</th>
                              {values.map((value, index) => (
                                <td key={comparedVehicles[index].id}>
                                  <span className={highlightWinners && winners[index] ? 'winner-cell' : ''}>
                                    {renderValue(row, value)}
                                    {highlightWinners && winners[index] && <span className="visually-hidden"> (best)</span>}
                                  </span>
                                </td>
                              ))}
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                </details>
              )
            })}
            <p className="table-footnote">GST is shown as an estimated amount already included in ex-showroom pricing and is not added again. RTO and insurance use the selected city’s sample percentages, not an official registration quote. EMI assumes 20% down payment, 9.5% annual interest, and a 60-month term.</p>
          </section>
        </>
      )}
    </main>
  )
}
