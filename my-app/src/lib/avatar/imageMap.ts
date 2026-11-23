import type { ParsedUnit } from "@/lib/hindi-parser/types";

export type MouthImage =
    | "mouth_neutral.png"
    | "mouth_wide.png"
    | "mouth_round.png"
    | "mouth_teeth.png"
    | "mouth_pressed.png"
    | "mouth_lip_teeth.png"
    | "mouth_tongue.png"
    | "mouth_narrow.png"
    | "mouth_smile.png";

const PRESSED = new Set(["प", "ब", "म"]);
const LIP_TEETH = new Set(["फ", "व"]);
const TONGUE = new Set(["त", "थ", "द", "ध", "न", "ल"]);
const NARROW = new Set(["स", "श", "ष", "च", "छ", "ज", "झ"]);

export function getMouthImageForUnit(unit: ParsedUnit): MouthImage {
    if (unit.type === "separator" || unit.type === "punctuation") {
        return "mouth_neutral.png";
    }

    const consonants = unit.consonants.map((item) =>
        item.replace(/[़्]/gu, "")
    );

    // Consonant articulation takes priority over the vowel.
    for (const consonant of consonants) {
        if (PRESSED.has(consonant)) return "mouth_pressed.png";
        if (LIP_TEETH.has(consonant)) return "mouth_lip_teeth.png";
        if (TONGUE.has(consonant)) return "mouth_tongue.png";
        if (NARROW.has(consonant)) return "mouth_narrow.png";
    }

    switch (unit.vowel) {
        case "आ":
            return "mouth_wide.png";

        case "ओ":
        case "औ":
        case "उ":
        case "ऊ":
        case "ऑ":
            return "mouth_round.png";

        case "इ":
        case "ई":
        case "ए":
        case "ऐ":
        case "ऍ":
            return "mouth_teeth.png";

        case "अ":
            return "mouth_smile.png";

        default:
            return "mouth_neutral.png";
    }
}