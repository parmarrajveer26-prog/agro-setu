export const CROP_CATEGORIES = [
  'All',
  'Vegetables',
  'Fruits',
  'Grains',
  'Pulses',
  'Spices',
  'Oilseeds',
  'Cash Crops',
  'Nuts & Dry Fruits',
  'Dairy',
  'Other',
]

export const LISTABLE_CATEGORIES = CROP_CATEGORIES.filter((c) => c !== 'All')

export const CATEGORY_STYLE = {
  Vegetables: { bg: 'from-[#E2ECE5] to-[#EFECE6]', emoji: '🥦' },
  Fruits: { bg: 'from-[#F6E2D9] to-[#EFECE6]', emoji: '🍎' },
  Grains: { bg: 'from-[#F4ECD8] to-[#EFECE6]', emoji: '🌾' },
  Pulses: { bg: 'from-[#EFE6D5] to-[#EFECE6]', emoji: '🫘' },
  Spices: { bg: 'from-[#F5E6D3] to-[#EFECE6]', emoji: '🌿' },
  Oilseeds: { bg: 'from-[#F5EED2] to-[#EFECE6]', emoji: '🌻' },
  'Cash Crops': { bg: 'from-[#E6ECF0] to-[#EFECE6]', emoji: '🪴' },
  'Nuts & Dry Fruits': { bg: 'from-[#EFE1D4] to-[#EFECE6]', emoji: '🥜' },
  Dairy: { bg: 'from-[#F2EFE9] to-[#E8E3DA]', emoji: '🥛' },
  Other: { bg: 'from-[#E8ECE8] to-[#EFECE6]', emoji: '🧺' },
}

