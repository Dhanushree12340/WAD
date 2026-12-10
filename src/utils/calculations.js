export function calculateOnRoadPrice(exShowroomPrice, cityRate) {
  const price = Number(exShowroomPrice)
  if (!Number.isFinite(price) || !cityRate) return null
  const rto = Number(cityRate.rto_percentage)
  const insurance = Number(cityRate.insurance_percentage)
  if (!Number.isFinite(rto) || !Number.isFinite(insurance)) return null
  return Math.round(price * (1 + (rto + insurance) / 100))
}

export function getGstRatePercentage(vehicle, variant) {
  if (!vehicle || !variant) return null
  if (variant.fuel_type === 'Electric') return 5

  const engineCc = Number(variant.engine_cc)
  if (!Number.isFinite(engineCc)) return null

  if (vehicle.vehicle_type === 'bike') return engineCc <= 350 ? 18 : 40
  if (vehicle.vehicle_type !== 'car') return null

  const lengthMm = Number(vehicle.length_mm)
  if (!Number.isFinite(lengthMm)) return null

  const smallCarEngineLimit = variant.fuel_type === 'Diesel'
    ? 1500
    : ['Petrol', 'CNG'].includes(variant.fuel_type) ? 1200 : null
  if (smallCarEngineLimit === null) return null

  return engineCc <= smallCarEngineLimit && lengthMm <= 4000 ? 18 : 40
}

export function calculateTaxBreakdown(vehicle, variant, cityRate) {
  const exShowroomPrice = Number(variant?.ex_showroom_price)
  if (!Number.isFinite(exShowroomPrice) || exShowroomPrice <= 0) return null

  const gstRatePercentage = getGstRatePercentage(vehicle, variant)
  const rtoRatePercentage = Number(cityRate?.rto_percentage)
  const insuranceRatePercentage = Number(cityRate?.insurance_percentage)

  return {
    gstRatePercentage,
    gstIncludedAmount: gstRatePercentage === null
      ? null
      : Math.round(exShowroomPrice * gstRatePercentage / (100 + gstRatePercentage)),
    rtoRatePercentage: Number.isFinite(rtoRatePercentage) ? rtoRatePercentage : null,
    roadTaxAmount: Number.isFinite(rtoRatePercentage)
      ? Math.round(exShowroomPrice * rtoRatePercentage / 100)
      : null,
    insuranceRatePercentage: Number.isFinite(insuranceRatePercentage) ? insuranceRatePercentage : null,
    insuranceAmount: Number.isFinite(insuranceRatePercentage)
      ? Math.round(exShowroomPrice * insuranceRatePercentage / 100)
      : null,
    onRoadPrice: calculateOnRoadPrice(exShowroomPrice, cityRate),
  }
}

export function calculateEmi(principal, annualRate = 9.5, months = 60) {
  if (!Number.isFinite(principal) || principal <= 0 || months <= 0) return 0
  const monthlyRate = annualRate / 12 / 100
  if (monthlyRate === 0) return principal / months
  const factor = (1 + monthlyRate) ** months
  return Math.round((principal * monthlyRate * factor) / (factor - 1))
}

export function formatRupees(amount, { compact = false } = {}) {
  if (!Number.isFinite(Number(amount))) return '—'
  const value = Number(amount)
  if (compact && value >= 100000) return `₹${(value / 100000).toFixed(2)} L`
  return `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(value)}`
}

export function formatLakh(amount) {
  if (!Number.isFinite(Number(amount))) return '—'
  return `₹${(Number(amount) / 100000).toFixed(2)} lakh`
}

function normalizedScore(values, lowerIsBetter = false) {
  const present = values.filter((value) => Number.isFinite(value))
  if (!present.length) return null
  const minimum = Math.min(...present)
  const maximum = Math.max(...present)
  if (minimum === maximum) return values.map((value) => Number.isFinite(value) ? 70 : null)
  return values.map((value) => {
    if (!Number.isFinite(value)) return null
    const ratio = (value - minimum) / (maximum - minimum)
    return Math.round((lowerIsBetter ? 1 - ratio : ratio) * 100)
  })
}

export function getComparisonScores(vehicles, variants, cityRate) {
  const onRoadPrices = variants.map((item) => calculateOnRoadPrice(item?.ex_showroom_price, cityRate))
  const categories = [
    { key: 'value', label: 'Value', values: normalizedScore(onRoadPrices, true) },
    { key: 'efficiency', label: 'Efficiency', values: normalizedScore(variants.map((item) => item?.real_world_mileage)) },
    { key: 'performance', label: 'Power', values: normalizedScore(variants.map((item) => item?.max_power_bhp)) },
    {
      key: 'safety',
      label: 'Safety',
      values: normalizedScore(variants.map((item) => (
        item && (item.ncap_rating != null || item.airbags_count != null)
          ? Number(item.ncap_rating || 0) * 2 + Number(item.airbags_count || 0)
          : null
      ))),
    },
    {
      key: 'space',
      label: 'Space',
      values: normalizedScore(variants.map((item, index) => {
        if (!item) return null
        const clearance = Number(item.ground_clearance_mm || 0)
        const boot = Number(item.boot_space_litres || 0)
        return vehicles[index]?.vehicle_type === 'bike' ? clearance : clearance + boot * 0.1
      })),
    },
  ]

  const scores = vehicles.map((_, index) => {
    const available = categories
      .map((category) => category.values?.[index])
      .filter((value) => Number.isFinite(value))
    return available.length
      ? Math.round(available.reduce((total, value) => total + value, 0) / available.length)
      : 0
  })

  return {
    categories: categories.map((category) => ({
      ...category,
      values: category.values || vehicles.map(() => null),
    })),
    overall: scores,
  }
}

export function getStandoutReasons(vehicles, variants, cityRate) {
  const metrics = [
    {
      key: 'price',
      label: (difference) => `${formatLakh(difference)} lower estimated on-road price`,
      values: variants.map((item) => calculateOnRoadPrice(item?.ex_showroom_price, cityRate)),
      lowerIsBetter: true,
    },
    {
      key: 'power',
      label: (difference) => `${difference.toFixed(1)} bhp more power`,
      values: variants.map((item) => Number(item?.max_power_bhp)),
    },
    {
      key: 'mileage',
      label: (difference) => `${difference.toFixed(1)} km/l better real-world mileage`,
      values: variants.map((item) => Number(item?.real_world_mileage)),
    },
    {
      key: 'ground',
      label: (difference) => `${difference} mm more ground clearance`,
      values: variants.map((item) => Number(item?.ground_clearance_mm)),
    },
  ]

  return vehicles.map((vehicle, index) => {
    const reasons = []
    for (const metric of metrics) {
      const current = metric.values[index]
      const opponents = metric.values
        .map((value, opponentIndex) => ({ value, opponentIndex }))
        .filter(({ value, opponentIndex }) => opponentIndex !== index && Number.isFinite(value))
      if (!Number.isFinite(current) || !opponents.length) continue
      const best = metric.lowerIsBetter
        ? Math.min(current, ...opponents.map(({ value }) => value))
        : Math.max(current, ...opponents.map(({ value }) => value))
      if (current !== best) continue
      const nearest = metric.lowerIsBetter
        ? Math.min(...opponents.map(({ value }) => value))
        : Math.max(...opponents.map(({ value }) => value))
      const difference = Math.abs(current - nearest)
      if (difference > 0) reasons.push(metric.label(difference))
    }

    return {
      vehicle,
      reasons: reasons.slice(0, 3),
    }
  })
}
