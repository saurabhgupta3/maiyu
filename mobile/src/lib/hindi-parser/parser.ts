import type { ParsedUnit } from "./types";

import {
  CONSONANTS,
  DEVA_MODIFIERS,
  INDEPENDENT_VOWELS,
  MATRA_TO_VOWEL,
  NUKTA,
  VIRAMA,
} from "./constants";

const isConsonant = (char: string): boolean => CONSONANTS.has(char);

const isIndependentVowel = (char: string): boolean =>
  INDEPENDENT_VOWELS.has(char);

const isDevanagariModifier = (char: string): boolean =>
  DEVA_MODIFIERS.has(char);

const isPunctuation = (char: string): boolean =>
  /[।॥,!?;:.()[\]{}'"“”‘’—–-]/u.test(char);

const isWhitespace = (char: string): boolean => /\s/u.test(char);

function readConsonant(
  chars: string[],
  index: number,
): { value: string; nextIndex: number } {
  let value = chars[index];
  let nextIndex = index + 1;

  if (chars[nextIndex] === NUKTA) {
    value += NUKTA;
    nextIndex++;
  }

  return { value, nextIndex };
}

function parseConsonantUnit(
  chars: string[],
  startIndex: number,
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

    if (chars[index] === VIRAMA) {
      originalText += VIRAMA;
      index++;

      if (index < chars.length && isConsonant(chars[index])) {
        continue;
      }

      vowel = null;
      vowelSource = "none";
      break;
    }

    const matra = chars[index];

    if (matra && MATRA_TO_VOWEL[matra]) {
      originalText += matra;

      vowel = MATRA_TO_VOWEL[matra];
      vowelSource = "matra";

      index++;
    } else {
      vowel = "अ";
      vowelSource = "inherent";
    }

    break;
  }

  while (index < chars.length && isDevanagariModifier(chars[index])) {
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

function parseIndependentVowel(
  chars: string[],
  startIndex: number,
): { unit: ParsedUnit; nextIndex: number } {
  let index = startIndex;

  let originalText = chars[index];

  const vowel = chars[index];

  index++;

  const modifiers: string[] = [];

  while (index < chars.length && isDevanagariModifier(chars[index])) {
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

export function parseDevanagari(input: string): ParsedUnit[] {
  const normalizedText = input.normalize("NFC");

  const chars = Array.from(normalizedText);

  const result: ParsedUnit[] = [];

  let index = 0;

  while (index < chars.length) {
    const char = chars[index];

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

    if (isConsonant(char)) {
      const parsed = parseConsonantUnit(chars, index);

      result.push(parsed.unit);
      index = parsed.nextIndex;
      continue;
    }

    if (isIndependentVowel(char)) {
      const parsed = parseIndependentVowel(chars, index);

      result.push(parsed.unit);
      index = parsed.nextIndex;
      continue;
    }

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
