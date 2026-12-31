/**
 * Short, natural person-name email local-part generator with 2-digit numbers.
 * Uses crypto.getRandomValues for strong uniform randomness.
 * Format: namadepan.namabelakang48 (contoh: dimas.hakim48, nadia.sari27)
 */

export const FIRST_NAMES = [
  // Nama Indonesia pendek (pria)
  "adi",
  "agung",
  "ahmad",
  "akbar",
  "aldi",
  "alif",
  "amar",
  "amir",
  "angga",
  "arif",
  "arya",
  "bagas",
  "bagus",
  "bima",
  "budi",
  "dani",
  "darma",
  "dicky",
  "dimas",
  "doni",
  "eko",
  "fajar",
  "farid",
  "fauzi",
  "febri",
  "fikri",
  "galih",
  "genta",
  "hadi",
  "hafiz",
  "hanif",
  "heru",
  "ilham",
  "imam",
  "indra",
  "iqbal",
  "irfan",
  "joko",
  "kris",
  "nanda",
  "novan",
  "pandu",
  "panji",
  "putra",
  "rafi",
  "raka",
  "rama",
  "rendi",
  "reza",
  "ridho",
  "riko",
  "rio",
  "rizal",
  "rizky",
  "sandi",
  "sigit",
  "surya",
  "teguh",
  "wahyu",
  "wira",
  "yoga",
  "yogi",
  "yudha",
  "zaki",
  // Nama Indonesia pendek (wanita)
  "amel",
  "anisa",
  "arumi",
  "aulia",
  "ayu",
  "bella",
  "bunga",
  "citra",
  "dewi",
  "dina",
  "dinda",
  "eka",
  "elsa",
  "farah",
  "fitri",
  "gita",
  "indah",
  "intan",
  "laras",
  "mira",
  "mutia",
  "nadia",
  "nana",
  "nisa",
  "nurul",
  "putri",
  "rahma",
  "rani",
  "ratna",
  "rina",
  "salsa",
  "sari",
  "selvi",
  "sinta",
  "siti",
  "suci",
  "tari",
  "tiara",
  "wulan",
  "zahra",
  // Nama internasional pendek
  "adam",
  "alex",
  "clara",
  "dana",
  "dave",
  "emma",
  "eric",
  "eva",
  "grace",
  "hana",
  "ivan",
  "jake",
  "kevin",
  "leo",
  "lina",
  "lucas",
  "mark",
  "maya",
  "noah",
  "owen",
  "ryan",
  "sara",
  "zoe",
] as const;

export const LAST_NAMES = [
  // Nama belakang Indonesia pendek (maks 7 huruf)
  "adam",
  "adi",
  "agung",
  "alam",
  "alif",
  "amalia",
  "amin",
  "ananda",
  "anwar",
  "arifin",
  "arya",
  "ashari",
  "asmara",
  "astuti",
  "atmojo",
  "azhar",
  "bahri",
  "bakti",
  "bintang",
  "budi",
  "cahya",
  "darma",
  "dewi",
  "fadil",
  "fahmi",
  "fajar",
  "farida",
  "fauzi",
  "fitri",
  "galih",
  "genta",
  "hakim",
  "halim",
  "hamid",
  "hanif",
  "haris",
  "hasan",
  "husin",
  "ilham",
  "imam",
  "indra",
  "irfan",
  "islam",
  "jamil",
  "jaya",
  "karim",
  "kasim",
  "kusuma",
  "latif",
  "lestari",
  "lubis",
  "lukman",
  "mahar",
  "malik",
  "muda",
  "mulya",
  "nabila",
  "nanda",
  "nasir",
  "nizar",
  "nurul",
  "panca",
  "panji",
  "perdana",
  "putra",
  "putri",
  "qodir",
  "rafi",
  "rahim",
  "rahma",
  "raja",
  "rama",
  "rasid",
  "ratna",
  "reza",
  "ridwan",
  "rizal",
  "rizki",
  "rosid",
  "sadikin",
  "sakti",
  "salim",
  "samudra",
  "sandi",
  "sari",
  "satria",
  "setia",
  "sholeh",
  "surya",
  "syafi",
  "tama",
  "taufik",
  "teguh",
  "utama",
  "utami",
  "wahid",
  "wahyu",
  "wibowo",
  "widodo",
  "wijaya",
  "winata",
  "yasin",
  "yoga",
  "yuda",
  "yusuf",
  "zaki",
  // Nama belakang internasional pendek
  "adams",
  "baker",
  "brown",
  "clark",
  "cole",
  "davis",
  "evans",
  "foster",
  "grant",
  "hall",
  "hayes",
  "hill",
  "jones",
  "king",
  "lee",
  "lewis",
  "miller",
  "moore",
  "park",
  "reed",
  "scott",
  "smith",
  "ward",
  "wood",
  "young",
] as const;

