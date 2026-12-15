import { round2 } from './units'

const PERISHABLE_CATEGORIES = new Set(['Vegetables', 'Fruits', 'Dairy'])

export function isPerishableCategory(category = '') {
  return PERISHABLE_CATEGORIES.has(category)
}

// Deterministic, scannable Batch Passport ID (e.g. AS-1001-261215-9F2A)
export function getBatchCode(crop) {
  if (!crop) return 'AS-BATCH'
  const farmPart = (crop.farm_code || 'AS-FARM').toUpperCase()
  const rawDate = crop.next_harvest_date || crop.created_at || ''
  const dt = rawDate ? new Date(rawDate) : new Date()
  const validDt = Number.isNaN(dt.getTime()) ? new Date() : dt
  const yy = String(validDt.getFullYear()).slice(-2)
  const mm = String(validDt.getMonth() + 1).padStart(2, '0')
  const dd = String(validDt.getDate()).padStart(2, '0')
  const idPart = String(crop.id || '0000')
    .replace(/-/g, '')
    .slice(0, 4)
    .toUpperCase()
  return `${farmPart}-${yy}${mm}${dd}-${idPart}`
}

// Smart Freshness State Machine (Perishables get live harvest clock; dry crops get verified season lot)
export function getFreshnessInfo(crop, lang = 'en') {
  if (!crop) return null

  const perishable = isPerishableCategory(crop.category)
  const rawDate = crop.next_harvest_date || crop.harvest_date || crop.created_at
  const parsed = rawDate ? new Date(rawDate) : null
  const validDate = parsed && !Number.isNaN(parsed.getTime()) ? parsed : null

  const monthYear = validDate
    ? validDate.toLocaleDateString(
        lang === 'gu' ? 'gu-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN',
        { month: 'short', year: 'numeric' }
      )
    : ''

  if (!perishable) {
    return {
      tone: 'season',
      badge:
        lang === 'gu'
          ? `ચકાસાયેલ સિઝન લોટ${monthYear ? ` • ${monthYear}` : ''}`
          : lang === 'hi'
          ? `सत्यापित सीज़न लॉट${monthYear ? ` • ${monthYear}` : ''}`
          : `Verified Season Lot${monthYear ? ` • ${monthYear}` : ''}`,
      detail:
        lang === 'gu'
          ? 'સૂકો અને લાંબો સમય ટકે તેવો સીધો ખેતરનો પાક'
          : lang === 'hi'
          ? 'सीधे खेत से सूखा और टिकाऊ कृषि उत्पाद'
          : 'Shelf-stable direct farm-gate harvest lot',
    }
  }

  if (!validDate) {
    return {
      tone: 'fresh',
      badge:
        lang === 'gu'
          ? 'તાજો ખેતર પાક'
          : lang === 'hi'
          ? 'ताज़ा खेत उत्पाद'
          : 'Farm Fresh',
      detail:
        lang === 'gu'
          ? 'ઓર્ડર મુજબ ખેતરમાંથી તાજો ઉતારવામાં આવે છે'
          : lang === 'hi'
          ? 'ऑर्डर के अनुसार खेत से ताज़ा तोड़ा गया'
          : 'Harvested fresh directly on farm order',
    }
  }

  const now = new Date()
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const targetStart = new Date(
    validDate.getFullYear(),
    validDate.getMonth(),
    validDate.getDate()
  )
  const diffDays = Math.round(
    (targetStart.getTime() - todayStart.getTime()) / (1000 * 60 * 60 * 24)
  )

  if (diffDays > 0) {
    return {
      tone: 'upcoming',
      badge:
        lang === 'gu'
          ? `${diffDays} દિવસમાં તાજી લણણી`
          : lang === 'hi'
          ? `${diffDays} दिन में ताज़ी कटाई`
          : `Harvesting in ${diffDays} ${diffDays === 1 ? 'day' : 'days'}`,
      detail:
        lang === 'gu'
          ? 'બગાડ વગર ઓર્ડર મુજબ તાજો ઉતારીને મોકલવામાં આવશે'
          : lang === 'hi'
          ? 'बिना बर्बादी के ऑर्डर के अनुसार ताज़ा तोड़कर भेजा जाएगा'
          : 'Zero-waste scheduled harvest — picked fresh to order',
    }
  }

  const daysAgo = Math.abs(diffDays)
  if (daysAgo <= 2) {
    return {
      tone: 'peak',
      badge:
        lang === 'gu'
          ? daysAgo === 0
            ? 'આજે જ ઉતારેલો તાજો પાક'
            : `${daysAgo} દિવસ પહેલા ઉતારેલો`
          : lang === 'hi'
          ? daysAgo === 0
            ? 'आज ही तोड़ा गया ताज़ा उत्पाद'
            : `${daysAgo} दिन पहले तोड़ा गया`
          : daysAgo === 0
          ? 'Picked Fresh Today'
          : `Peak Fresh • ${daysAgo}d ago`,
      detail:
        lang === 'gu'
          ? 'કોલ્ડ-સ્ટોરેજ વગર સીધો ખેતરમાંથી'
          : lang === 'hi'
          ? 'बिना कोल्ड-स्टोरेज के सीधे खेत से'
          : 'Direct from field — zero cold-storage delay',
    }
  }

  return {
    tone: 'fresh',
    badge:
      lang === 'gu'
        ? `તાજો ખેતર લોટ • ${monthYear}`
        : lang === 'hi'
        ? `ताज़ा खेत लॉट • ${monthYear}`
        : `Farm Fresh Lot • ${monthYear}`,
    detail:
      lang === 'gu'
        ? 'સીધા ખેડૂત દ્વારા ચકાસાયેલ તાજો જથ્થો'
        : lang === 'hi'
        ? 'किसान द्वारा सीधे सत्यापित ताज़ी खेप'
        : 'Verified direct-from-farm batch',
  }
}

