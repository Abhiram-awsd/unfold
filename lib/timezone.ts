/**
 * Best-effort IANA time zone for a free-text location such as "Hyderabad, India" or "Austin, TX".
 * Cities are checked first (for countries with several zones), then countries with a single zone.
 * Returns null when unsure: a template then hides the clock rather than show a wrong time.
 */

const CITIES: Record<string, string> = {
  // United States
  "new york": "America/New_York", nyc: "America/New_York", brooklyn: "America/New_York", boston: "America/New_York",
  "washington dc": "America/New_York", "washington, dc": "America/New_York", philadelphia: "America/New_York", miami: "America/New_York", atlanta: "America/New_York",
  pittsburgh: "America/New_York", charlotte: "America/New_York", orlando: "America/New_York", raleigh: "America/New_York",
  detroit: "America/Detroit", chicago: "America/Chicago", austin: "America/Chicago", dallas: "America/Chicago",
  houston: "America/Chicago", "san antonio": "America/Chicago", minneapolis: "America/Chicago", nashville: "America/Chicago",
  "kansas city": "America/Chicago", "st. louis": "America/Chicago", "new orleans": "America/Chicago", madison: "America/Chicago",
  denver: "America/Denver", boulder: "America/Denver", "salt lake": "America/Denver", phoenix: "America/Phoenix",
  "los angeles": "America/Los_Angeles", "san francisco": "America/Los_Angeles", "bay area": "America/Los_Angeles",
  "san jose": "America/Los_Angeles", "san diego": "America/Los_Angeles", seattle: "America/Los_Angeles",
  portland: "America/Los_Angeles", oakland: "America/Los_Angeles", "palo alto": "America/Los_Angeles",
  "mountain view": "America/Los_Angeles", "las vegas": "America/Los_Angeles", sacramento: "America/Los_Angeles",
  anchorage: "America/Anchorage", honolulu: "Pacific/Honolulu",
  // Canada
  toronto: "America/Toronto", ottawa: "America/Toronto", montreal: "America/Toronto", waterloo: "America/Toronto",
  vancouver: "America/Vancouver", calgary: "America/Edmonton", edmonton: "America/Edmonton",
  winnipeg: "America/Winnipeg", halifax: "America/Halifax",
  // Australia
  sydney: "Australia/Sydney", canberra: "Australia/Sydney", melbourne: "Australia/Melbourne", brisbane: "Australia/Brisbane",
  perth: "Australia/Perth", adelaide: "Australia/Adelaide", hobart: "Australia/Hobart", darwin: "Australia/Darwin",
  // Brazil, Mexico, Russia, Indonesia
  "são paulo": "America/Sao_Paulo", "sao paulo": "America/Sao_Paulo", rio: "America/Sao_Paulo", manaus: "America/Manaus",
  "mexico city": "America/Mexico_City", cdmx: "America/Mexico_City", guadalajara: "America/Mexico_City",
  monterrey: "America/Monterrey", tijuana: "America/Tijuana",
  moscow: "Europe/Moscow", "saint petersburg": "Europe/Moscow", "st petersburg": "Europe/Moscow", novosibirsk: "Asia/Novosibirsk",
  jakarta: "Asia/Jakarta", bandung: "Asia/Jakarta", bali: "Asia/Makassar", denpasar: "Asia/Makassar",
  // Spain's islands, Portugal's islands
  "canary": "Atlantic/Canary", "tenerife": "Atlantic/Canary", "las palmas": "Atlantic/Canary", azores: "Atlantic/Azores",
};

