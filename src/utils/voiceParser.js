import { CROP_CATALOG } from './cropCatalog'
import { round2 } from './units'

const GUJARATI_DIGITS = '૦૧૨૩૪૫૬૭૮૯'
const DEVANAGARI_DIGITS = '०१२३४५६७८९'

// Common spoken number words across English, Gujarati, and Hindi
const WORD_NUMBERS = {
  // English
  zero: 0,
  one: 1,
  a: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
  twenty: 20,
  twentyfive: 25,
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90,
  // Gujarati
  'એક': 1,
  'બે': 2,
  'ત્રણ': 3,
  'ચાર': 4,
  'પાંચ': 5,
  'છ': 6,
  'સાત': 7,
  'આઠ': 8,
  'નવ': 9,
  'દસ': 10,
  'દશ': 10,
  'અગિયાર': 11,
  'બાર': 12,
  'પંદર': 15,
  'વીસ': 20,
  'પચ્ચીસ': 25,
  'ત્રીસ': 30,
  'ચાલીસ': 40,
  'પચાસ': 50,
  'સાઈઠ': 60,
  'સિત્તેર': 70,
  'એંસી': 80,
  'નેવું': 90,
  'દોઢ': 1.5,
  'અઢી': 2.5,
  'અડધો': 0.5,
  'અડધું': 0.5,
  // Hindi
  'एक': 1,
  'दो': 2,
  'तीन': 3,
  'चार': 4,
  'पांच': 5,
  'पाँच': 5,
  'छह': 6,
  'छ': 6,
  'सात': 7,
  'आठ': 8,
  'नौ': 9,
  'दस': 10,
  'ग्यारह': 11,
  'बारह': 12,
  'पंद्रह': 15,
  'बीस': 20,
  'पच्चीस': 25,
  'तीस': 30,
  'चालीस': 40,
  'पचास': 50,
  'साठ': 60,
  'सत्तर': 70,
  'अस्सी': 80,
  'नब्बे': 90,
  'डेढ़': 1.5,
  'ढाई': 2.5,
  'आधा': 0.5,
}

const MULTIPLIERS = {
  hundred: 100,
  sau: 100,
  so: 100,
  'સો': 100,
  'सौ': 100,
  thousand: 1000,
  hajar: 1000,
  hazaar: 1000,
  'હજાર': 1000,
  'हजार': 1000,
  'हज़ार': 1000,
}

const UNIT_KEYWORDS = {
  quintal: [
    'quintal',
    'quintals',
    'qtl',
    'quintel',
    'kwintal',
    'ક્વિન્ટલ',
    'ક્વિંટલ',
    'ક્વિન્ટલે',
    'क्विंटल',
    'कुंतल',
  ],
  man: ['man', 'mann', 'maund', 'mun', 'મણ', 'મણે', 'मण', 'मन'],
  kg: [
    'kg',
    'kgs',
    'kilo',
    'kilos',
    'kilogram',
    'kilograms',
    'કિલો',
    'કિલોગ્રામ',
    'કેજી',
    'किलो',
    'किग्रा',
    'किलोग्राम',
    'केजी',
  ],
}

const PRICE_KEYWORDS = new Set([
  'rs',
  'rupee',
  'rupees',
  'inr',
  'price',
  'rate',
  'cost',
  'bhav',
  'bhaav',
  'bhave',
  'rupiya',
  'rupiye',
  'rupaya',
  'rupaiye',
  '₹',
  'રૂપિયા',
  'રૂપિયે',
  'રૂપિયાના',
  'ભાવ',
  'ભાવે',
  'ભાવથી',
  'કિંમત',
  'રેટ',
  'रुपये',
  'रुपए',
  'रुपया',
  'रुपयेमे',
  'भाव',
  'दाम',
  'कीमत',
  'रेट',
  'प्राइस',
])

const STOCK_KEYWORDS = new Set([
  'stock',
  'qty',
  'quantity',
  'weight',
  'available',
  'total',
  'સ્ટોક',
  'જથ્થો',
  'વજન',
  'પડ્યો',
  'તૈયાર',
  'स्टॉक',
  'मात्रा',
  'वजन',
  'कुल',
])

