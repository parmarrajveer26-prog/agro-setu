import { useEffect, useRef, useState } from 'react'
import { parseVoiceCropInput } from '../utils/voiceParser'
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  CheckCircle,
  AlertTriangle,
  Sparkles,
} from 'lucide-react'

const SPEECH_LANG_MAP = {
  gu: 'gu-IN',
  hi: 'hi-IN',
  en: 'en-IN',
}

const COPY = {
  en: {
    badge: 'Bol Ke Becho • Hands-Free Voice',
    idleTitle: 'Tap & Speak Your Harvest',
    idleHint: 'Try saying: "5 Man Cotton 1400 rupees" or "20 kg Mango 120 rate"',
    listeningTitle: 'Listening... Speak Now',
    listeningSub: 'Tap again to stop. Say crop name, weight, and price.',
    startBtn: 'Speak to Fill Form',
    stopBtn: 'Stop Listening',
    heardLabel: 'Heard',
    filledOk: 'Form auto-filled! Please check the numbers below before publishing.',
    verifyWarn: 'Please verify the highlighted Price and Stock boxes below.',
    nothingFound:
      'Could not match crop or numbers. Try saying: "5 Man Cotton 1400 rupees".',
    micDenied: 'Microphone permission denied. Allow mic access in browser settings.',
    speakOn: 'Voice confirm ON',
    speakOff: 'Muted',
  },
  gu: {
    badge: 'બોલીને વેચો • હેન્ડ્સ-ફ્રી વોઇસ',
    idleTitle: 'માઇક દબાવો અને પાકની વિગત બોલો',
    idleHint: 'દા.ત. બોલો: "૫ મણ કપાસ ૧૪૦૦ ભાવ" અથવા "૨૦ કિલો કેરી ૧૨૦ રૂપિયા"',
    listeningTitle: 'સાંભળી રહ્યા છીએ... હવે બોલો',
    listeningSub: 'બંધ કરવા ફરી દબાવો. પાકનું નામ, વજન અને ભાવ બોલો.',
    startBtn: 'બોલીને ફોર્મ ભરો',
    stopBtn: 'બંધ કરો',
    heardLabel: 'સાંભળ્યું',
    filledOk: 'ફોર્મ ઓટો-ભરાઈ ગયું! સબમિટ કરતા પહેલા નીચેના આંકડા તપાસી લો.',
    verifyWarn: 'કૃપા કરીને નીચે પીળા રંગના ભાવ અને સ્ટોકના બોક્સ તપાસી લો.',
    nothingFound:
      'પાક કે આંકડા ઓળખાયા નથી. આ રીતે બોલો: "૫ મણ કપાસ ૧૪૦૦ ભાવ".',
    micDenied: 'માઇક્રોફોનની મંજૂરી નથી. બ્રાઉઝર સેટિંગ્સમાં માઇક ચાલુ કરો.',
    speakOn: 'વોઇસ કન્ફર્મ ચાલુ',
    speakOff: 'મ્યૂટ',
  },
  hi: {
    badge: 'बोल के बेचो • हैंड्स-फ़्री वॉइस',
    idleTitle: 'माइक दबाएं और अपनी फसल बोलें',
    idleHint: 'जैसे बोलें: "5 मन कपास 1400 भाव" या "20 किलो आम 120 रुपये"',
    listeningTitle: 'सुन रहे हैं... अब बोलें',
    listeningSub: 'रोकने के लिए फिर दबाएं। फसल का नाम, वजन और भाव बोलें।',
    startBtn: 'बोलकर फ़ॉर्म भरें',
    stopBtn: 'रोकें',
    heardLabel: 'सुना गया',
    filledOk: 'फ़ॉर्म ऑटो-भर गया! डालने से पहले नीचे के नंबर जांच लें।',
    verifyWarn: 'कृपया नीचे हाइलाइट किए गए भाव और स्टॉक बॉक्स की जांच करें।',
    nothingFound:
      'फसल या नंबर समझ नहीं आए। ऐसे बोलें: "5 मन कपास 1400 भाव"।',
    micDenied: 'माइक्रोफ़ोन की अनुमति नहीं मिली। ब्राउज़र सेटिंग में माइक चालू करें।',
    speakOn: 'वॉइस कन्फ़र्म चालू',
    speakOff: 'म्यूट',
  },
}