const EMAIL_PATTERN = /^[a-z0-9._-]+@[a-z0-9.-]+$/;

function secureRandomInt(maxExclusive: number): number {
  if (maxExclusive <= 1) return 0;

  const cryptoObj = globalThis.crypto;
  if (!cryptoObj?.getRandomValues) {
    throw new Error("crypto.getRandomValues is not available in this runtime.");
  }

  const limit = Math.floor(0x100000000 / maxExclusive) * maxExclusive;
  const buf = new Uint32Array(1);
  let value = 0;

  do {
    cryptoObj.getRandomValues(buf);
    value = buf[0] ?? 0;
  } while (value >= limit);

  return value % maxExclusive;
}

function randomTwoDigits(): string {
  // 2 digit angka acak (10–98), hindari angka kembar seperti 11, 22, 33
  for (let i = 0; i < 12; i++) {
    const num = 10 + secureRandomInt(89);
    const text = String(num);
    if (text[0] !== text[1]) {
      return text;
    }
  }
  return String(24 + secureRandomInt(73));
}

function randomBase36Suffix(length = 2): string {
  const alphabet = "0123456789abcdefghijklmnopqrstuvwxyz";
  let result = "";
  for (let i = 0; i < length; i++) {
    result += alphabet[secureRandomInt(alphabet.length)];
  }
  return result;
}

function pickDistinctNamePair(): { first: string; last: string } {
  const first = FIRST_NAMES[secureRandomInt(FIRST_NAMES.length)];
  let last = LAST_NAMES[secureRandomInt(LAST_NAMES.length)];

  for (let guard = 0; guard < 10 && last === first; guard++) {
    last = LAST_NAMES[secureRandomInt(LAST_NAMES.length)];
  }

  return { first, last };
}

/**
 * Generates a short, natural person email local part with 2-digit numbers.
 * - attempt 0–17: namadepan.namabelakang48 (contoh: dimas.hakim48)
 * - attempt 18+ : namadepan.namabelakang48k7 (fallback super jarang)
 */
export function generatePersonLocalPart(attempt = 0): string {
  const { first, last } = pickDistinctNamePair();
  const digits = randomTwoDigits();
  const base = `${first}.${last}${digits}`;

  if (attempt <= 17) {
    return base;
  }

  return `${base}${randomBase36Suffix(2)}`;
}

export function normalizeEmailAddress(address: string): string {
  return address.trim().toLowerCase();
}

export function isValidEmailAddress(address: string): boolean {
  const normalized = normalizeEmailAddress(address);
  return normalized.length <= 120 && EMAIL_PATTERN.test(normalized);
}

export function buildPersonEmail(
  domain: string,
  attempt = 0
): {
  username: string;
  domain: string;
  address: string;
} {
  const cleanDomain = domain.trim().toLowerCase();
  const username = generatePersonLocalPart(attempt);
  const address = `${username}@${cleanDomain}`;

  return {
    username,
    domain: cleanDomain,
    address,
  };
}
