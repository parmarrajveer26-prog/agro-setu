export const WEIGHT_UNITS = {
  kg: { id: 'kg', label: 'kg (1 kg)', shortLabel: 'kg', factor: 1 },
  man: { id: 'man', label: 'Man / મણ (20 kg)', shortLabel: 'Man', factor: 20 },
  quintal: {
    id: 'quintal',
    label: 'Quintal (100 kg)',
    shortLabel: 'Quintal',
    factor: 100,
  },
}

export const UNIT_LIST = [
  WEIGHT_UNITS.kg,
  WEIGHT_UNITS.man,
  WEIGHT_UNITS.quintal,
]

export function getUnitFactor(unit = 'kg') {
  return WEIGHT_UNITS[unit]?.factor || 1
}

export function getUnitShortLabel(unit = 'kg') {
  return WEIGHT_UNITS[unit]?.shortLabel || 'kg'
}

export function round2(value) {
  const num = Number(value)
  if (!Number.isFinite(num)) return 0
  return Math.round((num + Number.EPSILON) * 100) / 100
}

export function formatNum(value) {
  const n = round2(value)
  return Number.isInteger(n) ? String(n) : String(n)
}

export function toKg(qty, unit = 'kg') {
  return round2(Number(qty || 0) * getUnitFactor(unit))
}

export function fromKg(kg, unit = 'kg') {
  return round2(Number(kg || 0) / getUnitFactor(unit))
}

export function priceToPerKg(pricePerUnit, unit = 'kg') {
  return round2(Number(pricePerUnit || 0) / getUnitFactor(unit))
}

export function priceFromPerKg(pricePerKg, unit = 'kg') {
  return round2(Number(pricePerKg || 0) * getUnitFactor(unit))
}

export function getWholesalePricePerKg(basePricePerKg) {
  return Math.max(1, round2(Number(basePricePerKg || 0) * 0.88))
}

export function getBulkMoqKg(stockKg, minOrderKg = 1) {
  const stock = Number(stockKg || 0)
  const min = Number(minOrderKg || 1)
  return Math.min(stock, Math.max(20, min))
}

// Human-friendly automatic multi-unit weight string: e.g. "500 kg (25 Man • 5 Qtl)"
export function formatWeightSmart(kg) {
  const k = round2(kg)
  if (k >= 100) {
    return `${formatNum(k)} kg (${formatNum(k / 20)} Man • ${formatNum(k / 100)} Qtl)`
  }
  if (k >= 20) {
    return `${formatNum(k)} kg (${formatNum(k / 20)} Man)`
  }
  return `${formatNum(k)} kg`
}

export function getPriceTiers(pricePerKg) {
  const p = round2(pricePerKg)
  return {
    kg: formatNum(p),
    man: formatNum(round2(p * 20)),
    quintal: formatNum(round2(p * 100)),
  }
}

// Exact match with Supabase place_cart_order() math
export function calculateCartBreakdown(cartItems = [], fulfillmentType = 'Scheduled Delivery') {
  return cartItems.reduce(
    (acc, item) => {
      const qty = round2(item.qty)
      const unitPrice = round2(item.crop?.price_per_kg)
      const sub = Math.round(qty * unitPrice)
      const pFee = Math.round(sub * 0.05)
      const dFee = fulfillmentType === 'Farm Pickup' ? 0 : sub >= 500 ? 0 : 30
      return {
        subtotal: acc.subtotal + sub,
        platformFee: acc.platformFee + pFee,
        deliveryFee: acc.deliveryFee + dFee,
      }
    },
    { subtotal: 0, platformFee: 0, deliveryFee: 0 }
  )
}