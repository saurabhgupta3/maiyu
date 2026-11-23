
export type ParsedUnitType =
    | "consonant"
    | "independent-vowel"
    | "separator"
    | "punctuation"
    | "other";

export type VowelSource =
    | "inherent"
    | "matra"
    | "independent"
    | "none";

export interface ParsedUnit {
    /** Original text exactly as it appeared in the input */
    text: string;

    /** Type of this unit */
    type: ParsedUnitType;

    /** Consonant components, including virama */
    consonants: string[];

    /** Vowel sound represented by this unit */
    vowel: string | null;

    /** How the vowel was represented */
    vowelSource: VowelSource;

    /** Additional signs such as anusvara or chandrabindu */
    modifiers: string[];
}