// Live Harvest Drop Progress & Community Free-Delivery Unlock Engine
export function getDropProgress(crop) {
  const isDrop = crop?.listing_type === 'harvest_drop'
  const remainingKg = Math.max(0, round2(crop?.stock_kg || 0))
  const rawTarget = round2(crop?.drop_target_kg || remainingKg)
  const targetKg = Math.max(rawTarget, remainingKg)
  const reservedKg = Math.max(0, round2(targetKg - remainingKg))
  const fillPct =
    targetKg > 0 ? Math.min(100, Math.round((reservedKg / targetKg) * 100)) : 0

  const freeThresholdKg = Math.max(
    1,
    round2(crop?.batch_free_delivery_kg || 50)
  )
  const freeDeliveryUnlocked = isDrop && reservedKg >= freeThresholdKg
  const kgToUnlockFree = Math.max(0, round2(freeThresholdKg - reservedKg))

  const cutoffDate = crop?.drop_cutoff_at
    ? new Date(crop.drop_cutoff_at)
    : null
  const validCutoff =
    cutoffDate && !Number.isNaN(cutoffDate.getTime()) ? cutoffDate : null
  const msLeft = validCutoff ? validCutoff.getTime() - Date.now() : null
  const isClosed = isDrop && msLeft != null && msLeft <= 0

  let timeLeftLabel = ''
  if (isDrop && msLeft != null && msLeft > 0) {
    const totalHours = Math.floor(msLeft / (1000 * 60 * 60))
    const days = Math.floor(totalHours / 24)
    const hours = totalHours % 24
    const mins = Math.floor((msLeft % (1000 * 60 * 60)) / (1000 * 60))
    if (days > 0) timeLeftLabel = `${days}d ${hours}h`
    else if (hours > 0) timeLeftLabel = `${hours}h ${mins}m`
    else timeLeftLabel = `${Math.max(1, mins)}m`
  }

  return {
    isDrop,
    targetKg,
    reservedKg,
    remainingKg,
    fillPct,
    freeThresholdKg,
    freeDeliveryUnlocked,
    kgToUnlockFree,
    isClosed,
    cutoffDate: validCutoff,
    timeLeftLabel,
  }
}

// Mathematically honest Fair-Share Split (identical to checkout math)
export function getFairShareSplit({
  unitPricePerKg,
  retailPricePerKg,
  qtyKg = 1,
  fulfillmentType = 'Scheduled Delivery',
  dropFreeDelivery = false,
}) {
  const safeQty = Math.max(0.01, round2(qtyKg))
  const safeUnit = Math.max(0, round2(unitPricePerKg))
  const safeRetail = Math.max(safeUnit, round2(retailPricePerKg || safeUnit))

  const farmerAmount = Math.round(safeQty * safeUnit)
  const platformFee = Math.round(farmerAmount * 0.05)
  const deliveryFee =
    fulfillmentType === 'Farm Pickup' ||
    dropFreeDelivery ||
    farmerAmount >= 500
      ? 0
      : 30
  const totalPayable = farmerAmount + platformFee + deliveryFee

  // Produce-value share (excluding optional courier fee) so farmers & buyers see clean 95/5 split
  const produceTotal = Math.max(1, farmerAmount + platformFee)
  const farmerProducePct = Math.round((farmerAmount / produceTotal) * 100)
  const platformProducePct = Math.max(0, 100 - farmerProducePct)

  const retailEquivalent = Math.round(safeQty * safeRetail)
  const hasMarketComparison = safeRetail > safeUnit
  const buyerSavings = hasMarketComparison
    ? Math.max(0, retailEquivalent - farmerAmount)
    : 0
  const buyerSavingsPct =
    hasMarketComparison && retailEquivalent > 0
      ? Math.round((buyerSavings / retailEquivalent) * 100)
      : 0

  return {
    farmerAmount,
    platformFee,
    deliveryFee,
    totalPayable,
    farmerProducePct,
    platformProducePct,
    traditionalFarmerPct: 38,
    traditionalMiddlemenPct: 62,
    hasMarketComparison,
    retailEquivalent,
    buyerSavings,
    buyerSavingsPct,
  }
}