// Extra regional spoken stems & inflections mapped to exact CROP_CATALOG English names
const EXTRA_CROP_ALIASES = [
  { match: ['કપાસ', 'कपास', 'kapas', 'kapaas', 'cotton'], en: 'Cotton (Kapas)' },
  { match: ['જીરું', 'જીરુ', 'જીરા', 'जीरा', 'jeera', 'jiru', 'cumin'], en: 'Cumin Seeds (Jeera)' },
  { match: ['કલોંજી', 'कलौंजी', 'kalonji', 'nigella'], en: 'Nigella Seeds (Kalonji)' },
  { match: ['કેરી', 'કેસર', 'आम', 'केसर आम', 'mango', 'keri', 'aam'], en: 'Mango (Kesar / Alphonso)' },
  { match: ['ટામેટા', 'ટમેટા', 'टमाटर', 'tomato', 'tameta', 'tamatar'], en: 'Tomato' },
  { match: ['બટાકા', 'બટેટા', 'आलू', 'potato', 'bataka', 'aloo'], en: 'Potato' },
  { match: ['ડુંગળી', 'કાંદા', 'प्याज', 'प्याज़', 'onion', 'dungli', 'kanda', 'pyaz'], en: 'Onion' },
  { match: ['લસણ', 'लहसुन', 'garlic', 'lasan', 'lahsun'], en: 'Garlic' },
  { match: ['ઘઉં', 'ઘઉ', 'गेहूं', 'गेहूँ', 'wheat', 'ghau', 'gehu'], en: 'Wheat' },
  { match: ['બાજરી', 'બાજરો', 'बाजरा', 'bajra', 'bajri'], en: 'Pearl Millet (Bajra)' },
  { match: ['જુવાર', 'ज्वार', 'jowar', 'juvar'], en: 'Sorghum (Jowar)' },
  { match: ['મગફળી', 'સીંગ', 'मूंगफली', 'groundnut', 'peanut', 'magfali'], en: 'Groundnut (Peanut)' },
  { match: ['તલ', 'तिल', 'sesame', 'tal', 'til'], en: 'White Sesame (Tal)' },
  { match: ['ચણા', 'चना', 'chana', 'gram', 'chickpea'], en: 'Chickpea (Desi Chana)' },
  { match: ['મગ', 'मूंग', 'moong', 'mag'], en: 'Green Gram (Moong)' },
  { match: ['તુવેર', 'तुवर', 'अरहर', 'tuvar', 'toor'], en: 'Pigeon Pea (Tuvar / Arhar)' },
  { match: ['એરંડા', 'अरंडी', 'castor', 'eranda'], en: 'Castor Seeds (Eranda)' },
  { match: ['મરચું', 'મરચા', 'મરચાં', 'मिर्च', 'chilli', 'chili', 'marcha', 'mirchi'], en: 'Green Chilli' },
  { match: ['કેળા', 'કેળાં', 'केला', 'केले', 'banana', 'kela'], en: 'Banana' },
  { match: ['જામફળ', 'अमरूद', 'guava', 'jamfal', 'amrood'], en: 'Guava (Jamfal)' },
  { match: ['દાડમ', 'अनार', 'pomegranate', 'dadam', 'anar'], en: 'Pomegranate (Dadam)' },
  { match: ['પપૈયું', 'પપૈયા', 'पपीता', 'papaya', 'papita'], en: 'Papaya' },
  { match: ['સીતાફળ', 'सीताफल', 'custard apple', 'sitafal'], en: 'Custard Apple (Sitafal)' },
  { match: ['લીંબુ', 'नींबू', 'lemon', 'lime', 'limbu', 'nimbu'], en: 'Lemon / Lime' },
  { match: ['દૂધ', 'दूध', 'milk', 'dudh', 'doodh'], en: 'Fresh Farm Milk' },
  { match: ['ઘી', 'घी', 'ghee'], en: 'Desi Gir Cow Ghee' },
  { match: ['ગોળ', 'गुड़', 'jaggery', 'gor', 'gud'], en: 'Desi Jaggery (Gor)' },
]

