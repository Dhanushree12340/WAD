const EVENT_LIMITS = {
  search: { minimum: 1, maximum: 50 },
  compare: { minimum: 2, maximum: 3 },
  vehicle_view: { minimum: 1, maximum: 1 },
}

export async function recordVehicleActivity(eventType, vehicleSlugs) {
  const limits = EVENT_LIMITS[eventType]
  if (!limits || !Array.isArray(vehicleSlugs)) return
  const uniqueSlugs = [...new Set(vehicleSlugs.filter(Boolean))]
  if (uniqueSlugs.length < limits.minimum || uniqueSlugs.length > limits.maximum) return

  try {
    const { supabase } = await import('./supabase.js')
    if (!supabase) return

    const { error } = await supabase.rpc('record_vehicle_activity', {
      p_event_type: eventType,
      p_vehicle_slugs: uniqueSlugs,
    })
    if (error) console.warn('Could not record anonymous vehicle interest.', error.message)
  } catch (error) {
    console.warn('Could not record anonymous vehicle interest.', error)
  }
}