const US_STATES: Record<string, string> = {
  ny: "America/New_York", nj: "America/New_York", ma: "America/New_York", pa: "America/New_York", ga: "America/New_York",
  fl: "America/New_York", nc: "America/New_York", va: "America/New_York", dc: "America/New_York", md: "America/New_York",
  oh: "America/New_York", ct: "America/New_York", sc: "America/New_York", mi: "America/Detroit",
  tx: "America/Chicago", il: "America/Chicago", mn: "America/Chicago", wi: "America/Chicago", tn: "America/Chicago",
  mo: "America/Chicago", la: "America/Chicago", al: "America/Chicago", ok: "America/Chicago", ia: "America/Chicago",
  co: "America/Denver", ut: "America/Denver", nm: "America/Denver", az: "America/Phoenix",
  ca: "America/Los_Angeles", wa: "America/Los_Angeles", or: "America/Los_Angeles", nv: "America/Los_Angeles",
  ak: "America/Anchorage", hi: "Pacific/Honolulu",
};

const COUNTRIES: Record<string, string> = {
  india: "Asia/Kolkata", bharat: "Asia/Kolkata", "united kingdom": "Europe/London", uk: "Europe/London", england: "Europe/London",
  scotland: "Europe/London", wales: "Europe/London", ireland: "Europe/Dublin", germany: "Europe/Berlin", deutschland: "Europe/Berlin",
  france: "Europe/Paris", spain: "Europe/Madrid", españa: "Europe/Madrid", portugal: "Europe/Lisbon", italy: "Europe/Rome",
  italia: "Europe/Rome", netherlands: "Europe/Amsterdam", "the netherlands": "Europe/Amsterdam", belgium: "Europe/Brussels",
  switzerland: "Europe/Zurich", austria: "Europe/Vienna", sweden: "Europe/Stockholm", norway: "Europe/Oslo",
  denmark: "Europe/Copenhagen", finland: "Europe/Helsinki", poland: "Europe/Warsaw", czechia: "Europe/Prague",
  "czech republic": "Europe/Prague", hungary: "Europe/Budapest", romania: "Europe/Bucharest", greece: "Europe/Athens",
  ukraine: "Europe/Kyiv", turkey: "Europe/Istanbul", türkiye: "Europe/Istanbul", estonia: "Europe/Tallinn",
  latvia: "Europe/Riga", lithuania: "Europe/Vilnius", serbia: "Europe/Belgrade", croatia: "Europe/Zagreb",
  bulgaria: "Europe/Sofia", slovakia: "Europe/Bratislava", slovenia: "Europe/Ljubljana", iceland: "Atlantic/Reykjavik",
  israel: "Asia/Jerusalem", uae: "Asia/Dubai", "united arab emirates": "Asia/Dubai", dubai: "Asia/Dubai",
  "abu dhabi": "Asia/Dubai", "saudi arabia": "Asia/Riyadh", qatar: "Asia/Qatar", bahrain: "Asia/Bahrain",
  kuwait: "Asia/Kuwait", oman: "Asia/Muscat", egypt: "Africa/Cairo", nigeria: "Africa/Lagos", kenya: "Africa/Nairobi",
  ghana: "Africa/Accra", "south africa": "Africa/Johannesburg", morocco: "Africa/Casablanca", ethiopia: "Africa/Addis_Ababa",
  pakistan: "Asia/Karachi", bangladesh: "Asia/Dhaka", "sri lanka": "Asia/Colombo", nepal: "Asia/Kathmandu",
  china: "Asia/Shanghai", "hong kong": "Asia/Hong_Kong", taiwan: "Asia/Taipei", japan: "Asia/Tokyo", "south korea": "Asia/Seoul",
  korea: "Asia/Seoul", singapore: "Asia/Singapore", malaysia: "Asia/Kuala_Lumpur", thailand: "Asia/Bangkok",
  vietnam: "Asia/Ho_Chi_Minh", "viet nam": "Asia/Ho_Chi_Minh", philippines: "Asia/Manila", "new zealand": "Pacific/Auckland",
  argentina: "America/Argentina/Buenos_Aires", chile: "America/Santiago", colombia: "America/Bogota", peru: "America/Lima",
  uruguay: "America/Montevideo", venezuela: "America/Caracas", ecuador: "America/Guayaquil", "costa rica": "America/Costa_Rica",
  guatemala: "America/Guatemala", "puerto rico": "America/Puerto_Rico", jamaica: "America/Jamaica",
  // Cities that name their single-zone country well enough on their own
  london: "Europe/London", paris: "Europe/Paris", berlin: "Europe/Berlin", amsterdam: "Europe/Amsterdam", tokyo: "Asia/Tokyo",
  bengaluru: "Asia/Kolkata", bangalore: "Asia/Kolkata", mumbai: "Asia/Kolkata", delhi: "Asia/Kolkata", hyderabad: "Asia/Kolkata",
  chennai: "Asia/Kolkata", pune: "Asia/Kolkata", kolkata: "Asia/Kolkata", gurugram: "Asia/Kolkata", gurgaon: "Asia/Kolkata",
  noida: "Asia/Kolkata", lagos: "Africa/Lagos", nairobi: "Africa/Nairobi", seoul: "Asia/Seoul", shanghai: "Asia/Shanghai",
  beijing: "Asia/Shanghai", shenzhen: "Asia/Shanghai", lisbon: "Europe/Lisbon", madrid: "Europe/Madrid", barcelona: "Europe/Madrid",
  stockholm: "Europe/Stockholm", copenhagen: "Europe/Copenhagen", zurich: "Europe/Zurich", vienna: "Europe/Vienna",
  warsaw: "Europe/Warsaw", prague: "Europe/Prague", dublin: "Europe/Dublin", istanbul: "Europe/Istanbul", "tel aviv": "Asia/Jerusalem",
  cairo: "Africa/Cairo", karachi: "Asia/Karachi", lahore: "Asia/Karachi", dhaka: "Asia/Dhaka", colombo: "Asia/Colombo",
  kathmandu: "Asia/Kathmandu", manila: "Asia/Manila", bangkok: "Asia/Bangkok", "kuala lumpur": "Asia/Kuala_Lumpur",
  "ho chi minh": "Asia/Ho_Chi_Minh", hanoi: "Asia/Ho_Chi_Minh", taipei: "Asia/Taipei", auckland: "Pacific/Auckland",
  wellington: "Pacific/Auckland", "buenos aires": "America/Argentina/Buenos_Aires", santiago: "America/Santiago",
  bogotá: "America/Bogota", bogota: "America/Bogota", lima: "America/Lima", "cape town": "Africa/Johannesburg",
  johannesburg: "Africa/Johannesburg", accra: "Africa/Accra", riyadh: "Asia/Riyadh", doha: "Asia/Qatar",
};