function normalizeDigits(text) {
  let out = String(text || '')
  for (let i = 0; i < 10; i += 1) {
    out = out
      .replaceAll(GUJARATI_DIGITS[i], String(i))
      .replaceAll(DEVANAGARI_DIGITS[i], String(i))
  }
  // Remove commas inside digits (e.g. 1,400 -> 1400) and attach currency symbol spacing
  out = out
    .replace(/(\d),(\d)/g, '$1$2')
    .replace(/₹/g, ' ₹ ')
    .replace(/[()[\],;:!?/\\|-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return out
}

// Converts token stream containing spoken number words into clean numeric tokens
function resolveSpokenNumbers(tokens) {
  const result = []
  let i = 0

  while (i < tokens.length) {
    const raw = tokens[i]
    const low = raw.toLowerCase()

    // Direct numeric token possibly followed by multiplier (e.g. "2 thousand", "5 સો")
    if (/^\d+(\.\d+)?$/.test(raw)) {
      let val = Number(raw)
      let j = i + 1
      while (j < tokens.length) {
        const nextLow = tokens[j].toLowerCase()
        if (MULTIPLIERS[nextLow]) {
          val *= MULTIPLIERS[nextLow]
          j += 1
          // Check trailing addition like "1 thousand 400" -> 1400
          if (j < tokens.length && /^\d+(\.\d+)?$/.test(tokens[j])) {
            const extra = Number(tokens[j])
            if (extra < MULTIPLIERS[nextLow]) {
              val += extra
              j += 1
            }
          }
        } else {
          break
        }
      }
      result.push(String(round2(val)))
      i = j
      continue
    }

    // Spoken word number sequence (e.g., "બે હજાર", "five hundred", "પંદર સો")
    if (WORD_NUMBERS[low] !== undefined || MULTIPLIERS[low] !== undefined) {
      let total = 0
      let current = 0
      let j = i
      let consumed = false

      while (j < tokens.length) {
        const w = tokens[j].toLowerCase()
        if (WORD_NUMBERS[w] !== undefined) {
          current += WORD_NUMBERS[w]
          consumed = true
          j += 1
        } else if (MULTIPLIERS[w] !== undefined) {
          const mult = MULTIPLIERS[w]
          if (current === 0) current = 1
          if (mult >= 1000) {
            total += current * mult
            current = 0
          } else {
            current *= mult
          }
          consumed = true
          j += 1
        } else if (/^\d+(\.\d+)?$/.test(tokens[j]) && total > 0 && current === 0) {
          const extra = Number(tokens[j])
          if (extra < 1000) {
            current += extra
            j += 1
          } else {
            break
          }
        } else {
          break
        }
      }

      if (consumed) {
        const finalVal = round2(total + current)
        if (finalVal > 0) {
          result.push(String(finalVal))
          i = j
          continue
        }
      }
    }

    result.push(raw)
    i += 1
  }

  return result
}

function detectUnitForToken(token) {
  const low = String(token || '').toLowerCase()
  for (const [unitId, words] of Object.entries(UNIT_KEYWORDS)) {
    if (words.includes(low)) return unitId
  }
  return null
}

function detectGlobalUnit(tokens) {
  for (const tok of tokens) {
    const u = detectUnitForToken(tok)
    if (u) return u
  }
  return null
}

function matchCatalogCrop(normalizedText, tokens) {
  const lowerText = normalizedText.toLowerCase()
  const lowerTokens = tokens.map((t) => t.toLowerCase())

  // 1. Check high-precision regional alias stems first
  for (const alias of EXTRA_CROP_ALIASES) {
    for (const stem of alias.match) {
      const s = stem.toLowerCase()
      if (
        lowerTokens.includes(s) ||
        lowerTokens.some((tok) => tok.length >= 3 && tok.startsWith(s)) ||
        (s.includes(' ') && lowerText.includes(s))
      ) {
        const found = CROP_CATALOG.find((c) => c.en === alias.en)
        if (found) return found
      }
    }
  }

  // 2. Score every item across the full 120+ CROP_CATALOG
  let bestItem = null
  let bestScore = 0

  for (const item of CROP_CATALOG) {
    const candidates = [
      item.en,
      item.gu,
      item.hi,
      ...(item.aliases ? item.aliases.split(' ') : []),
    ]
      .filter(Boolean)
      .flatMap((phrase) =>
        phrase
          .toLowerCase()
          .replace(/[()/]/g, ' ')
          .split(/\s+/)
          .filter((w) => w.length >= 2)
      )

    let score = 0
    if (lowerText.includes(item.en.toLowerCase())) score += 10
    if (item.gu && lowerText.includes(item.gu.toLowerCase())) score += 10
    if (item.hi && lowerText.includes(item.hi.toLowerCase())) score += 10

    for (const cand of new Set(candidates)) {
      if (lowerTokens.includes(cand)) {
        score += cand.length >= 4 ? 5 : 3
      } else if (
        cand.length >= 4 &&
        lowerTokens.some((tok) => tok.startsWith(cand) || cand.startsWith(tok))
      ) {
        score += 2
      }
    }

    if (score > bestScore) {
      bestScore = score
      bestItem = item
    }
  }

  return bestScore >= 3 ? bestItem : null
}

export function parseVoiceCropInput(rawTranscript = '') {
  const cleaned = normalizeDigits(rawTranscript)
  if (!cleaned) {
    return {
      raw: '',
      crop: null,
      unit: null,
      stock: null,
      price: null,
      needsVerify: false,
      detectedCount: 0,
    }
  }

  // Split attached number+unit tokens like "5kg", "20man", "1400rs"
  const preTokens = cleaned
    .replace(/(\d+(?:\.\d+)?)([^\d.\s]+)/g, '$1 $2')
    .replace(/([^\d.\s]+)(\d+(?:\.\d+)?)/g, '$1 $2')
    .split(/\s+/)
    .filter(Boolean)

  const tokens = resolveSpokenNumbers(preTokens)

  // Stage 1: Match crop & spoken unit
  const crop = matchCatalogCrop(cleaned, tokens)
  const spokenUnit = detectGlobalUnit(tokens)
  const unit = spokenUnit || crop?.defaultUnit || null

  // Stage 2: Extract numbers with left/right semantic context
  const numericEntries = []
  tokens.forEach((tok, idx) => {
    if (!/^\d+(\.\d+)?$/.test(tok)) return
    const value = round2(Number(tok))
    if (value <= 0) return

    const prev1 = (tokens[idx - 1] || '').toLowerCase()
    const prev2 = (tokens[idx - 2] || '').toLowerCase()
    const next1 = (tokens[idx + 1] || '').toLowerCase()
    const next2 = (tokens[idx + 2] || '').toLowerCase()

    const rightUnit = detectUnitForToken(next1)
    const hasPriceNear =
      PRICE_KEYWORDS.has(prev1) ||
      PRICE_KEYWORDS.has(prev2) ||
      PRICE_KEYWORDS.has(next1) ||
      PRICE_KEYWORDS.has(next2)
    const hasStockNear =
      STOCK_KEYWORDS.has(prev1) ||
      STOCK_KEYWORDS.has(prev2) ||
      STOCK_KEYWORDS.has(next1) ||
      STOCK_KEYWORDS.has(next2)

    let role = 'unknown'
    if (hasPriceNear && !rightUnit) {
      role = 'price'
    } else if (hasPriceNear && rightUnit) {
      // Example: "50 rupees kilo" -> price per unit!
      role = 'price'
    } else if (rightUnit || hasStockNear) {
      role = 'stock'
    }

    numericEntries.push({ value, role, rightUnit, idx })
  })

  // Stage 3: Disambiguate Stock vs Price safely
  let stock = null
  let price = null
  let needsVerify = false

  const explicitStock = numericEntries.find((n) => n.role === 'stock')
  const explicitPrice = numericEntries.find((n) => n.role === 'price')

  if (explicitStock) stock = explicitStock.value
  if (explicitPrice) price = explicitPrice.value

  const remaining = numericEntries.filter(
    (n) => n !== explicitStock && n !== explicitPrice
  )

  if (stock != null && price == null && remaining.length > 0) {
    price = remaining[0].value
  } else if (price != null && stock == null && remaining.length > 0) {
    stock = remaining[0].value
  } else if (stock == null && price == null && remaining.length >= 2) {
    // Two bare numbers (e.g. "kapas 5 1400"): smaller -> stock, larger -> price, flag verify!
    const sorted = [...remaining.slice(0, 2)].sort((a, b) => a.value - b.value)
    stock = sorted[0].value
    price = sorted[1].value
    needsVerify = true
  } else if (stock == null && price == null && remaining.length === 1) {
    // Single bare number: guess price if high for man/quintal, else stock — always flag verify
    const single = remaining[0].value
    if ((unit === 'man' || unit === 'quintal') && single >= 100) {
      price = single
    } else {
      stock = single
    }
    needsVerify = true
  }

  const resolvedUnit = explicitStock?.rightUnit || unit

  const detectedCount = [crop, resolvedUnit, stock, price].filter(
    (v) => v != null
  ).length

  return {
    raw: rawTranscript.trim(),
    crop,
    unit: resolvedUnit,
    stock,
    price,
    needsVerify,
    detectedCount,
  }
}