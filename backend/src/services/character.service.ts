import bcrypt from "bcryptjs";

export type SecretCharacterId = "secret_female_1" | "secret_female_2";
export type CharacterId = "male" | "female" | SecretCharacterId;

export interface UnlockedCharacter {
    id: SecretCharacterId;
    name: string;
    subtitle: string;
    gender: "female";
    assetBasePath: string;
}

const SECRET_CHARACTERS: Record<SecretCharacterId, UnlockedCharacter> = {
    secret_female_1: {
        id: "secret_female_1",
        name: "Secret Female 1",
        subtitle: "Hidden Maiyu",
        gender: "female",
        assetBasePath: "/secret-female-1",
    },
    secret_female_2: {
        id: "secret_female_2",
        name: "Secret Female 2",
        subtitle: "Hidden Maiyu",
        gender: "female",
        assetBasePath: "/secret-female-2",
    },
};

const BCRYPT_HASH_PATTERN = /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/;

const isValidBcryptHash = (
    value: string | undefined,
): value is string => Boolean(value && BCRYPT_HASH_PATTERN.test(value));

export const isSupportedCharacter = (value: unknown): value is CharacterId =>
    value === "male" ||
    value === "female" ||
    value === "secret_female_1" ||
    value === "secret_female_2";

export const verifyCharacterPassword = async (
    password: string,
): Promise<UnlockedCharacter | null> => {
    const hash1 = process.env.SECRET_CHARACTER_1_HASH?.trim();
    const hash2 = process.env.SECRET_CHARACTER_2_HASH?.trim();

    const [matches1, matches2] = await Promise.all([
        isValidBcryptHash(hash1)
            ? bcrypt.compare(password, hash1)
            : Promise.resolve(false),
        isValidBcryptHash(hash2)
            ? bcrypt.compare(password, hash2)
            : Promise.resolve(false),
    ]);

    if (matches1) {
        return { ...SECRET_CHARACTERS.secret_female_1 };
    }

    if (matches2) {
        return { ...SECRET_CHARACTERS.secret_female_2 };
    }

    return null;
};