function speakConfirmation(parsed, lang) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
  try {
    const unitName =
      parsed.unit === 'man'
        ? lang === 'gu'
          ? 'મણ'
          : lang === 'hi'
          ? 'मन'
          : 'Man'
        : parsed.unit === 'quintal'
        ? lang === 'gu'
          ? 'ક્વિન્ટલ'
          : lang === 'hi'
          ? 'क्विंटल'
          : 'Quintal'
        : lang === 'gu'
        ? 'કિલો'
        : lang === 'hi'
        ? 'किलो'
        : 'kg'

    const cropLabel =
      lang === 'gu'
        ? parsed.crop?.gu || parsed.crop?.en || ''
        : lang === 'hi'
        ? parsed.crop?.hi || parsed.crop?.en || ''
        : parsed.crop?.en || ''

    const parts = []
    if (parsed.stock) parts.push(`${parsed.stock} ${unitName}`)
    if (cropLabel) parts.push(cropLabel)
    if (parsed.price) {
      parts.push(
        lang === 'gu'
          ? `${parsed.price} રૂપિયા ભાવ`
          : lang === 'hi'
          ? `${parsed.price} रुपये भाव`
          : `at ${parsed.price} rupees per ${unitName}`
      )
    }

    if (parts.length === 0) return

    window.speechSynthesis.cancel()
    const utter = new SpeechSynthesisUtterance(parts.join(' '))
    utter.lang = SPEECH_LANG_MAP[lang] || 'en-IN'
    utter.rate = 0.96
    window.speechSynthesis.speak(utter)
  } catch {
    // Ignore speech synthesis errors on restricted mobile WebViews
  }
}