export const CROP_CATALOG = [
  // ================= VEGETABLES =================
  { en: 'Tomato', gu: 'ટામેટા', hi: 'टमाटर', category: 'Vegetables', defaultUnit: 'kg', aliases: 'tameta tamatar' },
  { en: 'Potato', gu: 'બટાકા', hi: 'आलू', category: 'Vegetables', defaultUnit: 'kg', aliases: 'bataka bateta aloo' },
  { en: 'Onion', gu: 'ડુંગળી', hi: 'प्याज़', category: 'Vegetables', defaultUnit: 'kg', aliases: 'dungli kanda pyaz' },
  { en: 'Garlic', gu: 'લસણ', hi: 'लहसुन', category: 'Vegetables', defaultUnit: 'kg', aliases: 'lasan lahsun' },
  { en: 'Green Chilli', gu: 'લીલું મરચું', hi: 'हरी मिर्च', category: 'Vegetables', defaultUnit: 'kg', aliases: 'marcha mirchi pepper' },
  { en: 'Bell Pepper (Capsicum)', gu: 'કેપ્સિકમ', hi: 'शिमला मिर्च', category: 'Vegetables', defaultUnit: 'kg', aliases: 'shimla mirch sweet pepper' },
  { en: 'Okra (Bhindi)', gu: 'ભીંડા', hi: 'भिंडी', category: 'Vegetables', defaultUnit: 'kg', aliases: 'ladyfinger bhinda' },
  { en: 'Brinjal (Eggplant)', gu: 'રીંગણ', hi: 'बैंगन', category: 'Vegetables', defaultUnit: 'kg', aliases: 'aubergine ringan baingan' },
  { en: 'Cauliflower', gu: 'ફ્લાવર', hi: 'फूलगोभी', category: 'Vegetables', defaultUnit: 'kg', aliases: 'gobhi gobi' },
  { en: 'Cabbage', gu: 'કોબીજ', hi: 'पत्तागोभी', category: 'Vegetables', defaultUnit: 'kg', aliases: 'kobij pattagobhi' },
  { en: 'Broccoli', gu: 'બ્રોકોલી', hi: 'ब्रोकली', category: 'Vegetables', defaultUnit: 'kg', aliases: 'green cauliflower' },
  { en: 'Bottle Gourd (Dudhi)', gu: 'દૂધી', hi: 'लौकी', category: 'Vegetables', defaultUnit: 'kg', aliases: 'lauki ghiya calabash' },
  { en: 'Bitter Gourd (Karela)', gu: 'કારેલા', hi: 'करेला', category: 'Vegetables', defaultUnit: 'kg', aliases: 'bitter melon' },
  { en: 'Ridge Gourd (Turiya)', gu: 'તુરિયા', hi: 'तुरई', category: 'Vegetables', defaultUnit: 'kg', aliases: 'turai luffa' },
  { en: 'Cluster Beans (Guvar)', gu: 'ગુવાર', hi: 'ग्वार फली', category: 'Vegetables', defaultUnit: 'kg', aliases: 'gwar' },
  { en: 'French Beans (Green Beans)', gu: 'ફણસી', hi: 'फ्रेंच बीन्स', category: 'Vegetables', defaultUnit: 'kg', aliases: 'fansi string beans' },
  { en: 'Drumstick (Moringa)', gu: 'સરગવો', hi: 'सहजन', category: 'Vegetables', defaultUnit: 'kg', aliases: 'sargavo sahjan' },
  { en: 'Spinach (Palak)', gu: 'પાલક', hi: 'पालक', category: 'Vegetables', defaultUnit: 'kg', aliases: 'greens' },
  { en: 'Lettuce', gu: 'લેટ્યુસ', hi: 'सलाद पत्ता', category: 'Vegetables', defaultUnit: 'kg', aliases: 'salad greens' },
  { en: 'Kale', gu: 'કેલ', hi: 'केल पत्ता', category: 'Vegetables', defaultUnit: 'kg', aliases: 'leafy greens' },
  { en: 'Fenugreek Leaves (Methi)', gu: 'મેથીની ભાજી', hi: 'मेथी पत्ता', category: 'Vegetables', defaultUnit: 'kg', aliases: 'methi' },
  { en: 'Coriander (Cilantro)', gu: 'લીલા ધાણા', hi: 'हरा धनिया', category: 'Vegetables', defaultUnit: 'kg', aliases: 'kothmir dhania' },
  { en: 'Ginger', gu: 'આદુ', hi: 'अदरक', category: 'Vegetables', defaultUnit: 'kg', aliases: 'adu adrak' },
  { en: 'Carrot', gu: 'ગાજર', hi: 'गाजर', category: 'Vegetables', defaultUnit: 'kg', aliases: 'gajar' },
  { en: 'Radish (Mulo)', gu: 'મૂળા', hi: 'मूली', category: 'Vegetables', defaultUnit: 'kg', aliases: 'mula mooli' },
  { en: 'Beetroot', gu: 'બીટ', hi: 'चुकंदर', category: 'Vegetables', defaultUnit: 'kg', aliases: 'beet chukandar' },
  { en: 'Cucumber', gu: 'કાકડી', hi: 'खीरा', category: 'Vegetables', defaultUnit: 'kg', aliases: 'kakdi kheera' },
  { en: 'Zucchini (Courgette)', gu: 'ઝુકીની', hi: 'ज़ुकीनी', category: 'Vegetables', defaultUnit: 'kg', aliases: 'squash' },
  { en: 'Pumpkin', gu: 'કોળું', hi: 'कद्दू', category: 'Vegetables', defaultUnit: 'kg', aliases: 'kolu kaddu squash' },
  { en: 'Green Peas', gu: 'લીલા વટાણા', hi: 'हरी मटर', category: 'Vegetables', defaultUnit: 'kg', aliases: 'vatana matar' },
  { en: 'Sweet Corn', gu: 'મીઠી મકાઈ', hi: 'स्वीट कॉर्न', category: 'Vegetables', defaultUnit: 'kg', aliases: 'bhutta makai' },
  { en: 'Sweet Potato', gu: 'શક્કરિયા', hi: 'शकरकंद', category: 'Vegetables', defaultUnit: 'kg', aliases: 'sakkariya yam' },
  { en: 'Mushroom', gu: 'મશરૂમ', hi: 'मशरूम', category: 'Vegetables', defaultUnit: 'kg', aliases: 'button oyster' },
  { en: 'Lemon / Lime', gu: 'લીંબુ', hi: 'नींबू', category: 'Vegetables', defaultUnit: 'kg', aliases: 'limbu nimbu citrus' },

  // ================= FRUITS =================
  { en: 'Mango (Kesar / Alphonso)', gu: 'કેરી (કેસર)', hi: 'आम (केसर)', category: 'Fruits', defaultUnit: 'kg', aliases: 'keri aam' },
  { en: 'Banana', gu: 'કેળા', hi: 'केला', category: 'Fruits', defaultUnit: 'kg', aliases: 'kela plantain' },
  { en: 'Apple', gu: 'સફરજન', hi: 'सेब', category: 'Fruits', defaultUnit: 'kg', aliases: 'safarjan seb' },
  { en: 'Orange', gu: 'સંતરા', hi: 'संतरा', category: 'Fruits', defaultUnit: 'kg', aliases: 'santara citrus mandarin' },
  { en: 'Sweet Lime (Mosambi)', gu: 'મોસંબી', hi: 'मौसंबी', category: 'Fruits', defaultUnit: 'kg', aliases: 'mosambi' },
  { en: 'Grapes', gu: 'દ્રાક્ષ', hi: 'अंगूर', category: 'Fruits', defaultUnit: 'kg', aliases: 'draksh angoor' },
  { en: 'Guava (Jamfal)', gu: 'જામફળ', hi: 'अमरूद', category: 'Fruits', defaultUnit: 'kg', aliases: 'jamfal amrood' },
  { en: 'Papaya', gu: 'પપૈયું', hi: 'पपीता', category: 'Fruits', defaultUnit: 'kg', aliases: 'papaiyu papita' },
  { en: 'Pomegranate (Dadam)', gu: 'દાડમ', hi: 'अनार', category: 'Fruits', defaultUnit: 'kg', aliases: 'dadam anar' },
  { en: 'Custard Apple (Sitafal)', gu: 'સીતાફળ', hi: 'सीताफल', category: 'Fruits', defaultUnit: 'kg', aliases: 'sitafal sugar apple' },
  { en: 'Sapota (Chikoo)', gu: 'ચીકુ', hi: 'चीकू', category: 'Fruits', defaultUnit: 'kg', aliases: 'chiku sapodilla' },
  { en: 'Java Plum (Jambu)', gu: 'જાંબુ', hi: 'जामुन', category: 'Fruits', defaultUnit: 'kg', aliases: 'jambu jamun' },
  { en: 'Watermelon', gu: 'તરબૂચ', hi: 'तरबूज', category: 'Fruits', defaultUnit: 'kg', aliases: 'tarbuch tarbooj' },
  { en: 'Muskmelon (Cantaloupe)', gu: 'શક્કરટેટી', hi: 'खरबूजा', category: 'Fruits', defaultUnit: 'kg', aliases: 'sakkarteti kharbuja melon' },
  { en: 'Avocado', gu: 'એવોકાડો', hi: 'एवोकाडो', category: 'Fruits', defaultUnit: 'kg', aliases: 'butter fruit' },
  { en: 'Strawberry', gu: 'સ્ટ્રોબેરી', hi: 'स्ट्रॉबेरी', category: 'Fruits', defaultUnit: 'kg', aliases: 'berry berries' },
  { en: 'Blueberry', gu: 'બ્લુબેરી', hi: 'ब्लूबेरी', category: 'Fruits', defaultUnit: 'kg', aliases: 'berry berries' },
  { en: 'Pineapple', gu: 'અનાનસ', hi: 'अनानास', category: 'Fruits', defaultUnit: 'kg', aliases: 'ananas' },
  { en: 'Kiwi', gu: 'કીવી', hi: 'कीवी', category: 'Fruits', defaultUnit: 'kg', aliases: 'kiwifruit' },
  { en: 'Peach', gu: 'પીચ', hi: 'आड़ू', category: 'Fruits', defaultUnit: 'kg', aliases: 'aadu stone fruit' },
  { en: 'Pear', gu: 'નાસપતી', hi: 'नाशपाती', category: 'Fruits', defaultUnit: 'kg', aliases: 'nashpati' },
  { en: 'Cherry', gu: 'ચેરી', hi: 'चेरी', category: 'Fruits', defaultUnit: 'kg', aliases: 'cherries' },
  { en: 'Fig (Anjeer)', gu: 'અંજીર', hi: 'अंजीर', category: 'Fruits', defaultUnit: 'kg', aliases: 'anjir' },
  { en: 'Date Palm (Kharek / Dates)', gu: 'ખારેક / ખજૂર', hi: 'खजूर', category: 'Fruits', defaultUnit: 'kg', aliases: 'khajur kharek' },
  { en: 'Dragon Fruit (Kamalam)', gu: 'કમલમ (ડ્રેગન ફ્રૂટ)', hi: 'ड्रैगन फ्रूट', category: 'Fruits', defaultUnit: 'kg', aliases: 'pitaya kamalam' },
  { en: 'Amla (Indian Gooseberry)', gu: 'આમળા', hi: 'आंवला', category: 'Fruits', defaultUnit: 'kg', aliases: 'amla' },
  { en: 'Ber (Jujube)', gu: 'બોર', hi: 'बेर', category: 'Fruits', defaultUnit: 'kg', aliases: 'bor' },
  { en: 'Coconut (Tender / Green)', gu: 'નાળિયેર', hi: 'नारियल', category: 'Fruits', defaultUnit: 'kg', aliases: 'naliyer nariyal' },

  // ================= GRAINS =================
  { en: 'Wheat', gu: 'ઘઉં', hi: 'गेहूँ', category: 'Grains', defaultUnit: 'man', aliases: 'ghau gehu lokvan sharbati' },
  { en: 'Rice (Paddy / Basmati)', gu: 'ચોખા / ડાંગર', hi: 'चावल / धान', category: 'Grains', defaultUnit: 'man', aliases: 'chokha dhan chawal' },
  { en: 'Pearl Millet (Bajra)', gu: 'બાજરી', hi: 'बाजरा', category: 'Grains', defaultUnit: 'man', aliases: 'bajri millet' },
  { en: 'Sorghum (Jowar)', gu: 'જુવાર', hi: 'ज्वार', category: 'Grains', defaultUnit: 'man', aliases: 'juvar jowar millet' },
  { en: 'Maize (Corn Grain)', gu: 'મકાઈ', hi: 'मक्का', category: 'Grains', defaultUnit: 'quintal', aliases: 'makai makka corn' },
  { en: 'Barley (Jau)', gu: 'જવ', hi: 'जौ', category: 'Grains', defaultUnit: 'man', aliases: 'jav jau' },
  { en: 'Oats', gu: 'ઓટ્સ', hi: 'जई / ओट्स', category: 'Grains', defaultUnit: 'quintal', aliases: 'jai' },
  { en: 'Quinoa', gu: 'ક્વિનોઆ', hi: 'क्विनोआ', category: 'Grains', defaultUnit: 'kg', aliases: 'supergrain' },
  { en: 'Ragi (Finger Millet)', gu: 'નાગલી / રાગી', hi: 'रागी', category: 'Grains', defaultUnit: 'kg', aliases: 'nagli' },

  // ================= PULSES =================
  { en: 'Chickpea (Desi Chana)', gu: 'દેશી ચણા', hi: 'देसी चना', category: 'Pulses', defaultUnit: 'man', aliases: 'gram chana garbanzo' },
  { en: 'Kabuli Chana (White Chickpea)', gu: 'કાબુલી ચણા', hi: 'काबुली चना', category: 'Pulses', defaultUnit: 'man', aliases: 'garbanzo beans' },
  { en: 'Green Gram (Moong)', gu: 'મગ', hi: 'मूंग', category: 'Pulses', defaultUnit: 'man', aliases: 'mag mung bean' },
  { en: 'Pigeon Pea (Tuvar / Arhar)', gu: 'તુવેર', hi: 'तुवर / अरहर', category: 'Pulses', defaultUnit: 'man', aliases: 'toor dal' },
  { en: 'Black Gram (Urad)', gu: 'અડદ', hi: 'उड़द', category: 'Pulses', defaultUnit: 'man', aliases: 'adad urad' },
  { en: 'Red Lentil (Masoor)', gu: 'મસૂર', hi: 'मसूर दाल', category: 'Pulses', defaultUnit: 'man', aliases: 'lentils' },
  { en: 'Kidney Beans (Rajma)', gu: 'રાજમા', hi: 'राजमा', category: 'Pulses', defaultUnit: 'man', aliases: 'red beans' },
  { en: 'Black Beans', gu: 'કાળા બીન્સ', hi: 'ब्लैक बीन्स', category: 'Pulses', defaultUnit: 'man', aliases: 'frijoles' },
  { en: 'Moth Bean (Math)', gu: 'મઠ', hi: 'मोठ', category: 'Pulses', defaultUnit: 'kg', aliases: 'math' },
  { en: 'Cowpea (Choli / Black-Eyed Pea)', gu: 'ચોળી', hi: 'लोबिया', category: 'Pulses', defaultUnit: 'kg', aliases: 'lobiya' },

  // ================= SPICES =================
  { en: 'Cumin Seeds (Jeera)', gu: 'જીરું', hi: 'जीरा', category: 'Spices', defaultUnit: 'man', aliases: 'jiru jeera' },
  { en: 'Nigella Seeds (Kalonji)', gu: 'કલોંજી', hi: 'कलौंजी', category: 'Spices', defaultUnit: 'man', aliases: 'black seed' },
  { en: 'Dry Red Chilli', gu: 'સૂકું લાલ મરચું', hi: 'सूखी लाल मिर्च', category: 'Spices', defaultUnit: 'man', aliases: 'lal mirch kankanpur guntur' },
  { en: 'Coriander Seeds (Dhana)', gu: 'ધાણા', hi: 'साबुत धनिया', category: 'Spices', defaultUnit: 'man', aliases: 'dhana dhania' },
  { en: 'Fennel Seeds (Variyali)', gu: 'વરિયાળી', hi: 'सौंफ', category: 'Spices', defaultUnit: 'man', aliases: 'saunf variyali' },
  { en: 'Fenugreek Seeds (Methi)', gu: 'મેથી દાણા', hi: 'मेथी दाना', category: 'Spices', defaultUnit: 'man', aliases: 'methi' },
  { en: 'Carom Seeds (Ajwain)', gu: 'અજમો', hi: 'अजवाइन', category: 'Spices', defaultUnit: 'man', aliases: 'ajmo' },
  { en: 'Turmeric (Haldi)', gu: 'હળદર', hi: 'हल्दी', category: 'Spices', defaultUnit: 'kg', aliases: 'haldar haldi' },
  { en: 'Black Pepper', gu: 'કાળા મરી', hi: 'काली मिर्च', category: 'Spices', defaultUnit: 'kg', aliases: 'mari kali mirch' },
  { en: 'Cardamom (Elaichi)', gu: 'એલચી', hi: 'इलायची', category: 'Spices', defaultUnit: 'kg', aliases: 'elchi' },
  { en: 'Cloves (Laving)', gu: 'લવિંગ', hi: 'लौंग', category: 'Spices', defaultUnit: 'kg', aliases: 'laung' },
  { en: 'Cinnamon (Taj)', gu: 'તજ', hi: 'दालचीनी', category: 'Spices', defaultUnit: 'kg', aliases: 'dalchini' },
  { en: 'Saffron (Kesar)', gu: 'કેસર', hi: 'केसर', category: 'Spices', defaultUnit: 'kg', aliases: 'zafran' },
  { en: 'Psyllium Husk (Isabgol)', gu: 'ઇસબગુલ', hi: 'ईसबगोल', category: 'Spices', defaultUnit: 'man', aliases: 'isabgul' },
  { en: 'Vanilla Beans', gu: 'વેનીલા બીન્સ', hi: 'वेनिला बीन्स', category: 'Spices', defaultUnit: 'kg', aliases: 'vanilla' },

  // ================= OILSEEDS =================
  { en: 'Groundnut (Peanut)', gu: 'મગફળી', hi: 'मूंगफली', category: 'Oilseeds', defaultUnit: 'man', aliases: 'magfali sing mungfali' },
  { en: 'White Sesame (Tal)', gu: 'સફેદ તલ', hi: 'सफेद तिल', category: 'Oilseeds', defaultUnit: 'man', aliases: 'til tal' },
  { en: 'Black Sesame', gu: 'કાળા તલ', hi: 'काला तिल', category: 'Oilseeds', defaultUnit: 'man', aliases: 'kala til' },
  { en: 'Mustard Seeds (Raydo)', gu: 'રાયડો / રાઈ', hi: 'सरसों / राई', category: 'Oilseeds', defaultUnit: 'man', aliases: 'sarson rai' },
  { en: 'Soybean', gu: 'સોયાબીન', hi: 'सोयाबीन', category: 'Oilseeds', defaultUnit: 'quintal', aliases: 'soya' },
  { en: 'Sunflower Seeds', gu: 'સૂર્યમુખી બીજ', hi: 'सूरजमुखी बीज', category: 'Oilseeds', defaultUnit: 'quintal', aliases: 'sunflower' },
  { en: 'Flaxseed (Alsi)', gu: 'અળસી', hi: 'अलसी', category: 'Oilseeds', defaultUnit: 'kg', aliases: 'alsi linseed' },
  { en: 'Olives', gu: 'ઓલિવ', hi: 'जैतून', category: 'Oilseeds', defaultUnit: 'kg', aliases: 'jaitun olive' },

  // ================= CASH CROPS =================
  { en: 'Cotton (Kapas)', gu: 'કપાસ', hi: 'कपास', category: 'Cash Crops', defaultUnit: 'man', aliases: 'kapas kapaas raw cotton' },
  { en: 'Sugarcane', gu: 'શેરડી', hi: 'गन्ना', category: 'Cash Crops', defaultUnit: 'quintal', aliases: 'sherdi ganna' },
  { en: 'Castor Seeds (Eranda)', gu: 'એરંડા', hi: 'अरंडी', category: 'Cash Crops', defaultUnit: 'man', aliases: 'eranda arandi' },
  { en: 'Guar Seeds', gu: 'ગુવાર બીજ', hi: 'ग्वार बीज', category: 'Cash Crops', defaultUnit: 'man', aliases: 'cluster bean seed' },
  { en: 'Coffee Beans', gu: 'કોફી બીન્સ', hi: 'कॉफ़ी बीन्स', category: 'Cash Crops', defaultUnit: 'kg', aliases: 'arabica robusta' },
  { en: 'Cocoa Beans', gu: 'કોકો બીન્સ', hi: 'कोको बीन्स', category: 'Cash Crops', defaultUnit: 'kg', aliases: 'cacao chocolate' },
  { en: 'Tea Leaves', gu: 'ચાના પાન', hi: 'चाय की पत्ती', category: 'Cash Crops', defaultUnit: 'kg', aliases: 'chai green tea' },
  { en: 'Tobacco', gu: 'તમાકુ', hi: 'तंबाकू', category: 'Cash Crops', defaultUnit: 'man', aliases: 'tamaku' },
  { en: 'Jute / Natural Fiber', gu: 'શણ', hi: 'जूट / पटसन', category: 'Cash Crops', defaultUnit: 'quintal', aliases: 'hemp fiber' },

  // ================= NUTS & DRY FRUITS =================
  { en: 'Almonds (Badam)', gu: 'બદામ', hi: 'बादाम', category: 'Nuts & Dry Fruits', defaultUnit: 'kg', aliases: 'badam' },
  { en: 'Cashews (Kaju)', gu: 'કાજુ', hi: 'काजू', category: 'Nuts & Dry Fruits', defaultUnit: 'kg', aliases: 'kaju' },
  { en: 'Walnuts (Akhrot)', gu: 'અખરોટ', hi: 'अखरोट', category: 'Nuts & Dry Fruits', defaultUnit: 'kg', aliases: 'akhrot' },
  { en: 'Pistachios (Pista)', gu: 'પિસ્તા', hi: 'पिस्ता', category: 'Nuts & Dry Fruits', defaultUnit: 'kg', aliases: 'pista' },
  { en: 'Raisins (Kishmish)', gu: 'કિસમિસ / સૂકી દ્રાક્ષ', hi: 'किशमिश', category: 'Nuts & Dry Fruits', defaultUnit: 'kg', aliases: 'kismis' },
  { en: 'Hazelnuts', gu: 'હેઝલનટ', hi: 'हेज़लनट', category: 'Nuts & Dry Fruits', defaultUnit: 'kg', aliases: 'filbert' },

  // ================= DAIRY & FARM PRODUCTS =================
  { en: 'Desi Gir Cow Ghee', gu: 'દેશી ગીર ગાયનું ઘી', hi: 'देसी गिर गाय का घी', category: 'Dairy', defaultUnit: 'kg', aliases: 'a2 ghee clarified butter' },
  { en: 'Fresh Farm Milk', gu: 'તાજું દૂધ', hi: 'ताज़ा दूध', category: 'Dairy', defaultUnit: 'kg', aliases: 'doodh dudh' },
  { en: 'Fresh Buttermilk (Chhas)', gu: 'તાજી છાશ', hi: 'ताज़ी छाछ', category: 'Dairy', defaultUnit: 'kg', aliases: 'chhas chaas' },
  { en: 'Fresh Paneer / Farm Cheese', gu: 'તાજું પનીર', hi: 'ताज़ा पनीर / चीज़', category: 'Dairy', defaultUnit: 'kg', aliases: 'cheese cottage' },
  { en: 'Desi Jaggery (Gor)', gu: 'દેશી ગોળ', hi: 'देसी गुड़', category: 'Dairy', defaultUnit: 'kg', aliases: 'gor gud' },
  { en: 'Raw Farm Honey', gu: 'શુદ્ધ મધ', hi: 'शुद्ध शहद', category: 'Dairy', defaultUnit: 'kg', aliases: 'madh shahad' },
  { en: 'Cold-Pressed Farm Oil', gu: 'ઘાણીનું શુદ્ધ તેલ', hi: 'कच्ची घानी तेल', category: 'Dairy', defaultUnit: 'kg', aliases: 'groundnut olive mustard oil' },
  { en: 'Pure Maple Syrup', gu: 'મેપલ સીરપ', hi: 'मेपल सिरप', category: 'Dairy', defaultUnit: 'kg', aliases: 'syrup' },

  // ================= OTHER (FLOWERS, HERBS, FODDER) =================
  { en: 'Marigold Flowers', gu: 'ગલગોટા ફૂલ', hi: 'गेंदा फूल', category: 'Other', defaultUnit: 'kg', aliases: 'genda galgota' },
  { en: 'Rose Flowers', gu: 'ગુલાબ ફૂલ', hi: 'गुलाब फूल', category: 'Other', defaultUnit: 'kg', aliases: 'gulab' },
  { en: 'Aloe Vera Leaves', gu: 'કુંવારપાઠું (એલોવેરા)', hi: 'एलोवेरा', category: 'Other', defaultUnit: 'kg', aliases: 'kuvarpathu' },
  { en: 'Fresh Basil / Tulsi', gu: 'તુલસી / બેસિલ', hi: 'तुलसी / बेसिल', category: 'Other', defaultUnit: 'kg', aliases: 'herb' },
  { en: 'Fresh Mint (Pudina)', gu: 'ફુદીનો', hi: 'पुदीना', category: 'Other', defaultUnit: 'kg', aliases: 'fudino pudina herb' },
  { en: 'Dry Coconut (Copra)', gu: 'સૂકું કોપરું', hi: 'सूखा नारियल (खोपरा)', category: 'Other', defaultUnit: 'kg', aliases: 'kopru khopra' },
  { en: 'Green Fodder / Hay', gu: 'લીલો ઘાસચારો', hi: 'हरा चारा / सूखा चारा', category: 'Other', defaultUnit: 'quintal', aliases: 'grass livestock feed' },
]

export function getCatalogDisplayName(item, lang = 'en') {
  if (lang === 'gu' && item.gu) return `${item.gu} (${item.en})`
  if (lang === 'hi' && item.hi) return `${item.hi} (${item.en})`
  return item.en
}

export function searchCropCatalog(query = '', limit = 12) {
  const q = String(query).trim().toLowerCase()
  if (!q) return CROP_CATALOG.slice(0, limit)
  return CROP_CATALOG.filter(
    (item) =>
      item.en.toLowerCase().includes(q) ||
      item.gu.toLowerCase().includes(q) ||
      item.hi.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      (item.aliases || '').toLowerCase().includes(q)
  ).slice(0, limit)
}