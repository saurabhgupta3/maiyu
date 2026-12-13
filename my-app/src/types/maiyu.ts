export type ConversationMode = "instant" | "live" | "studio";

export type CharacterId = "male" | "female" | (string & {});

export interface UnlockedCharacter {
    id: string;
    name: string;
    subtitle: string;
    gender: "female";
    assetBasePath: string;
}
