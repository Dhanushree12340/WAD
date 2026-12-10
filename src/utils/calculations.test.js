import assert from 'node:assert/strict'
import test from 'node:test'
import { DEMO_VEHICLES } from '../data/demoVehicles.js'
import { calculateTaxBreakdown, getGstRatePercentage } from './calculations.js'

test('GST classification applies small-car fuel, engine, and length limits', () => {
  assert.equal(getGstRatePercentage(
    { vehicle_type: 'car', length_mm: 4000 },
    { fuel_type: 'Petrol', engine_cc: 1200 },
  ), 18)
  assert.equal(getGstRatePercentage(
    { vehicle_type: 'car', length_mm: 4001 },
    { fuel_type: 'Petrol', engine_cc: 1200 },
  ), 40)
  assert.equal(getGstRatePercentage(
    { vehicle_type: 'car', length_mm: 4000 },
    { fuel_type: 'Diesel', engine_cc: 1500 },
  ), 18)
  assert.equal(getGstRatePercentage(
    { vehicle_type: 'car', length_mm: 4000 },
    { fuel_type: 'Petrol', engine_cc: 1201 },
  ), 40)
  assert.equal(getGstRatePercentage(
    { vehicle_type: 'car' },
    { fuel_type: 'Petrol', engine_cc: 1200 },
  ), null)
})

test('GST classification applies the two-wheeler threshold and electric rate', () => {
  assert.equal(getGstRatePercentage(
    { vehicle_type: 'bike' },
    { fuel_type: 'Petrol', engine_cc: 350 },
  ), 18)
  assert.equal(getGstRatePercentage(
    { vehicle_type: 'bike' },
    { fuel_type: 'Petrol', engine_cc: 350.1 },
  ), 40)
  assert.equal(getGstRatePercentage(
    { vehicle_type: 'car' },
    { fuel_type: 'Electric', engine_cc: null },
  ), 5)
})

test('all bundled vehicle variants have a GST classification', () => {
  const expectedRates = new Map([
    ['toyota-land-cruiser-300', 40],
    ['tata-nexon', 18],
    ['hyundai-creta', 40],
    ['maruti-brezza', 40],
    ['mahindra-xuv-3xo', 18],
    ['kia-seltos', 40],
    ['honda-elevate', 40],
    ['royal-enfield-classic-350', 18],
    ['yamaha-r15-v4', 18],
    ['tvs-apache-rtr-160-4v', 18],
    ['bajaj-pulsar-ns200', 18],
  ])

  for (const vehicle of DEMO_VEHICLES) {
    for (const variant of vehicle.variants) {
      assert.equal(getGstRatePercentage(vehicle, variant), expectedRates.get(vehicle.slug))
    }
  }
})

test('tax breakdown reports embedded GST without adding it to on-road price', () => {
  const breakdown = calculateTaxBreakdown(
    { vehicle_type: 'car', length_mm: 3995 },
    { fuel_type: 'Petrol', engine_cc: 1199, ex_showroom_price: 815000 },
    { rto_percentage: 14.5, insurance_percentage: 3.5 },
  )

  assert.deepEqual(breakdown, {
    gstRatePercentage: 18,
    gstIncludedAmount: Math.round(815000 * 18 / 118),
    rtoRatePercentage: 14.5,
    roadTaxAmount: Math.round(815000 * 14.5 / 100),
    insuranceRatePercentage: 3.5,
    insuranceAmount: Math.round(815000 * 3.5 / 100),
    onRoadPrice: Math.round(815000 * 1.18),
  })
})
