
/**
 * Independent vowels:
 * अ आ इ ई उ ऊ ऋ ए ऐ ओ औ
 */
export const INDEPENDENT_VOWELS = new Set([
    "अ", "आ", "इ", "ई",
    "उ", "ऊ", "ऋ", "ॠ",
    "ऌ", "ॡ", "ए", "ऐ",
    "ओ", "औ", "ऍ", "ऑ",
]);

/**
 * Devanagari consonants.
 */
export const CONSONANTS = new Set([
    "क", "ख", "ग", "घ", "ङ",
    "च", "छ", "ज", "झ", "ञ",
    "ट", "ठ", "ड", "ढ", "ण",
    "त", "थ", "द", "ध", "न",
    "प", "फ", "ब", "भ", "म",
    "य", "र", "ल", "व",
    "श", "ष", "स", "ह",

    // Nukta consonants
    "क़", "ख़", "ग़", "ज़",
    "ड़", "ढ़", "फ़", "य़",
]);

/**
 * Matras mapped to their corresponding vowel sounds.
 */
export const MATRA_TO_VOWEL: Record<string, string> = {
    "ा": "आ",
    "ि": "इ",
    "ी": "ई",
    "ु": "उ",
    "ू": "ऊ",
    "ृ": "ऋ",
    "ॄ": "ॠ",
    "ॅ": "ऍ",
    "ॆ": "ए",
    "े": "ए",
    "ै": "ऐ",
    "ॉ": "ऑ",
    "ॊ": "ओ",
    "ो": "ओ",
    "ौ": "औ",
};

/**
 * Halant / virama.
 * It removes the inherent vowel from a consonant.
 */
export const VIRAMA = "्";

/**
 * Nukta.
 */
export const NUKTA = "़";

/**
 * Additional Devanagari marks.
 */
export const DEVA_MODIFIERS = new Set([
    "ं", // Anusvara
    "ँ", // Chandrabindu
    "ः", // Visarga
    "़", // Nukta
]);
