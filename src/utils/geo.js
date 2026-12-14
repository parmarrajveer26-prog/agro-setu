// Cleanly strips trailing suffixes like " Taluka" or " District" for tidy fields
function cleanRegion(str = '') {
  return String(str)
    .replace(/\s+(Taluka|Tehsil|Tahsil|Subdistrict|District)$/i, '')
    .trim()
}

export function cleanPhone(raw = '') {
  return String(raw).replace(/\D/g, '').slice(-10)
}

export function isValidPhone(raw = '') {
  return /^\d{10}$/.test(cleanPhone(raw))
}

export async function reverseGeocode(lat, lon) {
  const res = await fetch(
    `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
      lat
    )}&lon=${encodeURIComponent(lon)}&addressdetails=1&accept-language=en`
  )

  if (!res.ok) {
    throw new Error('Could not look up address from GPS coordinates.')
  }

  const data = await res.json()
  const a = data?.address || {}

  const village = cleanRegion(
    a.village ||
      a.hamlet ||
      a.suburb ||
      a.neighbourhood ||
      a.town ||
      a.city ||
      ''
  )

  const taluka = cleanRegion(
    a.county ||
      a.city_district ||
      a.municipality ||
      a.town ||
      a.city ||
      village
  )

  const district = cleanRegion(
    a.state_district || a.district || a.city || a.county || taluka
  )

  const state = cleanRegion(a.state || '')
  const postcode = (a.postcode || '').trim()

  const labelParts = [village || taluka, district].filter(Boolean)
  const uniqueLabelParts = [...new Set(labelParts)]
  const label =
    uniqueLabelParts.join(', ') ||
    (data.display_name ? data.display_name.split(',').slice(0, 2).join(', ') : 'Live GPS Location')

  const addressParts = [
    a.road || a.residential || '',
    village,
    taluka && taluka !== village ? taluka : '',
    district && district !== taluka ? district : '',
    state,
    postcode,
  ].filter(Boolean)

  const fullAddress =
    addressParts.join(', ') || data.display_name || `${lat.toFixed(5)}, ${lon.toFixed(5)}`

  return {
    lat: Number(lat.toFixed(5)),
    lon: Number(lon.toFixed(5)),
    village: village || taluka || district || '',
    taluka: taluka || village || district || '',
    district: district || taluka || '',
    state,
    postcode,
    label,
    fullAddress,
  }
}

export function detectGpsLocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('GPS is not supported on this browser or device.'))
      return
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude
        const lon = pos.coords.longitude
        try {
          const details = await reverseGeocode(lat, lon)
          resolve(details)
        } catch {
          resolve({
            lat: Number(lat.toFixed(5)),
            lon: Number(lon.toFixed(5)),
            village: '',
            taluka: '',
            district: '',
            state: '',
            postcode: '',
            label: `GPS (${lat.toFixed(3)}, ${lon.toFixed(3)})`,
            fullAddress: `${lat.toFixed(5)}, ${lon.toFixed(5)}`,
            lookupFailed: true,
          })
        }
      },
      (err) => {
        if (err.code === 1) {
          reject(new Error('Location permission denied. Please allow GPS access.'))
        } else {
          reject(new Error('Unable to fetch GPS signal right now. Try again.'))
        }
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 }
    )
  })
}