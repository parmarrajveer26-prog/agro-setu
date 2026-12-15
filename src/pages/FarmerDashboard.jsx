import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { useApp } from '../context/AppContext'
import { getLocalizedCropName } from '../translations'
import { detectGpsLocation, cleanPhone, isValidPhone } from '../utils/geo'
import {
  LISTABLE_CATEGORIES,
  CATEGORY_STYLE,
  searchCropCatalog,
  getCatalogDisplayName,
} from '../utils/cropCatalog'
import { getDropProgress } from '../utils/freshness'
import {
  UNIT_LIST,
  toKg,
  fromKg,
  priceToPerKg,
  priceFromPerKg,
  formatNum,
  getPriceTiers,
  getWholesalePricePerKg,
  round2,
} from '../utils/units'
import {
  Camera,
  Navigation,
  Plus,
  Trash2,
  Lock,
  MessageCircle,
  Loader2,
  CheckCircle,
  Package,
  Truck,
  Building2,
  Check,
  X,
  MessageSquare,
  BadgeCheck,
  Copy,
  Edit3,
  ExternalLink,
  MapPin,
  Sprout,
  ChevronDown,
  ChevronUp,
  Scale,
  Save,
  Search,
  Sparkles,
  AlertTriangle,
  SlidersHorizontal,
  QrCode,
  Flame,
  Clock,
} from 'lucide-react'

const ORDER_STEPS = [
  'Order Placed',
  'Packed at Farm',
  'Out for Delivery',
  'Delivered',
]

const OFFER_BADGE = {
  Pending: 'bg-amber-100 text-amber-900',
  Accepted: 'bg-emerald-100 text-emerald-900',
  Countered: 'bg-blue-100 text-[#1E3A5F]',
  Declined: 'bg-rose-100 text-rose-800',
  Ordered: 'bg-[#EFECE6] text-[#163020]',
  Cancelled: 'bg-slate-200 text-slate-700',
}

