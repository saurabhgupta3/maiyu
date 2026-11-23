
import type { ParsedUnit } from "./types";

import {
    CONSONANTS,
    DEVA_MODIFIERS,
    INDEPENDENT_VOWELS,
    MATRA_TO_VOWEL,
    NUKTA,
    VIRAMA,
} from "./constants";

const isConsonant = (char: string): boolean =>
    CONSONANTS.has(char);

const isIndependentVowel = (char: string): boolean =>
    INDEPENDENT_VOWELS.has(char);

const isDevanagariModifier = (char: string): boolean =>
    DEVA_MODIFIERS.has(char);

const isPunctuation = (char: string): boolean =>
    /[।॥,!?;:.()[\]{}'"“”‘’—–-]/u.test(char);

const isWhitespace = (char: string): boolean =>
    /\s/u.test(char);

/**
 * Reads a consonant and optional nukta.
 */
function readConsonant(
    chars: string[],
    index: number
): { value: string; nextIndex: number } {
    let value = chars[index];
    let nextIndex = index + 1;

    if (chars[nextIndex] === NUKTA) {
        value += NUKTA;
        nextIndex++;
    }

    return { value, nextIndex };
}

/**
 * Parses one consonant-based akshara.
 *
 * Examples:
 * क   -> क् + अ
 * का  -> क् + आ
 * कि  -> क् + इ
 * प्र  -> प्र् + अ
 * प्री -> प्र् + ई
 * क्त -> क्त् + अ
 * क्  -> क् + no vowel
 */
function parseConsonantUnit(
    chars: string[],
    startIndex: number
): { unit: ParsedUnit; nextIndex: number } {
    let index = startIndex;

    const consonants: string[] = [];
    const modifiers: string[] = [];

    let originalText = "";

    let vowel: string | null = null;
    let vowelSource: ParsedUnit["vowelSource"] = "none";

    while (index < chars.length && isConsonant(chars[index])) {
        const consonant = readConsonant(chars, index);

        originalText += consonant.value;
        consonants.push(consonant.value + VIRAMA);

        index = consonant.nextIndex;

        // A halant connects this consonant to the next consonant.
        if (chars[index] === VIRAMA) {
            originalText += VIRAMA;
            index++;

            if (
                index < chars.length &&
                isConsonant(chars[index])
            ) {
                continue;
            }

            // Explicit halant means no vowel.
            vowel = null;
            vowelSource = "none";
            break;
        }

        // A matra belongs to the current consonant cluster.
        const matra = chars[index];

        if (matra && MATRA_TO_VOWEL[matra]) {
            originalText += matra;

            vowel = MATRA_TO_VOWEL[matra];
            vowelSource = "matra";

            index++;
        } else {
            // No halant or matra: inherent अ.
            vowel = "अ";
            vowelSource = "inherent";
        }

        break;
    }

    // Attach anusvara, chandrabindu, visarga, etc.
    while (
        index < chars.length &&
        isDevanagariModifier(chars[index])
    ) {
        const modifier = chars[index];

        if (modifier === NUKTA) {
            break;
        }

        originalText += modifier;
        modifiers.push(modifier);

        index++;
    }

    return {
        unit: {
            text: originalText,
            type: "consonant",
            consonants,
            vowel,
            vowelSource,
            modifiers,
        },
        nextIndex: index,
    };
}

/**
 * Parses one independent vowel.
 */
function parseIndependentVowel(
    chars: string[],
    startIndex: number
): { unit: ParsedUnit; nextIndex: number } {
    let index = startIndex;

    let originalText = chars[index];

    const vowel = chars[index];

    index++;

    const modifiers: string[] = [];

    while (
        index < chars.length &&
        isDevanagariModifier(chars[index])
    ) {
        originalText += chars[index];
        modifiers.push(chars[index]);
        index++;
    }

    return {
        unit: {
            text: originalText,
            type: "independent-vowel",
            consonants: [],
            vowel,
            vowelSource: "independent",
            modifiers,
        },
        nextIndex: index,
    };
}

/**
 * Main Devanagari parser.
 */
export function parseDevanagari(
    input: string
): ParsedUnit[] {
    const normalizedText = input.normalize("NFC");

    const chars = Array.from(normalizedText);

    const result: ParsedUnit[] = [];

    let index = 0;

    while (index < chars.length) {
        const char = chars[index];

        // Spaces
        if (isWhitespace(char)) {
            result.push({
                text: char,
                type: "separator",
                consonants: [],
                vowel: null,
                vowelSource: "none",
                modifiers: [],
            });

            index++;
            continue;
        }

        // Consonants and conjuncts
        if (isConsonant(char)) {
            const parsed = parseConsonantUnit(
                chars,
                index
            );

            result.push(parsed.unit);
            index = parsed.nextIndex;
            continue;
        }

        // Independent vowels
        if (isIndependentVowel(char)) {
            const parsed = parseIndependentVowel(
                chars,
                index
            );

            result.push(parsed.unit);
            index = parsed.nextIndex;
            continue;
        }

        // Standalone modifiers
        if (isDevanagariModifier(char)) {
            result.push({
                text: char,
                type: "other",
                consonants: [],
                vowel: null,
                vowelSource: "none",
                modifiers: [char],
            });

            index++;
            continue;
        }

        // Punctuation
        if (isPunctuation(char)) {
            result.push({
                text: char,
                type: "punctuation",
                consonants: [],
                vowel: null,
                vowelSource: "none",
                modifiers: [],
            });

            index++;
            continue;
        }

        // Any unrecognized character
        result.push({
            text: char,
            type: "other",
            consonants: [],
            vowel: null,
            vowelSource: "none",
            modifiers: [],
        });

        index++;
    }

    return result;
}
