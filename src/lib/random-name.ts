/**
 * Natural person-name email local-part generator.
 * Uses crypto.getRandomValues for strong uniform randomness.
 * All names are lowercase ASCII letters (a-z) with no spaces, accents, or symbols.
 */

export const FIRST_NAMES = [
  // Nama Indonesia populer (pria)
  "aditya",
  "agung",
  "ahmad",
  "akbar",
  "aldi",
  "andika",
  "angga",
  "arif",
  "arya",
  "bagas",
  "bagus",
  "bima",
  "budi",
  "cahyo",
  "danang",
  "dani",
  "darma",
  "dicky",
  "dimas",
  "doni",
  "eko",
  "fajar",
  "farhan",
  "fauzan",
  "febri",
  "fikri",
  "galih",
  "gilang",
  "guntur",
  "hafiz",
  "hadi",
  "hanif",
  "hendra",
  "heru",
  "ilham",
  "imam",
  "indra",
  "iqbal",
  "irfan",
  "joko",
  "khalid",
  "krisna",
  "lukman",
  "maulana",
  "nanda",
  "novan",
  "pandu",
  "panji",
  "putra",
  "rafi",
  "raka",
  "rama",
  "rangga",
  "rendi",
  "reza",
  "ridho",
  "riko",
  "rio",
  "rizal",
  "rizky",
  "sandi",
  "satria",
  "sigit",
  "surya",
  "taufik",
  "teguh",
  "wahyu",
  "wira",
  "yoga",
  "yogi",
  "yudha",
  "zaki",
  // Nama Indonesia populer (wanita)
  "amanda",
  "amelia",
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
  "fadhila",
  "farah",
  "fitri",
  "gita",
  "indah",
  "intan",
  "kartika",
  "kirana",
  "laras",
  "lestari",
  "melati",
  "mira",
  "mutia",
  "nadia",
  "nabila",
  "nadine",
  "nisa",
  "novita",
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
  // Nama internasional ringan
  "alex",
  "clara",
  "daniel",
  "david",
  "emma",
  "ethan",
  "grace",
  "hana",
  "jason",
  "kevin",
  "leo",
  "lucas",
  "maya",
  "nathan",
  "noah",
  "olivia",
  "ryan",
  "samuel",
  "sarah",
  "sophia",
] as const;

export const LAST_NAMES = [
  // Nama belakang Indonesia populer
  "adiwijaya",
  "adriansyah",
  "affandi",
  "agustina",
  "aksara",
  "amalia",
  "ananda",
  "andrian",
  "anggara",
  "anjani",
  "anwar",
  "aprilia",
  "ardiansyah",
  "arifin",
  "ashari",
  "asmara",
  "astuti",
  "atmojo",
  "azhari",
  "bahri",
  "baskoro",
  "budiman",
  "cahyadi",
  "cahyono",
  "damayanti",
  "darmawan",
  "darmadi",
  "dharmaputra",
  "effendi",
  "erlangga",
  "fadillah",
  "farida",
  "fauzi",
  "firdaus",
  "firmansyah",
  "fitriani",
  "gunawan",
  "hakim",
  "halim",
  "handayani",
  "hanifah",
  "hardianto",
  "hariyanto",
  "hartono",
  "hasanah",
  "hidayat",
  "hidayati",
  "husain",
  "iskandar",
  "islami",
  "ismawati",
  "jatmiko",
  "jayadi",
  "khalisa",
  "kurniawan",
  "kusuma",
  "kusumo",
  "laksono",
  "latief",
  "lesmana",
  "lestari",
  "lubis",
  "mahendra",
  "maharani",
  "malik",
  "mansyur",
  "mariska",
  "maulidi",
  "mulyadi",
  "mulyono",
  "mustofa",
  "nabila",
  "nasution",
  "nugraha",
  "nugroho",
  "nuraini",
  "nurhadi",
  "oktaviani",
  "pangestu",
  "paramita",
  "permadi",
  "permata",
  "pertiwi",
  "prasetyo",
  "pratama",
  "pratiwi",
  "prawira",
  "purnama",
  "purnomo",
  "purwanto",
  "puspita",
  "putri",
  "rachman",
  "rahadian",
  "rahardjo",
  "rahmad",
  "rahma",
  "rahmawati",
  "ramadhan",
  "ramadhani",
  "rasyid",
  "riyadi",
  "rosadi",
  "safitri",
  "salim",
  "sanjaya",
  "santoso",
  "saputra",
  "saputri",
  "sari",
  "sasmita",
  "setiawan",
  "setiadi",
  "siregar",
  "subagyo",
  "sudirman",
  "sugeng",
  "suhendra",
  "sulistyo",
  "sumarno",
  "sunardi",
  "supriyadi",
  "suryadi",
  "susanto",
  "sutrisno",
  "syahputra",
  "tanjung",
  "triyono",
  "utama",
  "utami",
  "wardhana",
  "wardhani",
  "wibowo",
  "widodo",
  "wijaya",
  "wijayanto",
  "winata",
  "yulianti",
  "yulianto",
  "yunita",
  // Nama belakang internasional ringan
  "adams",
  "baker",
  "carter",
  "clark",
  "cooper",
  "evans",
  "foster",
  "grant",
  "harris",
  "hayes",
  "morgan",
  "parker",
  "reed",
  "turner",
  "walker",
  "wright",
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

function randomDigits(): string {
  // 2–3 digit angka acak alami (11–987), hindari pola angka kembar seperti 11, 22, 111
  for (let i = 0; i < 12; i++) {
    const useThree = secureRandomInt(2) === 1;
    const min = useThree ? 100 : 12;
    const max = useThree ? 999 : 98;
    const num = min + secureRandomInt(max - min + 1);
    const text = String(num);
    if (!/^(\d)\1+$/.test(text)) {
      return text;
    }
  }
  return String(24 + secureRandomInt(73));
}

function randomBase36Suffix(length = 4): string {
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
 * Generates a natural person email local part.
 * - attempt 0–9  : namadepan.namabelakang
 * - attempt 10–17: namadepan.namabelakang48 (2–3 natural digits)
 * - attempt 18+  : namadepan.namabelakang.7k3m (short base36 fallback)
 */
export function generatePersonLocalPart(attempt = 0): string {
  const { first, last } = pickDistinctNamePair();
  const base = `${first}.${last}`;

  if (attempt <= 9) {
    return base;
  }

  if (attempt <= 17) {
    return `${base}${randomDigits()}`;
  }

  return `${base}.${randomBase36Suffix(4)}`;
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