export default function VoiceCropButton({ lang = 'en', onVoiceParsed }) {
  const L = COPY[lang] || COPY.en
  const SpeechRecognitionAPI =
    typeof window !== 'undefined'
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : null

  const recognitionRef = useRef(null)
  const [listening, setListening] = useState(false)
  const [voiceFeedbackOn, setVoiceFeedbackOn] = useState(true)
  const [liveText, setLiveText] = useState('')
  const [status, setStatus] = useState(null) // { type: 'ok' | 'warn' | 'error', text: string }

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.abort()
      } catch {
        // ignore cleanup errors
      }
    }
  }, [])

  // Clean fallback: hide completely on browsers without SpeechRecognition
  if (!SpeechRecognitionAPI) return null

  const stopListening = () => {
    try {
      recognitionRef.current?.stop()
    } catch {
      // ignore stop errors
    }
    setListening(false)
  }

  const startListening = () => {
    setStatus(null)
    setLiveText('')

    try {
      const recognition = new SpeechRecognitionAPI()
      recognition.lang = SPEECH_LANG_MAP[lang] || 'en-IN'
      recognition.interimResults = true
      recognition.continuous = false
      recognition.maxAlternatives = 1

      let finalTranscript = ''

      recognition.onstart = () => {
        setListening(true)
      }

      recognition.onresult = (event) => {
        let interim = ''
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const piece = event.results[i][0]?.transcript || ''
          if (event.results[i].isFinal) {
            finalTranscript += `${piece} `
          } else {
            interim += piece
          }
        }
        setLiveText((finalTranscript + interim).trim())
      }

      recognition.onerror = (event) => {
        setListening(false)
        if (
          event.error === 'not-allowed' ||
          event.error === 'service-not-allowed'
        ) {
          setStatus({ type: 'error', text: L.micDenied })
        } else if (event.error !== 'no-speech' && event.error !== 'aborted') {
          setStatus({ type: 'error', text: L.nothingFound })
        }
      }

      recognition.onend = () => {
        setListening(false)
        const textToParse = (finalTranscript || '').trim()
        if (!textToParse) return

        const parsed = parseVoiceCropInput(textToParse)
        if (parsed.detectedCount === 0) {
          setStatus({ type: 'warn', text: L.nothingFound })
          return
        }

        onVoiceParsed?.(parsed)
        if (voiceFeedbackOn) {
          speakConfirmation(parsed, lang)
        }

        setStatus({
          type: parsed.needsVerify ? 'warn' : 'ok',
          text: parsed.needsVerify ? L.verifyWarn : L.filledOk,
        })
      }

      recognitionRef.current = recognition
      recognition.start()
    } catch {
      setListening(false)
      setStatus({ type: 'error', text: L.micDenied })
    }
  }

  return (
    <div
      className={`rounded-3xl border-2 p-4 sm:p-5 transition shadow-xs space-y-3 ${
        listening
          ? 'bg-[#163020] border-[#D96B27] text-[#FAF8F5]'
          : 'bg-[#FAF8F5] border-[#D96B27]/40 text-[#163020]'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase tracking-wide ${
                listening
                  ? 'bg-[#D96B27] text-white'
                  : 'bg-[#EFECE6] text-[#D96B27]'
              }`}
            >
              <Sparkles className="w-3 h-3" />
              {L.badge}
            </span>
            <button
              type="button"
              onClick={() => setVoiceFeedbackOn((v) => !v)}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${
                listening
                  ? 'bg-white/15 text-[#FAF8F5]'
                  : 'bg-white border border-[#E8E3DA] text-[#526056]'
              }`}
              title={voiceFeedbackOn ? L.speakOn : L.speakOff}
            >
              {voiceFeedbackOn ? (
                <Volume2 className="w-3 h-3 text-[#D96B27]" />
              ) : (
                <VolumeX className="w-3 h-3" />
              )}
              {voiceFeedbackOn ? L.speakOn : L.speakOff}
            </button>
          </div>

          <div className="font-editorial text-lg sm:text-xl font-extrabold leading-snug">
            {listening ? L.listeningTitle : L.idleTitle}
          </div>
          <p
            className={`text-xs ${
              listening ? 'text-[#D8E2DC]' : 'text-[#526056]'
            }`}
          >
            {listening ? L.listeningSub : L.idleHint}
          </p>
        </div>

        <button
          type="button"
          onClick={listening ? stopListening : startListening}
          className={`min-h-13 px-5 py-3 rounded-2xl font-extrabold text-sm inline-flex items-center justify-center gap-2.5 shrink-0 transition cursor-pointer shadow-sm ${
            listening
              ? 'bg-rose-600 hover:bg-rose-700 text-white animate-pulse'
              : 'bg-[#D96B27] hover:bg-[#c25d1f] text-white'
          }`}
        >
          {listening ? (
            <>
              <MicOff className="w-5 h-5" />
              {L.stopBtn}
            </>
          ) : (
            <>
              <Mic className="w-5 h-5" />
              {L.startBtn}
            </>
          )}
        </button>
      </div>

      {/* Live Speech Transcript Box */}
      {liveText && (
        <div
          className={`px-3.5 py-2.5 rounded-xl text-xs font-bold ${
            listening
              ? 'bg-white/10 text-[#FAF8F5] border border-white/20'
              : 'bg-white text-[#163020] border border-[#E8E3DA]'
          }`}
        >
          <span className="opacity-75">{L.heardLabel}: </span>
          &quot;{liveText}&quot;
        </div>
      )}

      {/* Result / Verification Banner */}
      {status && !listening && (
        <div
          className={`px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-start gap-2 ${
            status.type === 'ok'
              ? 'bg-emerald-50 border border-emerald-200 text-emerald-900'
              : status.type === 'warn'
              ? 'bg-amber-50 border border-amber-300 text-amber-900'
              : 'bg-rose-50 border border-rose-200 text-rose-800'
          }`}
        >
          {status.type === 'ok' ? (
            <CheckCircle className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          )}
          <span>{status.text}</span>
        </div>
      )}
    </div>
  )
}