function getDefaultCutoffInput() {
  const dt = new Date(Date.now() + 36 * 60 * 60 * 1000)
  dt.setHours(18, 0, 0, 0)
  const pad = (n) => String(n).padStart(2, '0')
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`
}

function getFutureDateStr(daysAhead = 2) {
  const dt = new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000)
  return dt.toISOString().split('T')[0]
}

// Self-contained localized labels so Farmer Studio translates cleanly in EN / GU / HI
const UI = {
  en: {
    studioTag: 'Farmer Studio',
    tabSell: 'Sell Crop',
    tabCrops: 'My Crops',
    tabOrders: 'Orders',
    tabBids: 'Bulk Bids',
    profileSetupTitle: 'Step 1: Save Your Farm Details Once',
    profileSetupSub:
      'Fill this one time. Your Farm ID, phone, and GPS attach automatically to every crop.',
    detectGps: 'Auto-Fill Location via GPS',
    detecting: 'Detecting GPS...',
    farmName: 'Farm / Farmer Name',
    phone: '10-Digit Mobile / WhatsApp',
    village: 'Village / Town',
    taluka: 'Taluka / Sub-District',
    district: 'District / City',
    state: 'State / Province',
    aboutFarm: 'About Your Farm (Optional)',
    saveProfile: 'Save Farm Profile',
    editProfile: 'Edit Profile',
    publicPage: 'Farm Page',
    copyLink: 'Copy Link',
    step1Title: '1. Which crop are you selling?',
    searchCrop: 'Search or Select Crop',
    searchPlaceholder: 'Type Cotton, કપાસ, Mango, Jeera...',
    autoFilled: 'Auto-filled',
    tapHint: 'Tap to auto-fill English, ગુજરાતી, हिन्दी & Category',
    customCrop: 'Use custom crop',
    category: 'Category',
    photoLabel: 'Crop Photo (Optional — gets 3x more orders)',
    takePhoto: 'Take / Choose Photo',
    photoReady: 'Photo Ready',
    step2Title: '2. Choose Unit, Your Rate & Total Stock',
    unitHint: 'Pick the weight unit you normally use to quote rates:',
    saleModeTitle: 'How do you want to sell this harvest?',
    instantTitle: 'Ready Now (Instant Sale)',
    instantSub: 'Already harvested — buyers order immediately.',
    dropTitle: 'Harvest Drop (Pre-Book)',
    dropSub: 'Buyers pre-book before you pick — zero waste.',
    dropCutoffLabel: 'Pre-Booking Closes At',
    dropHarvestDateLabel: 'Scheduled Harvest Date',
    dropFreeGoalLabel: 'Community Goal for Free Delivery (kg)',
    dropFreeGoalHint:
      'Once total bookings hit this weight, delivery becomes FREE for everyone.',
    dropSummaryTag: 'Harvest Drop Active',
    unitCards: {
      kg: { short: 'kg', title: '1 kg', sub: 'Daily vegetables & fruits' },
      man: {
        short: 'Man',
        title: '1 Man (20 kg)',
        sub: 'Cotton, spices & grains',
      },
      quintal: {
        short: 'Quintal',
        title: '1 Quintal (100 kg)',
        sub: 'Large wholesale stock',
      },
    },
    yourPrice: 'Your Farm Price',
    totalStock: 'Total Stock Available',
    marketPrice: 'Market / Shop Price (Optional)',
    marketHint: 'Leave blank or tap +15% / +25% to show buyers their savings.',
    marketWarn: 'Market price is lower than your farm price. Enter price per',
    summaryTitle: 'Check Before Publishing',
    summaryListing: 'You are listing',
    summaryAt: 'at',
    summaryTotalVal: 'Total harvest value',
    summaryBulkOn: 'Bulk Trade Eligible (20+ kg) — Auto wholesale rate:',
    moreOptions: 'More Options: Min Order, Grade, Method, Date & Note (Optional)',
    minOrder: 'Smallest Order Allowed (Min Order)',
    farmingMethod: 'Farming Method',
    methods: {
      'Natural / Zero-Chemical': 'Natural / Zero-Chemical',
      'Certified Organic': 'Certified Organic',
      'Desi / Traditional': 'Desi / Traditional',
      'Conventional Farm Fresh': 'Conventional Farm Fresh',
    },
    qualityGrade: 'Quality Grade',
    harvestDate: 'Next Harvest Date',
    guName: 'Gujarati Name (ગુજરાતી)',
    hiName: 'Hindi Name (हिन्दी)',
    notePlaceholder: 'Short note about taste, freshness, or variety...',
    allowPickup: 'Allow Free Farm Pickup (₹0)',
    allowDelivery: 'Allow Scheduled Delivery',
    publishBtn: 'Publish Harvest',
    publishDropBtn: 'Launch Harvest Drop',
    publishing: 'Publishing...',
    noCrops: 'No crops listed yet. Tap "Sell Crop" to add your first harvest.',
    crateQr: 'Crate QR',
    editStockPrice: 'Edit Price / Stock',
    saveChanges: 'Save Changes',
    cancel: 'Cancel',
    noOrders: 'No customer orders yet. Incoming orders will appear here.',
    noBids:
      'No bulk bids yet. Any crop with 20+ kg (1+ Man) stock appears on Bulk Trade automatically.',
    accept: 'Accept',
    counter: 'Counter',
    decline: 'Decline',
    sendCounter: 'Send Counter',
    whatsapp: 'WhatsApp',
    activateTitle: 'Start Selling Directly From Your Farm',
    activateSub:
      'Activate your Farmer Studio to get a permanent Farm ID, list harvests in kg / Man / Quintal, and receive direct orders.',
    activateBtn: 'Activate Farmer Studio',
    signInBtn: 'Sign In with Google',
  },
  gu: {
    studioTag: 'ખેડૂત સ્ટુડિયો',
    tabSell: 'પાક વેચો',
    tabCrops: 'મારા પાક',
    tabOrders: 'ઓર્ડર',
    tabBids: 'જથ્થાબંધ બોલી',
    profileSetupTitle: 'પગલું ૧: તમારા ખેતરની વિગત એકવાર સેવ કરો',
    profileSetupSub:
      'આ ફક્ત એક જ વાર ભરવાનું છે. તમારું ફાર્મ ID, મોબાઈલ અને GPS દરેક પાકમાં ઓટોમેટિક આવી જશે.',
    detectGps: 'GPS થી લોકેશન ઓટો-ભરો',
    detecting: 'GPS શોધી રહ્યા છીએ...',
    farmName: 'ખેતર / ખેડૂતનું નામ',
    phone: '૧૦ અંકનો મોબાઈલ / WhatsApp',
    village: 'ગામ / શહેર',
    taluka: 'તાલુકો / વિસ્તાર',
    district: 'જિલ્લો',
    state: 'રાજ્ય',
    aboutFarm: 'તમારા ખેતર વિશે (વૈકલ્પિક)',
    saveProfile: 'ફાર્મ પ્રોફાઇલ સેવ કરો',
    editProfile: 'વિગત સુધારો',
    publicPage: 'ફાર્મ પેજ',
    copyLink: 'લિંક કોપી',
    step1Title: '૧. તમે કયો પાક વેચી રહ્યા છો?',
    searchCrop: 'પાક શોધો અથવા પસંદ કરો',
    searchPlaceholder: 'કપાસ, કેરી, જીરું, Cotton લખો...',
    autoFilled: 'ઓટો-ભરાયેલ',
    tapHint: 'ગુજરાતી, हिन्दी અને કેટેગરી ઓટો ભરવા પાક પર ક્લિક કરો',
    customCrop: 'આ નવું નામ વાપરો',
    category: 'કેટેગરી',
    photoLabel: 'પાકનો અસલી ફોટો (વૈકલ્પિક — ૩ ગણા વધુ ઓર્ડર મળે છે)',
    takePhoto: 'ફોટો પાડો / પસંદ કરો',
    photoReady: 'ફોટો તૈયાર છે',
    step2Title: '૨. માપ, તમારો ભાવ અને કુલ જથ્થો',
    unitHint: 'તમે જે માપમાં ભાવ બોલો છો તે પસંદ કરો:',
    saleModeTitle: 'આ પાક તમે કેવી રીતે વેચવા માંગો છો?',
    instantTitle: 'તૈયાર સ્ટોક (તરત વેચાણ)',
    instantSub: 'પાક તૈયાર છે — ગ્રાહકો તરત ઓર્ડર કરી શકે.',
    dropTitle: 'હાર્વેસ્ટ ડ્રોપ (પ્રી-બુકિંગ)',
    dropSub: 'ઉતારતા પહેલા ઓર્ડર લો — બિલકુલ બગાડ નહીં.',
    dropCutoffLabel: 'બુકિંગ બંધ થવાનો સમય',
    dropHarvestDateLabel: 'લણણીની તારીખ',
    dropFreeGoalLabel: 'ફ્રી ડિલિવરી માટે કુલ લક્ષ્ય (કિલો)',
    dropFreeGoalHint:
      'કુલ બુકિંગ આટલા કિલો થતાં જ બધા ગ્રાહકો માટે ડિલિવરી ફ્રી થઈ જશે.',
    dropSummaryTag: 'હાર્વેસ્ટ ડ્રોપ ચાલુ',
    unitCards: {
      kg: { short: 'કિલો', title: '૧ કિલો', sub: 'શાકભાજી અને ફળો માટે' },
      man: {
        short: 'મણ',
        title: '૧ મણ (૨૦ કિલો)',
        sub: 'કપાસ, જીરું અને અનાજ માટે',
      },
      quintal: {
        short: 'ક્વિન્ટલ',
        title: '૧ ક્વિન્ટલ (૧૦૦ કિલો)',
        sub: 'મોટા જથ્થાબંધ સ્ટોક માટે',
      },
    },
    yourPrice: 'તમારો ખેતર ભાવ',
    totalStock: 'તમારી પાસે કુલ સ્ટોક',
    marketPrice: 'બજાર / દુકાન ભાવ (વૈકલ્પિક)',
    marketHint: 'ખાલી રાખો અથવા +15% / +25% પર ક્લિક કરો.',
    marketWarn: 'બજાર ભાવ તમારા ભાવ કરતા ઓછો છે. ભાવ લખો પ્રતિ',
    summaryTitle: 'સબમિટ કરતા પહેલા તપાસો',
    summaryListing: 'તમે વેચવા મૂકી રહ્યા છો:',
    summaryAt: 'ભાવે:',
    summaryTotalVal: 'કુલ પાકની કિંમત',
    summaryBulkOn: 'જથ્થાબંધ વેપાર (૨૦+ કિલો) ચાલુ — ઓટો જથ્થાબંધ ભાવ:',
    moreOptions:
      'વધારાના વિકલ્પો: ઓછામાં ઓછો ઓર્ડર, ગ્રેડ, તારીખ અને નોંધ (વૈકલ્પિક)',
    minOrder: 'ઓછામાં ઓછો ઓર્ડર (Min Order)',
    farmingMethod: 'ખેતીની પદ્ધતિ',
    methods: {
      'Natural / Zero-Chemical': 'પ્રાકૃતિક / ઝીરો-કેમિકલ',
      'Certified Organic': 'સર્ટિફાઇડ ઓર્ગેનિક (સજીવ)',
      'Desi / Traditional': 'દેશી / પરંપરાગત',
      'Conventional Farm Fresh': 'સામાન્ય તાજો પાક',
    },
    qualityGrade: 'ગુણવત્તા ગ્રેડ',
    harvestDate: 'લણણી તારીખ',
    guName: 'ગુજરાતી નામ',
    hiName: 'हिन्दी નામ',
    notePlaceholder: 'પાકની જાત, સ્વાદ અથવા તાજગી વિશે ટૂંકી નોંધ...',
    allowPickup: 'ખેતર પરથી ફ્રી પિકઅપ (₹0)',
    allowDelivery: 'ઘરે ડિલિવરી ઉપલબ્ધ',
    publishBtn: 'પાક વેચવા મૂકો',
    publishDropBtn: 'હાર્વેસ્ટ ડ્રોપ શરૂ કરો',
    publishing: 'સબમિટ થઈ રહ્યું છે...',
    noCrops:
      'હજુ કોઈ પાક ઉમેર્યો નથી. પહેલો પાક મૂકવા "પાક વેચો" પર ક્લિક કરો.',
    crateQr: 'ક્રેટ QR',
    editStockPrice: 'ભાવ / સ્ટોક બદલો',
    saveChanges: 'સેવ કરો',
    cancel: 'રદ કરો',
    noOrders: 'હજુ કોઈ ગ્રાહકનો ઓર્ડર આવ્યો નથી.',
    noBids:
      'હજુ કોઈ જથ્થાબંધ બોલી નથી. ૨૦+ કિલો (૧+ મણ) સ્ટોક મૂકવાથી પાક જથ્થાબંધ બજારમાં દેખાશે.',
    accept: 'મંજૂર',
    counter: 'સામો ભાવ',
    decline: 'નામંજૂર',
    sendCounter: 'સામો ભાવ મોકલો',
    whatsapp: 'WhatsApp',
    activateTitle: 'તમારા ખેતરનો પાક સીધો વેચવાનું શરૂ કરો',
    activateSub:
      'ખેડૂત સ્ટુડિયો ચાલુ કરો, કાયમી ફાર્મ ID મેળવો અને કિલો / મણ / ક્વિન્ટલમાં સીધો પાક વેચો.',
    activateBtn: 'ખેડૂત સ્ટુડિયો ચાલુ કરો',
    signInBtn: 'Google થી સાઇન ઇન કરો',
  },
  hi: {
    studioTag: 'किसान स्टूडियो',
    tabSell: 'फसल बेचें',
    tabCrops: 'मेरी फसलें',
    tabOrders: 'ऑर्डर',
    tabBids: 'थोक बोली',
    profileSetupTitle: 'चरण 1: अपने फार्म की जानकारी एक बार सेव करें',
    profileSetupSub:
      'इसे सिर्फ़ एक बार भरना है। आपकी फार्म ID, मोबाइल और GPS हर फसल में अपने-आप जुड़ जाएंगे।',
    detectGps: 'GPS से लोकेशन ऑटो-भरें',
    detecting: 'GPS खोज रहे हैं...',
    farmName: 'फार्म / किसान का नाम',
    phone: '10 अंकों का मोबाइल / WhatsApp',
    village: 'गाँव / कस्बा',
    taluka: 'तालुका / क्षेत्र',
    district: 'ज़िला / शहर',
    state: 'राज्य',
    aboutFarm: 'अपने फार्म के बारे में (वैकल्पिक)',
    saveProfile: 'फार्म प्रोफ़ाइल सेव करें',
    editProfile: 'प्रोफ़ाइल बदलें',
    publicPage: 'फार्म पेज',
    copyLink: 'लिंक कॉपी',
    step1Title: '1. आप कौन-सी फसल बेच रहे हैं?',
    searchCrop: 'फसल खोजें या चुनें',
    searchPlaceholder: 'कपास, आम, जीरा, Cotton लिखें...',
    autoFilled: 'ऑटो-भरा गया',
    tapHint: 'हिन्दी, ગુજરાતી और श्रेणी ऑटो भरने के लिए फसल पर क्लिक करें',
    customCrop: 'यह नया नाम इस्तेमाल करें',
    category: 'श्रेणी',
    photoLabel: 'फसल की असली फोटो (वैकल्पिक — 3 गुना अधिक ऑर्डर मिलते हैं)',
    takePhoto: 'फोटो लें / चुनें',
    photoReady: 'फोटो तैयार है',
    step2Title: '2. इकाई, आपका भाव और कुल स्टॉक',
    unitHint: 'वह वजन इकाई चुनें जिसमें आप भाव तय करते हैं:',
    saleModeTitle: 'आप यह फसल कैसे बेचना चाहते हैं?',
    instantTitle: 'तैयार स्टॉक (तुरंत बिक्री)',
    instantSub: 'फसल तैयार है — खरीदार अभी ऑर्डर कर सकते हैं।',
    dropTitle: 'हार्वेस्ट ड्रॉप (प्री-बुकिंग)',
    dropSub: 'तोड़ने से पहले ऑर्डर लें — कोई बर्बादी नहीं।',
    dropCutoffLabel: 'बुकिंग बंद होने का समय',
    dropHarvestDateLabel: 'कटाई की तारीख',
    dropFreeGoalLabel: 'मुफ़्त डिलीवरी के लिए कुल लक्ष्य (किग्रा)',
    dropFreeGoalHint:
      'कुल बुकिंग इस वजन तक पहुंचते ही सभी खरीदारों के लिए डिलीवरी मुफ़्त हो जाएगी।',
    dropSummaryTag: 'हार्वेस्ट ड्रॉप चालू',
    unitCards: {
      kg: { short: 'किग्रा', title: '1 किग्रा', sub: 'रोज़ाना सब्ज़ी व फल' },
      man: {
        short: 'मन',
        title: '1 मन (20 किग्रा)',
        sub: 'कपास, मसाले व अनाज',
      },
      quintal: {
        short: 'क्विंटल',
        title: '1 क्विंटल (100 किग्रा)',
        sub: 'बड़े थोक स्टॉक के लिए',
      },
    },
    yourPrice: 'आपका खेत भाव',
    totalStock: 'कुल उपलब्ध स्टॉक',
    marketPrice: 'बाज़ार / दुकान भाव (वैकल्पिक)',
    marketHint: 'खाली छोड़ें या +15% / +25% दबाएं।',
    marketWarn: 'बाज़ार भाव आपके खेत भाव से कम है। भाव लिखें प्रति',
    summaryTitle: 'डालने से पहले जांचें',
    summaryListing: 'आप बेचने के लिए डाल रहे हैं:',
    summaryAt: 'भाव:',
    summaryTotalVal: 'कुल फसल मूल्य',
    summaryBulkOn: 'थोक व्यापार (20+ किग्रा) चालू — ऑटो थोक भाव:',
    moreOptions:
      'अतिरिक्त विकल्प: न्यूनतम ऑर्डर, ग्रेड, तारीख व नोट (वैकल्पिक)',
    minOrder: 'न्यूनतम ऑर्डर मात्रा (Min Order)',
    farmingMethod: 'खेती का तरीका',
    methods: {
      'Natural / Zero-Chemical': 'प्राकृतिक / ज़ीरो-केमिकल',
      'Certified Organic': 'प्रमाणित जैविक (ऑर्गेनिक)',
      'Desi / Traditional': 'देसी / पारंपरिक',
      'Conventional Farm Fresh': 'सामान्य ताज़ी फसल',
    },
    qualityGrade: 'गुणवत्ता ग्रेड',
    harvestDate: 'कटाई की तारीख',
    guName: 'गुजराती नाम (ગુજરાતી)',
    hiName: 'हिन्दी नाम',
    notePlaceholder: 'स्वाद, किस्म या ताज़गी के बारे में संक्षिप्त नोट...',
    allowPickup: 'खेत से मुफ़्त पिकअप (₹0)',
    allowDelivery: 'होम डिलीवरी उपलब्ध',
    publishBtn: 'फसल बेचने के लिए डालें',
    publishDropBtn: 'हार्वेस्ट ड्रॉप शुरू करें',
    publishing: 'सबमिट हो रहा है...',
    noCrops:
      'अभी कोई फसल नहीं डाली गई। पहली फसल जोड़ने के लिए "फसल बेचें" पर क्लिक करें।',
    crateQr: 'क्रेट QR',
    editStockPrice: 'भाव / स्टॉक बदलें',
    saveChanges: 'सेव करें',
    cancel: 'रद्द करें',
    noOrders: 'अभी तक कोई ग्राहक ऑर्डर नहीं आया है।',
    noBids:
      'अभी कोई थोक बोली नहीं है। 20+ किग्रा (1+ मन) स्टॉक वाली फसल अपने-आप थोक बाज़ार में दिखती है।',
    accept: 'स्वीकार',
    counter: 'जवाबी भाव',
    decline: 'अस्वीकार',
    sendCounter: 'जवाबी भाव भेजें',
    whatsapp: 'WhatsApp',
    activateTitle: 'अपने खेत की फसल सीधे बेचना शुरू करें',
    activateSub:
      'किसान स्टूडियो चालू करें, स्थायी फार्म ID पाएं और किग्रा / मन / क्विंटल में सीधे फसल बेचें।',
    activateBtn: 'किसान स्टूडियो चालू करें',
    signInBtn: 'Google से साइन इन करें',
  },
}

function formatWeightLocal(kg, uMap) {
  const k = round2(kg)
  if (k >= 100) {
    return `${formatNum(k)} ${uMap.kg.short} (${formatNum(k / 20)} ${uMap.man.short} • ${formatNum(k / 100)} ${uMap.quintal.short})`
  }
  if (k >= 20) {
    return `${formatNum(k)} ${uMap.kg.short} (${formatNum(k / 20)} ${uMap.man.short})`
  }
  return `${formatNum(k)} ${uMap.kg.short}`
}

function compressImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (event) => {
      const img = new Image()
      img.onload = () => {
        const maxWidth = 1000
        const scale = Math.min(1, maxWidth / img.width)
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(img.width * scale)
        canvas.height = Math.round(img.height * scale)
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        canvas.toBlob(
          (blob) => {
            if (blob) resolve(blob)
            else reject(new Error('Image compression failed'))
          },
          'image/jpeg',
          0.78
        )
      }
      img.onerror = () => reject(new Error('Invalid image file'))
      img.src = event.target.result
    }
    reader.onerror = () => reject(new Error('Could not read file'))
    reader.readAsDataURL(file)
  })
}

export default function FarmerDashboard() {
  const {
    isFarmer,
    isAdmin,
    sessionUser,
    profile,
    refreshProfile,
    setShowAuthModal,
    crops,
    orders,
    lang,
    t,
    fetchAllData,
    notify,
  } = useApp()

  const L = UI[lang] || UI.en
  const uMap = L.unitCards

  const [activeTab, setActiveTab] = useState('sell') // 'sell' | 'crops' | 'orders' | 'bids'
  const [upgradingRole, setUpgradingRole] = useState(false)

  // Permanent Farm Profile State
  const [editingProfile, setEditingProfile] = useState(false)
  const [savingProfile, setSavingProfile] = useState(false)
  const [detectingGps, setDetectingGps] = useState(false)
  const [profileError, setProfileError] = useState('')
  const [farmForm, setFarmForm] = useState({
    farm_name: '',
    phone: '',
    farm_bio: '',
    farm_village: '',
    farm_taluka: '',
    farm_district: '',
    farm_state: '',
    farm_lat: '',
    farm_lon: '',
  })

  // Clean Guided Harvest Form State (Instant or Harvest Drop)
  const [uploadingPhoto, setUploadingPhoto] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [cropError, setCropError] = useState('')
  const [catalogOpen, setCatalogOpen] = useState(false)
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [deletingCropId, setDeletingCropId] = useState(null)
  const [updatingOrderId, setUpdatingOrderId] = useState(null)

  // Inline Stock & Price Editor State
  const [editingCropId, setEditingCropId] = useState(null)
  const [savingEdit, setSavingEdit] = useState(false)
  const [editError, setEditError] = useState('')
  const [editForm, setEditForm] = useState({
    unit: 'kg',
    price: '',
    retailPrice: '',
    stock: '',
    minOrder: '1',
    minOrderUnit: 'kg',
  })

  // Live Bulk Offers State
  const [bulkOffers, setBulkOffers] = useState([])
  const [loadingOffers, setLoadingOffers] = useState(false)
  const [counteringId, setCounteringId] = useState(null)
  const [counterUnit, setCounterUnit] = useState('man')
  const [counterPrice, setCounterPrice] = useState('')
  const [counterNote, setCounterNote] = useState('')
  const [updatingOfferId, setUpdatingOfferId] = useState(null)

  const todayStr = new Date().toISOString().split('T')[0]

  const [form, setForm] = useState({
    listing_type: 'instant',
    drop_cutoff_local: getDefaultCutoffInput(),
    batch_free_delivery_kg: '50',
    crop_name: '',
    crop_name_gu: '',
    crop_name_hi: '',
    category: 'Vegetables',
    unit: 'kg',
    price_in_unit: '',
    retail_price_in_unit: '',
    stock_in_unit: '',
    min_order_in_unit: '1',
    min_order_unit: 'kg',
    quality_grade: 'Grade A - Farm Fresh',
    farming_method: 'Natural / Zero-Chemical',
    next_harvest_date: todayStr,
    image_url: '',
    description: '',
    pickup_available: true,
    delivery_available: true,
  })

  const catalogMatches = useMemo(
    () => searchCropCatalog(form.crop_name, 14),
    [form.crop_name]
  )

  const isFarmProfileReady = Boolean(
    profile?.farm_profile_completed &&
      profile?.farm_name?.trim() &&
      profile?.farm_village?.trim() &&
      profile?.farm_taluka?.trim() &&
      profile?.farm_district?.trim() &&
      isValidPhone(profile?.phone || '')
  )

  useEffect(() => {
    if (!profile) return
    setFarmForm({
      farm_name:
        profile.farm_name || profile.business_name || profile.full_name || '',
      phone: cleanPhone(profile.phone || ''),
      farm_bio: profile.farm_bio || '',
      farm_village: profile.farm_village || '',
      farm_taluka: profile.farm_taluka || '',
      farm_district: profile.farm_district || '',
      farm_state: profile.farm_state || '',
      farm_lat: profile.farm_lat ?? '',
      farm_lon: profile.farm_lon ?? '',
    })
  }, [profile])

  const fetchBulkOffers = useCallback(async () => {
    if (!sessionUser || !isFarmer) return
    setLoadingOffers(true)
    let query = supabase
      .from('bulk_offers')
      .select('*')
      .order('created_at', { ascending: false })

    if (!isAdmin) {
      query = query.eq('farmer_id', sessionUser.id)
    }

    const { data, error } = await query
    if (!error) setBulkOffers(data || [])
    setLoadingOffers(false)
  }, [sessionUser, isFarmer, isAdmin])

  useEffect(() => {
    fetchBulkOffers()
  }, [fetchBulkOffers])

  const handleUpgradeToFarmer = async () => {
    if (!sessionUser) return
    setUpgradingRole(true)
    const { error } = await supabase
      .from('profiles')
      .update({ role: 'farmer' })
      .eq('id', sessionUser.id)

    setUpgradingRole(false)
    if (error) {
      notify('Could not switch account role: ' + error.message, 'error')
      return
    }
    await refreshProfile()
    await fetchAllData()
    notify('Farmer Studio unlocked!')
  }

  if (!isFarmer) {
    return (
      <div className="bg-white rounded-3xl border border-[#E8E3DA] p-8 sm:p-10 max-w-lg mx-auto text-center space-y-4 shadow-xs">
        <div className="w-12 h-12 rounded-2xl bg-[#EFECE6] text-[#163020] flex items-center justify-center mx-auto">
          {sessionUser ? (
            <Sprout className="w-6 h-6 text-[#D96B27]" />
          ) : (
            <Lock className="w-6 h-6" />
          )}
        </div>
        <h2 className="font-editorial text-2xl font-extrabold text-[#163020]">
          {L.activateTitle}
        </h2>
        <p className="text-sm text-[#526056]">{L.activateSub}</p>
        {sessionUser ? (
          <button
            type="button"
            disabled={upgradingRole}
            onClick={handleUpgradeToFarmer}
            className="min-h-11 px-6 rounded-xl bg-[#D96B27] hover:bg-[#c25d1f] text-white font-bold text-sm inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {upgradingRole && <Loader2 className="w-4 h-4 animate-spin" />}
            {L.activateBtn}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setShowAuthModal(true)}
            className="min-h-11 px-6 rounded-xl bg-[#163020] hover:bg-emerald-950 text-white font-bold text-sm cursor-pointer"
          >
            {L.signInBtn}
          </button>
        )}
      </div>
    )
  }

  // Toggle between Ready Now and Harvest Drop cleanly
  const handleSaleModeChange = (mode) => {
    setForm((prev) => ({
      ...prev,
      listing_type: mode,
      drop_cutoff_local:
        mode === 'harvest_drop'
          ? prev.drop_cutoff_local || getDefaultCutoffInput()
          : prev.drop_cutoff_local,
      next_harvest_date:
        mode === 'harvest_drop' && prev.next_harvest_date === todayStr
          ? getFutureDateStr(2)
          : prev.next_harvest_date,
    }))
    setCropError('')
  }

  // Pick a crop from 120+ Catalog -> auto-fills EN, GU, HI, Category & best unit
  const handleSelectCatalogCrop = (item) => {
    const nextUnit = item.defaultUnit || 'kg'
    setForm((prev) => {
      const oldUnit = prev.unit
      const convertPrice = (val) =>
        val === '' || Number(val) <= 0
          ? val
          : formatNum(priceFromPerKg(priceToPerKg(val, oldUnit), nextUnit))
      const convertQty = (val) =>
        val === '' || Number(val) <= 0
          ? val
          : formatNum(fromKg(toKg(val, oldUnit), nextUnit))

      return {
        ...prev,
        crop_name: item.en,
        crop_name_gu: item.gu,
        crop_name_hi: item.hi,
        category: item.category,
        unit: nextUnit,
        price_in_unit: convertPrice(prev.price_in_unit),
        retail_price_in_unit: convertPrice(prev.retail_price_in_unit),
        stock_in_unit: convertQty(prev.stock_in_unit),
      }
    })
    setCatalogOpen(false)
    setCropError('')
  }

  // Convert Price & Stock smoothly when switching unit (Min Order stays independent!)
  const handleFormUnitChange = (nextUnit) => {
    const oldUnit = form.unit
    if (oldUnit === nextUnit) return
    const convertPrice = (val) =>
      val === '' || Number(val) <= 0
        ? val
        : formatNum(priceFromPerKg(priceToPerKg(val, oldUnit), nextUnit))
    const convertQty = (val) =>
      val === '' || Number(val) <= 0
        ? val
        : formatNum(fromKg(toKg(val, oldUnit), nextUnit))

    setForm((prev) => ({
      ...prev,
      unit: nextUnit,
      price_in_unit: convertPrice(prev.price_in_unit),
      retail_price_in_unit: convertPrice(prev.retail_price_in_unit),
      stock_in_unit: convertQty(prev.stock_in_unit),
    }))
  }

  const handleMinOrderUnitChange = (nextMinUnit) => {
    const oldUnit = form.min_order_unit
    if (oldUnit === nextMinUnit) return
    const currentKg = toKg(form.min_order_in_unit, oldUnit)
    setForm((prev) => ({
      ...prev,
      min_order_unit: nextMinUnit,
      min_order_in_unit:
        currentKg > 0 ? formatNum(fromKg(currentKg, nextMinUnit)) : '1',
    }))
  }

  const applyMarketMarkup = (pct) => {
    const base = Number(form.price_in_unit)
    if (!Number.isFinite(base) || base <= 0) return
    setForm((prev) => ({
      ...prev,
      retail_price_in_unit: String(Math.round(base * (1 + pct / 100))),
    }))
  }

  // Live conversion numbers
  const isDropMode = form.listing_type === 'harvest_drop'
  const unitShort = uMap[form.unit]?.short || 'kg'
  const previewPriceKg =
    Number(form.price_in_unit) > 0
      ? priceToPerKg(form.price_in_unit, form.unit)
      : 0
  const hasMarketInput =
    form.retail_price_in_unit !== '' && Number(form.retail_price_in_unit) > 0
  const previewRetailKg = hasMarketInput
    ? priceToPerKg(form.retail_price_in_unit, form.unit)
    : previewPriceKg
  const previewStockKg =
    Number(form.stock_in_unit) > 0 ? toKg(form.stock_in_unit, form.unit) : 0
  const previewTiers = getPriceTiers(previewPriceKg)
  const previewRetailTiers = getPriceTiers(previewRetailKg)
  const previewWholesaleTiers = getPriceTiers(
    getWholesalePricePerKg(previewPriceKg)
  )
  const previewSavingsPct =
    hasMarketInput && previewRetailKg > previewPriceKg && previewPriceKg > 0
      ? Math.round(((previewRetailKg - previewPriceKg) / previewRetailKg) * 100)
      : 0
  const retailLowerWarning =
    hasMarketInput && previewPriceKg > 0 && previewRetailKg < previewPriceKg
  const totalHarvestValue = Math.round(previewStockKg * previewPriceKg)
  const effectiveDropGoalKg =
    previewStockKg > 0
      ? Math.min(
          previewStockKg,
          Math.max(1, round2(form.batch_free_delivery_kg || 50))
        )
      : Math.max(1, round2(form.batch_free_delivery_kg || 50))

  // GPS + Profile Save
  const handleAutoDetectFarmGps = async () => {
    setProfileError('')
    setDetectingGps(true)
    try {
      const loc = await detectGpsLocation()
      setFarmForm((prev) => ({
        ...prev,
        farm_village: loc.village || prev.farm_village,
        farm_taluka: loc.taluka || prev.farm_taluka,
        farm_district: loc.district || prev.farm_district,
        farm_state: loc.state || prev.farm_state,
        farm_lat: loc.lat,
        farm_lon: loc.lon,
      }))
      notify(`GPS: ${loc.village || loc.taluka}, ${loc.district}`)
    } catch (err) {
      setProfileError(err.message)
      notify(err.message, 'error')
    } finally {
      setDetectingGps(false)
    }
  }

  const handleSaveFarmProfile = async (e) => {
    e.preventDefault()
    setProfileError('')

    const farmName = farmForm.farm_name.trim()
    const phoneDigits = cleanPhone(farmForm.phone)
    const village = farmForm.farm_village.trim()
    const taluka = farmForm.farm_taluka.trim()
    const district = farmForm.farm_district.trim()
    const state = farmForm.farm_state.trim()
    const bio = farmForm.farm_bio.trim()
    const lat = Number(farmForm.farm_lat)
    const lon = Number(farmForm.farm_lon)

    if (farmName.length < 2) {
      setProfileError('Enter your official Farm Name.')
      return
    }
    if (!isValidPhone(phoneDigits)) {
      setProfileError('Enter a valid 10-digit Mobile / WhatsApp number.')
      return
    }
    if (!village || !taluka || !district) {
      setProfileError('Village, Taluka, and District cannot be empty.')
      return
    }
    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lon) ||
      (lat === 0 && lon === 0)
    ) {
      setProfileError('Please tap Auto-Fill Location via GPS first.')
      return
    }

    setSavingProfile(true)
    const { data: updated, error } = await supabase
      .from('profiles')
      .update({
        farm_name: farmName,
        phone: phoneDigits,
        farm_bio: bio || null,
        farm_village: village,
        farm_taluka: taluka,
        farm_district: district,
        farm_state: state || null,
        farm_lat: lat,
        farm_lon: lon,
        farm_profile_completed: true,
      })
      .eq('id', sessionUser.id)
      .select()
      .single()

    if (error) {
      setSavingProfile(false)
      setProfileError(error.message)
      notify(error.message, 'error')
      return
    }

    await supabase
      .from('crops')
      .update({
        farm_code: updated?.farm_code || profile?.farm_code || null,
        farmer_name: farmName,
        farmer_phone: phoneDigits,
        village,
        taluka,
        district,
        latitude: lat,
        longitude: lon,
      })
      .eq('farmer_id', sessionUser.id)

    await refreshProfile()
    await fetchAllData()
    setSavingProfile(false)
    setEditingProfile(false)
    notify('Farm Profile saved!')
  }

  const handlePhotoSelect = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      setUploadingPhoto(true)
      const compressedBlob = await compressImage(file)
      const filePath = `${sessionUser.id}/${Date.now()}.jpg`

      const { error: uploadErr } = await supabase.storage
        .from('crop-images')
        .upload(filePath, compressedBlob, {
          contentType: 'image/jpeg',
          upsert: false,
        })

      if (uploadErr) throw uploadErr
      const { data } = supabase.storage
        .from('crop-images')
        .getPublicUrl(filePath)
      setForm((prev) => ({ ...prev, image_url: data.publicUrl }))
      notify('Photo uploaded!')
    } catch (err) {
      notify('Photo upload failed: ' + err.message, 'error')
    } finally {
      setUploadingPhoto(false)
    }
  }

  const handleSubmitCrop = async (e) => {
    e.preventDefault()
    setCropError('')

    if (!isFarmProfileReady) {
      setCropError('Please save your Farm Profile above first.')
      return
    }

    const cropName = form.crop_name.trim()
    const farmPriceKg = priceToPerKg(form.price_in_unit, form.unit)
    const retailPriceKg = hasMarketInput
      ? priceToPerKg(form.retail_price_in_unit, form.unit)
      : farmPriceKg
    const stockKg = toKg(form.stock_in_unit, form.unit)
    const minOrderKg = toKg(form.min_order_in_unit, form.min_order_unit)

    if (cropName.length < 2) {
      setCropError('Please select or type a Crop Name.')
      return
    }
    if (!Number.isFinite(farmPriceKg) || farmPriceKg <= 0) {
      setCropError(`${L.yourPrice} (₹/${unitShort}) must be greater than ₹0.`)
      return
    }
    if (retailPriceKg < farmPriceKg) {
      setCropError(`${L.marketWarn} ${unitShort}.`)
      return
    }
    if (!Number.isFinite(stockKg) || stockKg < 1) {
      setCropError(`${L.totalStock} must be at least 1 ${uMap.kg.short}.`)
      return
    }
    if (!Number.isFinite(minOrderKg) || minOrderKg < 1 || minOrderKg > stockKg) {
      setCropError(
        `${L.minOrder} (${formatWeightLocal(minOrderKg, uMap)}) must be between 1 ${uMap.kg.short} and ${formatWeightLocal(stockKg, uMap)}.`
      )
      return
    }
    if (!form.pickup_available && !form.delivery_available) {
      setCropError('Enable Farm Pickup or Delivery.')
      return
    }

    let cutoffIso = null
    let dropTarget = null
    let dropFreeGoal = 50

    if (isDropMode) {
      const cutoffDate = new Date(form.drop_cutoff_local)
      if (
        Number.isNaN(cutoffDate.getTime()) ||
        cutoffDate.getTime() <= Date.now()
      ) {
        setCropError('Please pick a future Pre-Booking Cutoff date & time.')
        return
      }
      cutoffIso = cutoffDate.toISOString()
      dropTarget = stockKg
      dropFreeGoal = Math.min(
        stockKg,
        Math.max(1, round2(form.batch_free_delivery_kg || 50))
      )
    }

    setSubmitting(true)
    const { error } = await supabase.from('crops').insert([
      {
        farmer_id: sessionUser.id,
        farm_code: profile.farm_code || null,
        farmer_name: profile.farm_name.trim(),
        farmer_phone: cleanPhone(profile.phone),
        crop_name: cropName,
        crop_name_gu: form.crop_name_gu.trim() || cropName,
        crop_name_hi: form.crop_name_hi.trim() || cropName,
        category: form.category,
        preferred_unit: form.unit,
        listing_type: form.listing_type,
        drop_target_kg: dropTarget,
        drop_cutoff_at: cutoffIso,
        batch_free_delivery_kg: dropFreeGoal,
        price_per_kg: farmPriceKg,
        retail_price_per_kg: retailPriceKg,
        stock_kg: stockKg,
        min_order_kg: minOrderKg,
        quality_grade: form.quality_grade.trim() || 'Grade A - Farm Fresh',
        farming_method: form.farming_method,
        next_harvest_date: form.next_harvest_date || todayStr,
        district: profile.farm_district.trim(),
        taluka: profile.farm_taluka.trim(),
        village: profile.farm_village.trim(),
        latitude: Number(profile.farm_lat),
        longitude: Number(profile.farm_lon),
        image_url: form.image_url || null,
        description: form.description.trim(),
        pickup_available: form.pickup_available,
        delivery_available: form.delivery_available,
        approval_status: 'Pending',
      },
    ])

    setSubmitting(false)
    if (error) {
      setCropError(error.message)
      notify(error.message, 'error')
      return
    }

    notify(
      isDropMode
        ? `${cropName} Harvest Drop submitted for approval!`
        : `${cropName} submitted for approval!`
    )
    setForm((prev) => ({
      ...prev,
      listing_type: 'instant',
      drop_cutoff_local: getDefaultCutoffInput(),
      batch_free_delivery_kg: '50',
      crop_name: '',
      crop_name_gu: '',
      crop_name_hi: '',
      price_in_unit: '',
      retail_price_in_unit: '',
      stock_in_unit: '',
      min_order_in_unit: '1',
      min_order_unit: 'kg',
      next_harvest_date: todayStr,
      image_url: '',
      description: '',
    }))
    setShowAdvanced(false)
    await fetchAllData()
    setActiveTab('crops')
  }

  // Inline Edit Helpers
  const startEditCrop = (crop) => {
    const unit = crop.preferred_unit || 'kg'
    setEditingCropId(crop.id)
    setEditError('')
    setEditForm({
      unit,
      price: formatNum(priceFromPerKg(crop.price_per_kg, unit)),
      retailPrice: formatNum(priceFromPerKg(crop.retail_price_per_kg, unit)),
      stock: formatNum(fromKg(crop.stock_kg, unit)),
      minOrder: formatNum(crop.min_order_kg || 1),
      minOrderUnit: 'kg',
    })
  }

  const handleEditUnitChange = (nextUnit) => {
    const oldUnit = editForm.unit
    if (oldUnit === nextUnit) return
    const convertPrice = (val) =>
      val === '' || Number(val) < 0
        ? val
        : formatNum(priceFromPerKg(priceToPerKg(val, oldUnit), nextUnit))
    const convertQty = (val) =>
      val === '' || Number(val) < 0
        ? val
        : formatNum(fromKg(toKg(val, oldUnit), nextUnit))

    setEditForm((prev) => ({
      ...prev,
      unit: nextUnit,
      price: convertPrice(prev.price),
      retailPrice: convertPrice(prev.retailPrice),
      stock: convertQty(prev.stock),
    }))
  }

  const handleEditMinUnitChange = (nextMinUnit) => {
    const oldUnit = editForm.minOrderUnit
    if (oldUnit === nextMinUnit) return
    const currentKg = toKg(editForm.minOrder, oldUnit)
    setEditForm((prev) => ({
      ...prev,
      minOrderUnit: nextMinUnit,
      minOrder: currentKg > 0 ? formatNum(fromKg(currentKg, nextMinUnit)) : '1',
    }))
  }

  const handleSaveInlineEdit = async (crop) => {
    setEditError('')
    const priceKg = priceToPerKg(editForm.price, editForm.unit)
    const retailKg =
      editForm.retailPrice !== '' && Number(editForm.retailPrice) > 0
        ? priceToPerKg(editForm.retailPrice, editForm.unit)
        : priceKg
    const stockKg = toKg(editForm.stock, editForm.unit)
    const minKg = toKg(editForm.minOrder, editForm.minOrderUnit)

    if (!Number.isFinite(priceKg) || priceKg <= 0) {
      setEditError('Farm price must be greater than ₹0.')
      return
    }
    if (retailKg < priceKg) {
      setEditError('Market price must be equal to or higher than farm price.')
      return
    }
    if (!Number.isFinite(stockKg) || stockKg < 0) {
      setEditError('Stock cannot be negative.')
      return
    }
    if (!Number.isFinite(minKg) || minKg < 1) {
      setEditError('Min order must be at least 1 kg.')
      return
    }
    if (stockKg > 0 && minKg > stockKg) {
      setEditError('Min order cannot exceed available stock.')
      return
    }

    const updatePayload = {
      preferred_unit: editForm.unit,
      price_per_kg: priceKg,
      retail_price_per_kg: retailKg,
      stock_kg: stockKg,
      min_order_kg: minKg,
    }

    // Keep drop_target_kg logically >= stock_kg if farmer expands a Harvest Drop lot
    if (crop.listing_type === 'harvest_drop') {
      updatePayload.drop_target_kg = Math.max(
        round2(crop.drop_target_kg || 0),
        stockKg
      )
    }

    setSavingEdit(true)
    const { error } = await supabase
      .from('crops')
      .update(updatePayload)
      .eq('id', crop.id)

    setSavingEdit(false)
    if (error) {
      setEditError(error.message)
      notify(error.message, 'error')
      return
    }

    setEditingCropId(null)
    notify(`Updated ${crop.crop_name}!`)
    fetchAllData()
  }

  const handleDeleteCrop = async (id) => {
    setDeletingCropId(id)
    const { error } = await supabase.from('crops').delete().eq('id', id)
    setDeletingCropId(null)
    if (error) {
      notify(error.message, 'error')
      return
    }
    notify('Listing deleted.')
    fetchAllData()
  }

  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    setUpdatingOrderId(orderId)
    const { error } = await supabase
      .from('orders')
      .update({ order_status: newStatus })
      .eq('id', orderId)

    setUpdatingOrderId(null)
    if (error) {
      notify(error.message, 'error')
      return
    }
    notify(`Order → ${newStatus}`)
    fetchAllData()
  }

  const handleCounterUnitSwitch = (nextUnit) => {
    if (nextUnit === counterUnit) return
    if (counterPrice && Number(counterPrice) > 0) {
      const perKg = priceToPerKg(counterPrice, counterUnit)
      setCounterPrice(formatNum(priceFromPerKg(perKg, nextUnit)))
    }
    setCounterUnit(nextUnit)
  }

  const handleOfferDecision = async (
    offer,
    status,
    customPriceInUnit = null,
    note = ''
  ) => {
    let counterPerKg = null
    if (status === 'Countered') {
      counterPerKg = priceToPerKg(customPriceInUnit, counterUnit)
      if (!Number.isFinite(counterPerKg) || counterPerKg <= 0) {
        notify('Enter a valid counter price.', 'error')
        return
      }
    }

    setUpdatingOfferId(offer.id)
    const payload = {
      status,
      farmer_note: note.trim() || null,
      updated_at: new Date().toISOString(),
    }
    if (status === 'Countered') {
      payload.counter_price_per_kg = counterPerKg
    }

    const { error } = await supabase
      .from('bulk_offers')
      .update(payload)
      .eq('id', offer.id)

    setUpdatingOfferId(null)
    if (error) {
      notify(error.message, 'error')
      return
    }

    notify(`Offer marked as ${status}!`)
    setCounteringId(null)
    setCounterPrice('')
    setCounterNote('')
    fetchBulkOffers()
  }

  const copyFarmLink = () => {
    const ref =
      profile?.farm_code || encodeURIComponent(profile?.farm_name || '')
    navigator.clipboard?.writeText(`${window.location.origin}/farm/${ref}`)
    notify(`Copied link (${profile?.farm_code || 'Farm'})!`)
  }

  const visibleCrops = isAdmin
    ? crops
    : crops.filter((c) => c.farmer_id === sessionUser?.id)

  const incomingOrders = isAdmin
    ? orders
    : orders.filter((o) => o.farmer_id === sessionUser?.id)

  const pendingBidsCount = bulkOffers.filter(
    (b) => b.status === 'Pending'
  ).length

  const farmStorefrontRef =
    profile?.farm_code || encodeURIComponent(profile?.farm_name || '')

  const inputClass =
    'w-full min-h-12 px-3.5 bg-white border border-[#D8D2C5] rounded-xl text-base text-[#163020] outline-none focus:border-[#163020]'

  return (
    <div className="space-y-5 pb-24 md:pb-8">
      {/* Compact Verified Farm Header */}
      <section className="bg-[#163020] text-[#FAF8F5] rounded-3xl p-5 sm:p-7 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#D96B27]">
              {L.studioTag}
            </span>
            {profile?.farm_code && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/15 border border-white/20 text-xs font-extrabold">
                <BadgeCheck className="w-3.5 h-3.5 text-[#D96B27]" />
                ID: {profile.farm_code}
              </span>
            )}
          </div>
          <h1 className="font-editorial text-2xl sm:text-3xl font-extrabold">
            {profile?.farm_name || L.studioTag}
          </h1>
          {isFarmProfileReady && (
            <p className="text-xs text-[#D8E2DC] flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-[#D96B27]" />
              {profile.farm_village}, {profile.farm_taluka},{' '}
              {profile.farm_district}
            </p>
          )}
        </div>

        {isFarmProfileReady && (
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={`/farm/${farmStorefrontRef}`}
              className="min-h-10 px-3.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              {L.publicPage}
            </Link>
            <button
              type="button"
              onClick={copyFarmLink}
              className="min-h-10 px-3.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              {L.copyLink}
            </button>
            <button
              type="button"
              onClick={() => setEditingProfile((v) => !v)}
              className="min-h-10 px-3.5 rounded-xl bg-[#D96B27] hover:bg-[#c25d1f] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              {editingProfile ? L.cancel : L.editProfile}
            </button>
          </div>
        )}
      </section>

      {/* 1-TIME FARM PROFILE SETUP */}
      {(!isFarmProfileReady || editingProfile) && (
        <form
          onSubmit={handleSaveFarmProfile}
          className="bg-white rounded-3xl border-2 border-[#D96B27]/50 p-5 sm:p-6 shadow-xs space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8E3DA] pb-3.5">
            <div>
              <h2 className="font-editorial text-xl font-extrabold text-[#163020]">
                {L.profileSetupTitle}
              </h2>
              <p className="text-xs text-[#526056] mt-0.5">
                {L.profileSetupSub}
              </p>
            </div>

            <button
              type="button"
              disabled={detectingGps}
              onClick={handleAutoDetectFarmGps}
              className="min-h-11 px-4 rounded-xl bg-[#D96B27] hover:bg-[#c25d1f] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {detectingGps ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Navigation className="w-4 h-4" />
              )}
              {detectingGps ? L.detecting : L.detectGps}
            </button>
          </div>

          {profileError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-800">
              {profileError}
            </div>
          )}

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-[#526056] mb-1">
                {L.farmName} *
              </label>
              <input
                required
                value={farmForm.farm_name}
                onChange={(e) =>
                  setFarmForm({ ...farmForm, farm_name: e.target.value })
                }
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#526056] mb-1">
                {L.phone} *
              </label>
              <input
                required
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={farmForm.phone}
                onChange={(e) =>
                  setFarmForm({ ...farmForm, phone: cleanPhone(e.target.value) })
                }
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#526056] mb-1">
                {L.village} *
              </label>
              <input
                required
                value={farmForm.farm_village}
                onChange={(e) =>
                  setFarmForm({ ...farmForm, farm_village: e.target.value })
                }
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#526056] mb-1">
                {L.taluka} *
              </label>
              <input
                required
                value={farmForm.farm_taluka}
                onChange={(e) =>
                  setFarmForm({ ...farmForm, farm_taluka: e.target.value })
                }
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#526056] mb-1">
                {L.district} *
              </label>
              <input
                required
                value={farmForm.farm_district}
                onChange={(e) =>
                  setFarmForm({ ...farmForm, farm_district: e.target.value })
                }
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#526056] mb-1">
                {L.state}
              </label>
              <input
                value={farmForm.farm_state}
                onChange={(e) =>
                  setFarmForm({ ...farmForm, farm_state: e.target.value })
                }
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#526056] mb-1">
              {L.aboutFarm}
            </label>
            <textarea
              rows={2}
              value={farmForm.farm_bio}
              onChange={(e) =>
                setFarmForm({ ...farmForm, farm_bio: e.target.value })
              }
              className="w-full px-3.5 py-2.5 bg-white border border-[#D8D2C5] rounded-xl text-sm text-[#163020] outline-none focus:border-[#163020]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs font-bold text-[#163020]">
              {farmForm.farm_lat && farmForm.farm_lon
                ? `GPS: ${farmForm.farm_lat}, ${farmForm.farm_lon}`
                : L.detectGps}
            </div>
            <div className="flex gap-2">
              {isFarmProfileReady && (
                <button
                  type="button"
                  onClick={() => setEditingProfile(false)}
                  className="min-h-11 px-4 rounded-xl bg-white border border-[#D8D2C5] text-xs font-bold text-[#526056] cursor-pointer"
                >
                  {L.cancel}
                </button>
              )}
              <button
                type="submit"
                disabled={savingProfile}
                className="min-h-11 px-6 rounded-xl bg-[#163020] hover:bg-emerald-950 text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {savingProfile && <Loader2 className="w-4 h-4 animate-spin" />}
                {L.saveProfile}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* 4 SIMPLE BIG NAVIGATION TABS */}
      {isFarmProfileReady && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {[
            { id: 'sell', label: L.tabSell, icon: Plus, count: null },
            {
              id: 'crops',
              label: L.tabCrops,
              icon: Package,
              count: visibleCrops.length,
            },
            {
              id: 'orders',
              label: L.tabOrders,
              icon: Truck,
              count: incomingOrders.length,
            },
            {
              id: 'bids',
              label: L.tabBids,
              icon: Building2,
              count: bulkOffers.length,
              highlight: pendingBidsCount > 0,
            },
          ].map((tab) => {
            const active = activeTab === tab.id
            const Icon = tab.icon
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-13 px-4 py-3 rounded-2xl border text-left transition flex items-center justify-between gap-2 cursor-pointer ${
                  active
                    ? 'bg-[#163020] border-[#163020] text-white shadow-sm'
                    : 'bg-white border-[#E8E3DA] text-[#163020] hover:border-[#163020]'
                }`}
              >
                <span className="flex items-center gap-2 font-extrabold text-xs sm:text-sm">
                  <Icon className="w-4 h-4 shrink-0 text-[#D96B27]" />
                  {tab.label}
                </span>
                {tab.count != null && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-extrabold ${
                      active
                        ? 'bg-white/20 text-white'
                        : tab.highlight
                        ? 'bg-[#D96B27] text-white'
                        : 'bg-[#EFECE6] text-[#163020]'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      )}

      {/* ==================== TAB 1: CLEAN 2-STEP SELL CROP + HARVEST DROPS ==================== */}
      {isFarmProfileReady && activeTab === 'sell' && (
        <form onSubmit={handleSubmitCrop} className="space-y-5">
          {cropError && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-800 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              {cropError}
            </div>
          )}

          {/* CARD 1: CROP, PHOTO & SALE MODE */}
          <div className="bg-white rounded-3xl border border-[#E8E3DA] p-5 sm:p-6 shadow-xs space-y-4">
            <h2 className="font-editorial text-xl font-extrabold text-[#163020]">
              {L.step1Title}
            </h2>

            <div className="grid md:grid-cols-3 gap-4 items-start">
              {/* Search / Select Crop */}
              <div className="md:col-span-2 relative">
                <label className="block text-xs font-bold text-[#526056] mb-1.5">
                  {L.searchCrop} *
                </label>
                <div className="relative">
                  <Search className="w-4 h-4 text-[#526056] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    required
                    autoComplete="off"
                    placeholder={L.searchPlaceholder}
                    value={form.crop_name}
                    onFocus={() => setCatalogOpen(true)}
                    onChange={(e) => {
                      setForm({ ...form, crop_name: e.target.value })
                      setCatalogOpen(true)
                    }}
                    className="w-full min-h-12 pl-10 pr-9 bg-white border border-[#D8D2C5] rounded-xl text-base font-semibold text-[#163020] outline-none focus:border-[#163020]"
                  />
                  {form.crop_name && (
                    <button
                      type="button"
                      onClick={() => {
                        setForm((prev) => ({
                          ...prev,
                          crop_name: '',
                          crop_name_gu: '',
                          crop_name_hi: '',
                        }))
                        setCatalogOpen(true)
                      }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#526056] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {catalogOpen && (
                  <div className="absolute left-0 right-0 mt-1.5 bg-white rounded-2xl shadow-xl border border-[#E8E3DA] max-h-64 overflow-y-auto z-30">
                    <div className="px-3.5 py-2 bg-[#FAF8F5] border-b border-[#E8E3DA] flex items-center justify-between text-[11px] font-bold text-[#526056]">
                      <span className="inline-flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5 text-[#D96B27]" />
                        {L.tapHint}
                      </span>
                      <button
                        type="button"
                        onClick={() => setCatalogOpen(false)}
                        className="text-[#163020] font-extrabold cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>

                    {catalogMatches.map((item) => (
                      <button
                        key={`${item.category}-${item.en}`}
                        type="button"
                        onClick={() => handleSelectCatalogCrop(item)}
                        className="w-full text-left px-3.5 py-3 hover:bg-[#FAF8F5] border-b border-[#E8E3DA] last:border-b-0 flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-[#163020] truncate">
                            {getCatalogDisplayName(item, lang)}
                          </div>
                          <div className="text-xs text-[#526056] truncate">
                            {item.gu} • {item.hi}
                          </div>
                        </div>
                        <span className="shrink-0 px-2.5 py-1 rounded-full bg-[#EFECE6] text-[#163020] text-[11px] font-extrabold">
                          {t[item.category] || item.category}
                        </span>
                      </button>
                    ))}

                    {form.crop_name.trim() && (
                      <button
                        type="button"
                        onClick={() => setCatalogOpen(false)}
                        className="w-full text-left px-3.5 py-3 bg-[#FAF8F5] text-xs font-bold text-[#D96B27] hover:bg-[#EFECE6] cursor-pointer"
                      >
                        + {L.customCrop}: &quot;{form.crop_name.trim()}&quot;
                      </button>
                    )}
                  </div>
                )}

                {(form.crop_name_gu || form.crop_name_hi) && (
                  <div className="mt-1.5 text-xs font-bold text-[#163020]">
                    {L.autoFilled}: {form.crop_name_gu || form.crop_name} •{' '}
                    {form.crop_name_hi || form.crop_name}
                  </div>
                )}
              </div>

              {/* Category */}
              <div>
                <label className="block text-xs font-bold text-[#526056] mb-1.5">
                  {L.category} *
                </label>
                <select
                  value={form.category}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value })
                  }
                  className={inputClass}
                >
                  {LISTABLE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {t[cat] || cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Compact Photo Strip */}
            <div className="p-3.5 rounded-2xl bg-[#FAF8F5] border border-dashed border-[#D8D2C5] flex flex-wrap items-center gap-3.5">
              <div className="w-16 h-16 rounded-xl bg-white border border-[#E8E3DA] overflow-hidden flex items-center justify-center shrink-0">
                {form.image_url ? (
                  <img
                    src={form.image_url}
                    alt="Preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Camera className="w-6 h-6 text-[#526056]" />
                )}
              </div>

              <div className="flex-1 min-w-44">
                <div className="text-xs font-bold text-[#163020]">
                  {L.photoLabel}
                </div>
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  <label className="min-h-10 px-4 rounded-xl bg-[#163020] hover:bg-emerald-950 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
                    {uploadingPhoto ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Camera className="w-3.5 h-3.5" />
                    )}
                    {L.takePhoto}
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={handlePhotoSelect}
                      disabled={uploadingPhoto}
                      className="hidden"
                    />
                  </label>
                  {form.image_url && (
                    <span className="text-xs font-bold text-emerald-800 inline-flex items-center gap-1">
                      <CheckCircle className="w-4 h-4" />
                      {L.photoReady}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* SIMPLE 2-OPTION SALE MODE: READY NOW vs HARVEST DROP */}
            <div className="pt-2 border-t border-[#E8E3DA] space-y-2.5">
              <div className="text-xs font-extrabold text-[#163020]">
                {L.saleModeTitle}
              </div>
              <div className="grid sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleSaleModeChange('instant')}
                  className={`p-3.5 rounded-2xl border-2 text-left transition cursor-pointer flex items-start gap-3 ${
                    !isDropMode
                      ? 'bg-[#163020] border-[#163020] text-[#FAF8F5]'
                      : 'bg-[#FAF8F5] border-[#E8E3DA] text-[#163020] hover:border-[#163020]'
                  }`}
                >
                  <Package
                    className={`w-5 h-5 shrink-0 mt-0.5 ${
                      !isDropMode ? 'text-[#D96B27]' : 'text-[#163020]'
                    }`}
                  />
                  <div>
                    <div className="font-extrabold text-sm">
                      {L.instantTitle}
                    </div>
                    <div
                      className={`text-xs mt-0.5 ${
                        !isDropMode ? 'text-[#D8E2DC]' : 'text-[#526056]'
                      }`}
                    >
                      {L.instantSub}
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleSaleModeChange('harvest_drop')}
                  className={`p-3.5 rounded-2xl border-2 text-left transition cursor-pointer flex items-start gap-3 ${
                    isDropMode
                      ? 'bg-[#D96B27] border-[#D96B27] text-white'
                      : 'bg-[#FAF8F5] border-[#E8E3DA] text-[#163020] hover:border-[#D96B27]'
                  }`}
                >
                  <Flame
                    className={`w-5 h-5 shrink-0 mt-0.5 ${
                      isDropMode ? 'text-white' : 'text-[#D96B27]'
                    }`}
                  />
                  <div>
                    <div className="font-extrabold text-sm">{L.dropTitle}</div>
                    <div
                      className={`text-xs mt-0.5 ${
                        isDropMode ? 'text-orange-50' : 'text-[#526056]'
                      }`}
                    >
                      {L.dropSub}
                    </div>
                  </div>
                </button>
              </div>

              {/* Clean 3-Field Harvest Drop Schedule Panel (Only when Harvest Drop is ON) */}
              {isDropMode && (
                <div className="p-4 rounded-2xl bg-orange-50/70 border border-[#D96B27]/35 grid sm:grid-cols-3 gap-3.5">
                  <div>
                    <label className="block text-xs font-extrabold text-[#163020] mb-1">
                      {L.dropCutoffLabel} *
                    </label>
                    <input
                      type="datetime-local"
                      required={isDropMode}
                      value={form.drop_cutoff_local}
                      onChange={(e) =>
                        setForm({ ...form, drop_cutoff_local: e.target.value })
                      }
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-extrabold text-[#163020] mb-1">
                      {L.dropHarvestDateLabel} *
                    </label>
                    <input
                      type="date"
                      required={isDropMode}
                      value={form.next_harvest_date}
                      onChange={(e) =>
                        setForm({ ...form, next_harvest_date: e.target.value })
                      }
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <label className="text-xs font-extrabold text-[#163020]">
                        {L.dropFreeGoalLabel}
                      </label>
                      <div className="flex gap-1">
                        {[20, 50, 100].map((kgVal) => (
                          <button
                            key={kgVal}
                            type="button"
                            onClick={() =>
                              setForm({
                                ...form,
                                batch_free_delivery_kg: String(kgVal),
                              })
                            }
                            className={`px-1.5 py-0.5 rounded-md text-[10px] font-extrabold cursor-pointer ${
                              Number(form.batch_free_delivery_kg) === kgVal
                                ? 'bg-[#163020] text-white'
                                : 'bg-white border border-[#D8D2C5] text-[#163020]'
                            }`}
                          >
                            {kgVal}
                          </button>
                        ))}
                      </div>
                    </div>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={form.batch_free_delivery_kg}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          batch_free_delivery_kg: e.target.value,
                        })
                      }
                      className={inputClass}
                    />
                    <div className="text-[11px] text-[#526056] mt-1">
                      {L.dropFreeGoalHint}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* CARD 2: UNIT, YOUR RATE & TOTAL STOCK */}
          <div className="bg-white rounded-3xl border border-[#E8E3DA] p-5 sm:p-6 shadow-xs space-y-5">
            <div>
              <h2 className="font-editorial text-xl font-extrabold text-[#163020]">
                {L.step2Title}
              </h2>
              <p className="text-xs text-[#526056] mt-0.5">{L.unitHint}</p>
            </div>

            {/* 3 Clear Visual Unit Cards */}
            <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
              {UNIT_LIST.map((u) => {
                const info = uMap[u.id]
                const selected = form.unit === u.id
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => handleFormUnitChange(u.id)}
                    className={`p-2.5 sm:p-3 rounded-2xl border-2 text-left transition cursor-pointer ${
                      selected
                        ? 'bg-[#163020] border-[#163020] text-white shadow-xs'
                        : 'bg-[#FAF8F5] border-[#E8E3DA] text-[#163020] hover:border-[#163020]'
                    }`}
                  >
                    <div className="font-extrabold text-xs sm:text-base leading-tight">
                      {info.title}
                    </div>
                    <div
                      className={`text-[10px] sm:text-[11px] mt-0.5 leading-snug ${
                        selected ? 'text-[#D8E2DC]' : 'text-[#526056]'
                      }`}
                    >
                      {info.sub}
                    </div>
                  </button>
                )
              })}
            </div>

            {/* 3 Clear Number Inputs */}
            <div className="grid sm:grid-cols-3 gap-4">
              {/* Your Farm Price */}
              <div>
                <label className="block text-xs font-extrabold text-[#163020] mb-1.5">
                  {L.yourPrice} (₹ / {unitShort}) *
                </label>
                <input
                  required
                  type="number"
                  step="any"
                  min="0.01"
                  placeholder={
                    form.unit === 'kg'
                      ? '50'
                      : form.unit === 'man'
                      ? '1000'
                      : '5000'
                  }
                  value={form.price_in_unit}
                  onChange={(e) =>
                    setForm({ ...form, price_in_unit: e.target.value })
                  }
                  className={inputClass}
                />
                {previewPriceKg > 0 && (
                  <div className="mt-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-[#163020]">
                    = ₹{previewTiers.kg}/{uMap.kg.short} • ₹{previewTiers.man}/
                    {uMap.man.short} • ₹{previewTiers.quintal}/
                    {uMap.quintal.short}
                  </div>
                )}
              </div>

              {/* Total Harvest Stock */}
              <div>
                <label className="block text-xs font-extrabold text-[#163020] mb-1.5">
                  {L.totalStock} ({unitShort}) *
                </label>
                <input
                  required
                  type="number"
                  step="any"
                  min="0.01"
                  placeholder={
                    form.unit === 'kg'
                      ? '50'
                      : form.unit === 'man'
                      ? '5'
                      : '2'
                  }
                  value={form.stock_in_unit}
                  onChange={(e) =>
                    setForm({ ...form, stock_in_unit: e.target.value })
                  }
                  className={inputClass}
                />
                {previewStockKg > 0 && (
                  <div className="mt-1.5 px-3 py-1.5 rounded-xl bg-[#FAF8F5] border border-[#E8E3DA] text-xs font-bold text-[#163020]">
                    = {formatWeightLocal(previewStockKg, uMap)}
                  </div>
                )}
              </div>

              {/* Optional Market Price + 1-Tap Helper Chips */}
              <div>
                <div className="flex items-center justify-between gap-1 mb-1.5">
                  <label className="text-xs font-bold text-[#526056]">
                    {L.marketPrice} (₹/{unitShort})
                  </label>
                  {previewPriceKg > 0 && (
                    <div className="flex gap-1">
                      {[15, 25].map((pct) => (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => applyMarketMarkup(pct)}
                          className="px-2 py-0.5 rounded-lg bg-[#EFECE6] hover:bg-[#163020] hover:text-white text-[#163020] text-[10px] font-extrabold cursor-pointer transition"
                        >
                          +{pct}%
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <input
                  type="number"
                  step="any"
                  min="0.01"
                  placeholder={
                    previewPriceKg > 0
                      ? String(Math.round(Number(form.price_in_unit) * 1.2))
                      : form.unit === 'man'
                      ? '1200'
                      : '60'
                  }
                  value={form.retail_price_in_unit}
                  onChange={(e) =>
                    setForm({ ...form, retail_price_in_unit: e.target.value })
                  }
                  className={inputClass}
                />
                {retailLowerWarning ? (
                  <div className="mt-1.5 px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-800 flex items-start gap-1.5">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      {L.marketWarn} <strong>{unitShort}</strong> (≥ ₹
                      {form.price_in_unit})
                    </span>
                  </div>
                ) : hasMarketInput ? (
                  <div className="mt-1.5 px-3 py-1.5 rounded-xl bg-[#FAF8F5] border border-[#E8E3DA] text-xs font-bold text-[#526056]">
                    = ₹{previewRetailTiers.kg}/{uMap.kg.short} • {t.save}{' '}
                    {previewSavingsPct}%
                  </div>
                ) : (
                  <div className="mt-1 text-[11px] text-[#526056]">
                    {L.marketHint}
                  </div>
                )}
              </div>
            </div>

            {/* PLAIN-LANGUAGE CONFIRMATION SUMMARY BOX */}
            {previewPriceKg > 0 && previewStockKg > 0 && !retailLowerWarning && (
              <div className="p-4 rounded-2xl bg-[#FAF8F5] border-2 border-[#163020]/15 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-extrabold uppercase tracking-wide text-[#D96B27] flex items-center gap-1.5">
                    <Scale className="w-4 h-4" />
                    {L.summaryTitle}
                  </div>
                  {isDropMode && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#D96B27] text-white text-[11px] font-extrabold">
                      <Flame className="w-3 h-3" />
                      {L.dropSummaryTag} • Free Delivery @ {effectiveDropGoalKg}{' '}
                      {uMap.kg.short}
                    </span>
                  )}
                </div>
                <p className="text-sm font-bold text-[#163020] leading-relaxed">
                  {L.summaryListing}{' '}
                  <span className="text-[#D96B27]">
                    {formatWeightLocal(previewStockKg, uMap)}
                  </span>{' '}
                  {form.crop_name ? `(${form.crop_name})` : ''} {L.summaryAt}{' '}
                  <span className="text-[#D96B27]">
                    ₹{formatNum(form.price_in_unit)} / {unitShort}
                  </span>{' '}
                  (₹{previewTiers.kg}/{uMap.kg.short}). {L.summaryTotalVal}:{' '}
                  <span className="underline">₹{totalHarvestValue}</span>.
                </p>
                {previewStockKg >= 20 && (
                  <div className="text-xs font-bold text-[#1E3A5F] bg-blue-50 border border-blue-200 px-3 py-1.5 rounded-xl inline-block">
                    {L.summaryBulkOn} ₹{previewWholesaleTiers.kg}/
                    {uMap.kg.short} • ₹{previewWholesaleTiers.man}/
                    {uMap.man.short}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* COLLAPSIBLE OPTIONAL SETTINGS */}
          <div className="bg-white rounded-3xl border border-[#E8E3DA] overflow-hidden shadow-xs">
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="w-full px-5 py-4 flex items-center justify-between gap-2 text-left hover:bg-[#FAF8F5] cursor-pointer"
            >
              <span className="text-xs sm:text-sm font-extrabold text-[#163020] flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[#D96B27]" />
                {L.moreOptions}
              </span>
              {showAdvanced ? (
                <ChevronUp className="w-4 h-4 text-[#526056]" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#526056]" />
              )}
            </button>

            {showAdvanced && (
              <div className="px-5 pb-5 pt-2 border-t border-[#E8E3DA] space-y-4">
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold text-[#526056] mb-1">
                      {L.minOrder}
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        type="number"
                        step="any"
                        min="0.01"
                        value={form.min_order_in_unit}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            min_order_in_unit: e.target.value,
                          })
                        }
                        className="flex-1 min-w-0 min-h-11 px-3 bg-white border border-[#D8D2C5] rounded-xl text-sm font-bold text-[#163020]"
                      />
                      <select
                        value={form.min_order_unit}
                        onChange={(e) =>
                          handleMinOrderUnitChange(e.target.value)
                        }
                        className="w-28 min-h-11 px-2.5 bg-[#FAF8F5] border border-[#D8D2C5] rounded-xl text-xs font-bold text-[#163020]"
                      >
                        {UNIT_LIST.map((u) => (
                          <option key={u.id} value={u.id}>
                            {uMap[u.id].short}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#526056] mb-1">
                      {L.farmingMethod}
                    </label>
                    <select
                      value={form.farming_method}
                      onChange={(e) =>
                        setForm({ ...form, farming_method: e.target.value })
                      }
                      className="w-full min-h-11 px-3 bg-white border border-[#D8D2C5] rounded-xl text-sm text-[#163020]"
                    >
                      {Object.entries(L.methods).map(([val, label]) => (
                        <option key={val} value={val}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#526056] mb-1">
                      {L.qualityGrade}
                    </label>
                    <input
                      value={form.quality_grade}
                      onChange={(e) =>
                        setForm({ ...form, quality_grade: e.target.value })
                      }
                      className="w-full min-h-11 px-3 bg-white border border-[#D8D2C5] rounded-xl text-sm text-[#163020]"
                    />
                  </div>

                  {!isDropMode && (
                    <div>
                      <label className="block text-xs font-bold text-[#526056] mb-1">
                        {L.harvestDate}
                      </label>
                      <input
                        type="date"
                        value={form.next_harvest_date}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            next_harvest_date: e.target.value,
                          })
                        }
                        className="w-full min-h-11 px-3 bg-white border border-[#D8D2C5] rounded-xl text-sm text-[#163020]"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-bold text-[#526056] mb-1">
                      {L.guName}
                    </label>
                    <input
                      value={form.crop_name_gu}
                      onChange={(e) =>
                        setForm({ ...form, crop_name_gu: e.target.value })
                      }
                      className="w-full min-h-11 px-3 bg-white border border-[#D8D2C5] rounded-xl text-sm text-[#163020]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#526056] mb-1">
                      {L.hiName}
                    </label>
                    <input
                      value={form.crop_name_hi}
                      onChange={(e) =>
                        setForm({ ...form, crop_name_hi: e.target.value })
                      }
                      className="w-full min-h-11 px-3 bg-white border border-[#D8D2C5] rounded-xl text-sm text-[#163020]"
                    />
                  </div>
                </div>

                <textarea
                  rows={2}
                  placeholder={L.notePlaceholder}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 bg-white border border-[#D8D2C5] rounded-xl text-sm text-[#163020]"
                />

                <div className="flex flex-wrap gap-4 text-xs font-bold text-[#163020]">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.pickup_available}
                      onChange={(e) =>
                        setForm({ ...form, pickup_available: e.target.checked })
                      }
                    />
                    {L.allowPickup}
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.delivery_available}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          delivery_available: e.target.checked,
                        })
                      }
                    />
                    {L.allowDelivery}
                  </label>
                </div>
              </div>
            )}
          </div>

          {/* BIG CLEAR PUBLISH BUTTON */}
          <button
            type="submit"
            disabled={submitting || uploadingPhoto || retailLowerWarning}
            className="w-full min-h-14 rounded-2xl bg-[#D96B27] hover:bg-[#c25d1f] text-white font-extrabold text-base shadow-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {submitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                {L.publishing}
              </>
            ) : isDropMode ? (
              <>
                <Flame className="w-5 h-5" />
                {L.publishDropBtn}
              </>
            ) : (
              <>
                <CheckCircle className="w-5 h-5" />
                {L.publishBtn}
              </>
            )}
          </button>
        </form>
      )}

      {/* ==================== TAB 2: MY CROPS + DROP PROGRESS + CRATE QR ==================== */}
      {isFarmProfileReady && activeTab === 'crops' && (
        <section className="bg-white rounded-3xl border border-[#E8E3DA] p-5 sm:p-6 shadow-xs space-y-4">
          {visibleCrops.length === 0 ? (
            <div className="text-center py-10 space-y-3">
              <p className="text-sm text-[#526056]">{L.noCrops}</p>
              <button
                type="button"
                onClick={() => setActiveTab('sell')}
                className="min-h-11 px-5 rounded-xl bg-[#D96B27] text-white text-xs font-bold cursor-pointer"
              >
                + {L.tabSell}
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {visibleCrops.map((c) => {
                const isEditing = editingCropId === c.id
                const tiers = getPriceTiers(c.price_per_kg)
                const editShort = uMap[editForm.unit]?.short || 'kg'
                const emoji = CATEGORY_STYLE[c.category]?.emoji || '🌱'
                const drop = getDropProgress(c)

                return (
                  <div
                    key={c.id}
                    className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#E8E3DA] space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {c.image_url ? (
                          <img
                            src={c.image_url}
                            alt={c.crop_name}
                            className="w-12 h-12 rounded-xl object-cover border border-[#E8E3DA] shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-xl bg-[#EFECE6] flex items-center justify-center text-xl shrink-0">
                            {emoji}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="font-bold text-[#163020] text-sm flex flex-wrap items-center gap-1.5">
                            <span>{getLocalizedCropName(c, lang)}</span>
                            <span className="px-2 py-0.5 rounded-full bg-white border border-[#E8E3DA] text-[#526056] text-[10px] font-extrabold">
                              {t[c.category] || c.category}
                            </span>
                            {drop.isDrop && (
                              <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-[#D96B27]/15 text-[#D96B27] text-[10px] font-extrabold">
                                <Flame className="w-3 h-3" />
                                Drop • {drop.fillPct}% booked
                              </span>
                            )}
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                                c.approval_status === 'Approved'
                                  ? 'bg-emerald-100 text-emerald-900'
                                  : c.approval_status === 'Pending'
                                  ? 'bg-amber-100 text-amber-900'
                                  : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              {c.approval_status}
                            </span>
                          </div>
                          <div className="text-xs font-extrabold text-[#163020] mt-0.5">
                            ₹{tiers.kg}/{uMap.kg.short} • ₹{tiers.man}/
                            {uMap.man.short} • ₹{tiers.quintal}/
                            {uMap.quintal.short}
                          </div>
                          <div className="text-xs text-[#526056]">
                            {L.totalStock}:{' '}
                            <strong className="text-[#163020]">
                              {formatWeightLocal(c.stock_kg, uMap)}
                            </strong>
                            {drop.isDrop && (
                              <span className="ml-2 inline-flex items-center gap-1 text-[#D96B27] font-bold">
                                <Clock className="w-3 h-3" />
                                {drop.isClosed
                                  ? 'Cutoff Passed'
                                  : `${formatNum(drop.reservedKg)}/${formatNum(drop.targetKg)} ${uMap.kg.short} reserved`}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/passport/${c.id}`}
                          className="min-h-10 px-3 rounded-xl bg-[#163020] hover:bg-emerald-950 text-[#FAF8F5] text-xs font-bold inline-flex items-center gap-1.5"
                        >
                          <QrCode className="w-3.5 h-3.5 text-[#D96B27]" />
                          {L.crateQr}
                        </Link>
                        <button
                          type="button"
                          onClick={() =>
                            isEditing
                              ? setEditingCropId(null)
                              : startEditCrop(c)
                          }
                          className="min-h-10 px-3.5 rounded-xl bg-white border border-[#D8D2C5] hover:border-[#163020] text-[#163020] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5 text-[#D96B27]" />
                          {isEditing ? L.cancel : L.editStockPrice}
                        </button>
                        <button
                          type="button"
                          disabled={deletingCropId === c.id}
                          onClick={() => handleDeleteCrop(c.id)}
                          className="text-rose-600 hover:bg-rose-50 p-2 rounded-xl cursor-pointer disabled:opacity-50"
                        >
                          {deletingCropId === c.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Trash2 className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    {isEditing && (
                      <div className="pt-3 border-t border-[#E8E3DA] space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-[#163020]">
                            {L.editStockPrice}
                          </span>
                          <div className="flex gap-1 bg-white p-1 rounded-xl border border-[#E8E3DA]">
                            {UNIT_LIST.map((u) => (
                              <button
                                key={u.id}
                                type="button"
                                onClick={() => handleEditUnitChange(u.id)}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer ${
                                  editForm.unit === u.id
                                    ? 'bg-[#163020] text-white'
                                    : 'text-[#526056]'
                                }`}
                              >
                                {uMap[u.id].short}
                              </button>
                            ))}
                          </div>
                        </div>

                        {editError && (
                          <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-800">
                            {editError}
                          </div>
                        )}

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                          <div>
                            <label className="block text-[11px] font-bold text-[#526056] mb-1">
                              {L.yourPrice} (₹/{editShort})
                            </label>
                            <input
                              type="number"
                              step="any"
                              min="0.01"
                              value={editForm.price}
                              onChange={(e) =>
                                setEditForm({
                                  ...editForm,
                                  price: e.target.value,
                                })
                              }
                              className="w-full min-h-10 px-3 rounded-xl bg-white border border-[#D8D2C5] text-xs font-bold text-[#163020]"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-[#526056] mb-1">
                              {L.marketPrice} (₹/{editShort})
                            </label>
                            <input
                              type="number"
                              step="any"
                              min="0.01"
                              value={editForm.retailPrice}
                              onChange={(e) =>
                                setEditForm({
                                  ...editForm,
                                  retailPrice: e.target.value,
                                })
                              }
                              className="w-full min-h-10 px-3 rounded-xl bg-white border border-[#D8D2C5] text-xs font-bold text-[#163020]"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-[#526056] mb-1">
                              {L.totalStock} ({editShort})
                            </label>
                            <input
                              type="number"
                              step="any"
                              min="0"
                              value={editForm.stock}
                              onChange={(e) =>
                                setEditForm({
                                  ...editForm,
                                  stock: e.target.value,
                                })
                              }
                              className="w-full min-h-10 px-3 rounded-xl bg-white border border-[#D8D2C5] text-xs font-bold text-[#163020]"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-[#526056] mb-1">
                              Min Order
                            </label>
                            <div className="flex gap-1">
                              <input
                                type="number"
                                step="any"
                                min="0.01"
                                value={editForm.minOrder}
                                onChange={(e) =>
                                  setEditForm({
                                    ...editForm,
                                    minOrder: e.target.value,
                                  })
                                }
                                className="w-full min-w-0 min-h-10 px-2.5 rounded-xl bg-white border border-[#D8D2C5] text-xs font-bold text-[#163020]"
                              />
                              <select
                                value={editForm.minOrderUnit}
                                onChange={(e) =>
                                  handleEditMinUnitChange(e.target.value)
                                }
                                className="w-20 min-h-10 px-1.5 rounded-xl bg-white border border-[#D8D2C5] text-[11px] font-bold text-[#163020]"
                              >
                                {UNIT_LIST.map((u) => (
                                  <option key={u.id} value={u.id}>
                                    {uMap[u.id].short}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>
                        </div>

                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingCropId(null)}
                            className="min-h-9 px-3 rounded-xl bg-white border border-[#D8D2C5] text-xs font-bold text-[#526056] cursor-pointer"
                          >
                            {L.cancel}
                          </button>
                          <button
                            type="button"
                            disabled={savingEdit}
                            onClick={() => handleSaveInlineEdit(c)}
                            className="min-h-9 px-4 rounded-xl bg-[#163020] hover:bg-emerald-950 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                          >
                            {savingEdit ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Save className="w-3.5 h-3.5" />
                            )}
                            {L.saveChanges}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </section>
      )}

      {/* ==================== TAB 3: INCOMING ORDERS ==================== */}
      {isFarmProfileReady && activeTab === 'orders' && (
        <section className="bg-white rounded-3xl border border-[#E8E3DA] p-5 sm:p-6 shadow-xs space-y-3">
          {incomingOrders.length === 0 ? (
            <p className="text-sm text-[#526056] text-center py-8">
              {L.noOrders}
            </p>
          ) : (
            incomingOrders.map((o) => {
              const isCancelled = o.order_status === 'Cancelled'
              return (
                <div
                  key={o.id}
                  className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-[#FAF8F5] border border-[#E8E3DA]"
                >
                  <div className="space-y-0.5">
                    <div className="font-bold text-[#163020] text-sm flex flex-wrap items-center gap-2">
                      <span>
                        {o.crop_name} — {formatWeightLocal(o.quantity_kg, uMap)}{' '}
                        <span className="text-[#D96B27]">
                          (₹{o.total_price})
                        </span>
                      </span>
                      {isCancelled && (
                        <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[11px] font-extrabold">
                          Cancelled
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-[#526056]">
                      <strong className="text-[#163020]">
                        {o.consumer_name}
                      </strong>{' '}
                      ({o.consumer_phone}) •{' '}
                      {o.fulfillment_type || 'Scheduled Delivery'}
                    </div>
                    <div className="text-xs text-[#526056]">
                      {o.delivery_address} • {o.payment_mode}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {o.consumer_phone && (
                      <a
                        href={`https://wa.me/91${cleanPhone(o.consumer_phone)}?text=${encodeURIComponent(
                          `Hello ${o.consumer_name}! Update from Agro Setu: Your order for ${o.crop_name} (${formatWeightLocal(o.quantity_kg, uMap)}) is currently "${o.order_status}".`
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                        className="min-h-10 px-3.5 rounded-xl bg-[#163020] hover:bg-emerald-950 text-white text-xs font-bold flex items-center gap-1.5"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        {L.whatsapp}
                      </a>
                    )}

                    {!isCancelled && (
                      <select
                        disabled={updatingOrderId === o.id}
                        value={o.order_status}
                        onChange={(e) =>
                          handleUpdateOrderStatus(o.id, e.target.value)
                        }
                        className="min-h-10 px-3 rounded-xl border border-[#D8D2C5] bg-white text-xs font-bold text-[#163020] disabled:opacity-60"
                      >
                        {ORDER_STEPS.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>
              )
            })
          )}
        </section>
      )}

      {/* ==================== TAB 4: INCOMING BULK BIDS ==================== */}
      {isFarmProfileReady && activeTab === 'bids' && (
        <section className="bg-white rounded-3xl border border-[#E8E3DA] p-5 sm:p-6 shadow-xs space-y-3">
          {loadingOffers ? (
            <div className="py-8 flex justify-center">
              <Loader2 className="w-5 h-5 animate-spin text-[#526056]" />
            </div>
          ) : bulkOffers.length === 0 ? (
            <p className="text-sm text-[#526056] text-center py-8">{L.noBids}</p>
          ) : (
            bulkOffers.map((offer) => {
              const isCountering = counteringId === offer.id
              const busy = updatingOfferId === offer.id
              const locked =
                offer.status === 'Ordered' || offer.status === 'Cancelled'
              const bidTiers = getPriceTiers(offer.offered_price_per_kg)
              const counterPreviewKg =
                Number(counterPrice) > 0
                  ? priceToPerKg(counterPrice, counterUnit)
                  : 0

              return (
                <div
                  key={offer.id}
                  className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#E8E3DA] space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-[#163020]">
                          {offer.crop_name} —{' '}
                          {formatWeightLocal(offer.quantity_kg, uMap)}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                            OFFER_BADGE[offer.status] ||
                            'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {offer.status}
                        </span>
                      </div>
                      <div className="text-xs font-bold text-[#1E3A5F]">
                        ₹{bidTiers.kg}/{uMap.kg.short} • ₹{bidTiers.man}/
                        {uMap.man.short} • ₹{bidTiers.quintal}/
                        {uMap.quintal.short}
                      </div>
                      <div className="text-xs text-[#526056]">
                        <strong className="text-[#163020]">
                          {offer.buyer_name}
                        </strong>
                        {offer.buyer_business ? ` (${offer.buyer_business})` : ''}
                        {offer.buyer_phone ? ` • ${offer.buyer_phone}` : ''}
                      </div>
                      <div className="text-xs font-extrabold text-[#163020]">
                        Total: ₹
                        {Math.round(
                          Number(offer.quantity_kg) *
                            Number(offer.offered_price_per_kg)
                        )}
                      </div>
                      {offer.buyer_note && (
                        <p className="text-xs text-[#526056] italic">
                          &quot;{offer.buyer_note}&quot;
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {offer.buyer_phone && (
                        <a
                          href={`https://wa.me/91${cleanPhone(offer.buyer_phone)}?text=${encodeURIComponent(
                            `Namaste ${offer.buyer_name}! Regarding your Agro Setu bulk offer for ${offer.crop_name} (${formatWeightLocal(offer.quantity_kg, uMap)} @ ₹${bidTiers.man}/Man).`
                          )}`}
                          target="_blank"
                          rel="noreferrer"
                          className="min-h-9 px-3 rounded-xl bg-[#163020] text-white text-xs font-bold flex items-center gap-1"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          {L.whatsapp}
                        </a>
                      )}

                      {!locked && (
                        <>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleOfferDecision(offer, 'Accepted')}
                            className="min-h-9 px-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center gap-1 cursor-pointer disabled:opacity-60"
                          >
                            <Check className="w-3.5 h-3.5" />
                            {L.accept}
                          </button>

                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => {
                              setCounteringId(isCountering ? null : offer.id)
                              setCounterUnit('man')
                              setCounterPrice(
                                formatNum(
                                  priceFromPerKg(
                                    offer.offered_price_per_kg,
                                    'man'
                                  )
                                )
                              )
                              setCounterNote('')
                            }}
                            className="min-h-9 px-3 rounded-xl bg-white border border-[#1E3A5F] text-[#1E3A5F] text-xs font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            {L.counter}
                          </button>

                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleOfferDecision(offer, 'Declined')}
                            className="min-h-9 px-3 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-800 text-xs font-bold flex items-center gap-1 cursor-pointer disabled:opacity-60"
                          >
                            <X className="w-3.5 h-3.5" />
                            {L.decline}
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {isCountering && !locked && (
                    <div className="pt-3 border-t border-[#E8E3DA] space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={counterUnit}
                          onChange={(e) =>
                            handleCounterUnitSwitch(e.target.value)
                          }
                          className="min-h-10 px-3 rounded-xl bg-white border border-[#D8D2C5] text-xs font-bold text-[#163020]"
                        >
                          {UNIT_LIST.map((u) => (
                            <option key={u.id} value={u.id}>
                              ₹ / {uMap[u.id].short}
                            </option>
                          ))}
                        </select>
                        <input
                          type="number"
                          step="any"
                          min="0.01"
                          value={counterPrice}
                          onChange={(e) => setCounterPrice(e.target.value)}
                          className="w-36 min-h-10 px-3 rounded-xl bg-white border border-[#D8D2C5] text-xs font-bold"
                        />
                        <input
                          type="text"
                          placeholder={L.notePlaceholder}
                          value={counterNote}
                          onChange={(e) => setCounterNote(e.target.value)}
                          className="flex-1 min-w-44 min-h-10 px-3 rounded-xl bg-white border border-[#D8D2C5] text-xs"
                        />
                        <button
                          type="button"
                          disabled={busy || !counterPrice}
                          onClick={() =>
                            handleOfferDecision(
                              offer,
                              'Countered',
                              counterPrice,
                              counterNote
                            )
                          }
                          className="min-h-10 px-4 rounded-xl bg-[#1E3A5F] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                        >
                          {L.sendCounter}
                        </button>
                      </div>
                      {counterPreviewKg > 0 && (
                        <div className="text-[11px] font-bold text-[#1E3A5F]">
                          = ₹{formatNum(counterPreviewKg)}/{uMap.kg.short} • ₹
                          {formatNum(round2(counterPreviewKg * 20))}/
                          {uMap.man.short} • ₹
                          {formatNum(round2(counterPreviewKg * 100))}/
                          {uMap.quintal.short}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )
            })
          )}
        </section>
      )}
    </div>
  )
}