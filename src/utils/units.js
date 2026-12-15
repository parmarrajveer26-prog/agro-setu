export const WEIGHT_UNITS = {
  kg: {
    id: 'kg',
    label: 'kg (1 kg)',
    shortLabel: 'kg',
    shortByLang: { en: 'kg', gu: 'કિલો', hi: 'किग्रा' },
    fullByLang: {
      en: '1 kg (Retail)',
      gu: '૧ કિલો (છૂટક)',
      hi: '1 किग्रा (खुदरा)',
    },
    factor: 1,
  },
  man: {
    id: 'man',
    label: 'Man / મણ (20 kg)',
    shortLabel: 'Man',
    shortByLang: { en: 'Man', gu: 'મણ', hi: 'मन' },
    fullByLang: {
      en: '1 Man = 20 kg',
      gu: '૧ મણ = ૨૦ કિલો',
      hi: '1 मन = 20 किग्रा',
    },
    factor: 20,
  },
  quintal: {
    id: 'quintal',
    label: 'Quintal (100 kg)',
    shortLabel: 'Quintal',
    shortByLang: { en: 'Quintal', gu: 'ક્વિન્ટલ', hi: 'क्विंटल' },
    fullByLang: {
      en: '1 Quintal = 100 kg',
      gu: '૧ ક્વિન્ટલ = ૧૦૦ કિલો',
      hi: '1 क्विंटल = 100 किग्रा',
    },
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

export function getUnitShortLabel(unit = 'kg', lang = 'en') {
  const entry = WEIGHT_UNITS[unit] || WEIGHT_UNITS.kg
  return entry.shortByLang?.[lang] || entry.shortLabel
}

export function getUnitFullLabel(unit = 'kg', lang = 'en') {
  const entry = WEIGHT_UNITS[unit] || WEIGHT_UNITS.kg
  return entry.fullByLang?.[lang] || entry.label
}

export function round2(value) {
  const num = Number(value)
  if (!Number.isFinite(num)) return 0
  return Math.round((num + Number.EPSILON) * 100) / 100
}

export function formatNum(value) {
  const n = round2(value)
  return String(n)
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

export function formatWeightSmart(kg, lang = 'en') {
  const k = round2(kg)
  const kgWord = getUnitShortLabel('kg', lang)
  const manWord = getUnitShortLabel('man', lang)
  const qtlWord = lang === 'gu' ? 'ક્વિન્ટલ' : lang === 'hi' ? 'क्विंटल' : 'Qtl'

  if (k >= 100) {
    return `${formatNum(k)} ${kgWord} (${formatNum(k / 20)} ${manWord} • ${formatNum(k / 100)} ${qtlWord})`
  }
  if (k >= 20) {
    return `${formatNum(k)} ${kgWord} (${formatNum(k / 20)} ${manWord})`
  }
  return `${formatNum(k)} ${kgWord}`
}

export function getPriceTiers(pricePerKg) {
  const p = round2(pricePerKg)
  return {
    kg: formatNum(p),
    man: formatNum(round2(p * 20)),
    quintal: formatNum(round2(p * 100)),
  }
}

export function calculateCartBreakdown(
  cartItems = [],
  fulfillmentType = 'Scheduled Delivery'
) {
  return cartItems.reduce(
    (acc, item) => {
      const crop = item.crop || {}
      const qty = round2(item.qty)
      const unitPrice = round2(crop.price_per_kg)
      const sub = Math.round(qty * unitPrice)
      const pFee = Math.round(sub * 0.05)

      // Exact mirror of Supabase place_cart_order community free-delivery unlock
      const stockKg = Math.max(0, round2(crop.stock_kg || 0))
      const effectiveTarget = Math.max(
        round2(crop.drop_target_kg || stockKg),
        stockKg
      )
      const reservedAfter = round2(effectiveTarget - stockKg + qty)
      const dropFree =
        crop.listing_type === 'harvest_drop' &&
        crop.batch_free_delivery_kg != null &&
        reservedAfter >= round2(crop.batch_free_delivery_kg)

      const dFee =
        fulfillmentType === 'Farm Pickup' || dropFree || sub >= 500 ? 0 : 30

      return {
        subtotal: acc.subtotal + sub,
        platformFee: acc.platformFee + pFee,
        deliveryFee: acc.deliveryFee + dFee,
        hasDropFreeDelivery: acc.hasDropFreeDelivery || dropFree,
      }
    },
    { subtotal: 0, platformFee: 0, deliveryFee: 0, hasDropFreeDelivery: false }
  )
}