/** Where `key` appears in `text` as whole words (so "rio" never matches inside "Ontario"), or -1. */
function at(text: string, key: string): number {
  const m = new RegExp(`(^|[^\\p{L}])${key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?=$|[^\\p{L}])`, "u").exec(text);
  return m ? m.index + m[1].length : -1;
}

/** The entry named earliest in the text: "Melbourne, Victoria" is Melbourne, not the state. */
function first(text: string, table: Record<string, string>): string | null {
  let best: [number, string] | null = null;
  for (const [key, zone] of Object.entries(table)) {
    const i = at(text, key);
    if (i >= 0 && (!best || i < best[0])) best = [i, zone];
  }
  return best?.[1] ?? null;
}

function valid(zone: string): string | null {
  try {
    new Intl.DateTimeFormat("en", { timeZone: zone });
    return zone;
  } catch {
    return null;
  }
}

export function zoneFor(location: string | null | undefined): string | null {
  if (!location) return null;
  const text = location.toLowerCase().trim();
  if (!text || (/\b(remote|anywhere|worldwide|global)\b/.test(text) && !text.includes(","))) return null;
  const city = first(text, CITIES);
  if (city) return valid(city);
  // "Austin, TX" style: a US state code after a comma.
  const state = text.match(/,\s*([a-z]{2})\b(?:\s*,?\s*(usa|us|united states))?\s*$/);
  if (state && US_STATES[state[1]]) return valid(US_STATES[state[1]]);
  const place = first(text, COUNTRIES);
  return place ? valid(place) : null;
}
