import type { CharacterId, UnlockedCharacter } from "@/types/maiyu";
import type { MouthImage } from "./imageMap";

export type CharacterPose = "person" | "blink" | "hi";

export type AvatarFrameKey =
  | "pose:person"
  | "pose:blink"
  | "pose:hi"
  | `mouth:${MouthImage}`;

export type CharacterFrameMap = Record<AvatarFrameKey, number>;

const MALE_FRAMES: CharacterFrameMap = {
  "pose:person": require("../../../assets/images/person.png"),
  "pose:blink": require("../../../assets/images/person_blink.png"),
  "pose:hi": require("../../../assets/images/person_hi.png"),
  "mouth:mouth_neutral.png": require("../../../assets/images/male/mouths/mouth_neutral.png"),
  "mouth:mouth_wide.png": require("../../../assets/images/male/mouths/mouth_wide.png"),
  "mouth:mouth_round.png": require("../../../assets/images/male/mouths/mouth_round.png"),
  "mouth:mouth_teeth.png": require("../../../assets/images/male/mouths/mouth_teeth.png"),
  "mouth:mouth_pressed.png": require("../../../assets/images/male/mouths/mouth_pressed.png"),
  "mouth:mouth_lip_teeth.png": require("../../../assets/images/male/mouths/mouth_lip_teeth.png"),
  "mouth:mouth_tongue.png": require("../../../assets/images/male/mouths/mouth_tongue.png"),
  "mouth:mouth_narrow.png": require("../../../assets/images/male/mouths/mouth_narrow.png"),
  "mouth:mouth_smile.png": require("../../../assets/images/male/mouths/mouth_smile.png"),
};

const FEMALE_FRAMES: CharacterFrameMap = {
  "pose:person": require("../../../assets/images/female/person.png"),
  "pose:blink": require("../../../assets/images/female/person_blink.png"),
  "pose:hi": require("../../../assets/images/female/person_hi.png"),
  "mouth:mouth_neutral.png": require("../../../assets/images/female/person.png"),
  "mouth:mouth_wide.png": require("../../../assets/images/female/mouths/mouth_wide.png"),
  "mouth:mouth_round.png": require("../../../assets/images/female/mouths/mouth_round.png"),
  "mouth:mouth_teeth.png": require("../../../assets/images/female/mouths/mouth_teeth.png"),
  "mouth:mouth_pressed.png": require("../../../assets/images/female/mouths/mouth_pressed.png"),
  "mouth:mouth_lip_teeth.png": require("../../../assets/images/female/mouths/mouth_lip_teeth.png"),
  "mouth:mouth_tongue.png": require("../../../assets/images/female/mouths/mouth_tongue.png"),
  "mouth:mouth_narrow.png": require("../../../assets/images/female/mouths/mouth_narrow.png"),
  "mouth:mouth_smile.png": require("../../../assets/images/female/mouths/mouth_smile.png"),
};

const SECRET_1_FRAMES: CharacterFrameMap = {
  "pose:person": require("../../../assets/images/secret-female-1/person.png"),
  "pose:blink": require("../../../assets/images/secret-female-1/person_blink.png"),
  "pose:hi": require("../../../assets/images/secret-female-1/person_hi.png"),
  "mouth:mouth_neutral.png": require("../../../assets/images/secret-female-1/person.png"),
  "mouth:mouth_wide.png": require("../../../assets/images/secret-female-1/mouths/mouth_wide.png"),
  "mouth:mouth_round.png": require("../../../assets/images/secret-female-1/mouths/mouth_round.png"),
  "mouth:mouth_teeth.png": require("../../../assets/images/secret-female-1/mouths/mouth_teeth.png"),
  "mouth:mouth_pressed.png": require("../../../assets/images/secret-female-1/mouths/mouth_pressed.png"),
  "mouth:mouth_lip_teeth.png": require("../../../assets/images/secret-female-1/mouths/mouth_lip_teeth.png"),
  "mouth:mouth_tongue.png": require("../../../assets/images/secret-female-1/mouths/mouth_tongue.png"),
  "mouth:mouth_narrow.png": require("../../../assets/images/secret-female-1/mouths/mouth_narrow.png"),
  "mouth:mouth_smile.png": require("../../../assets/images/secret-female-1/mouths/mouth_smile.png"),
};

const SECRET_2_FRAMES: CharacterFrameMap = {
  "pose:person": require("../../../assets/images/secret-female-2/person.png"),
  "pose:blink": require("../../../assets/images/secret-female-2/person_blink.png"),
  "pose:hi": require("../../../assets/images/secret-female-2/person_hi.png"),
  "mouth:mouth_neutral.png": require("../../../assets/images/secret-female-2/person.png"),
  "mouth:mouth_wide.png": require("../../../assets/images/secret-female-2/mouths/mouth_wide.png"),
  "mouth:mouth_round.png": require("../../../assets/images/secret-female-2/mouths/mouth_round.png"),
  "mouth:mouth_teeth.png": require("../../../assets/images/secret-female-2/mouths/mouth_teeth.png"),
  "mouth:mouth_pressed.png": require("../../../assets/images/secret-female-2/mouths/mouth_pressed.png"),
  "mouth:mouth_lip_teeth.png": require("../../../assets/images/secret-female-2/mouths/mouth_lip_teeth.png"),
  "mouth:mouth_tongue.png": require("../../../assets/images/secret-female-2/mouths/mouth_tongue.png"),
  "mouth:mouth_narrow.png": require("../../../assets/images/secret-female-2/mouths/mouth_narrow.png"),
  "mouth:mouth_smile.png": require("../../../assets/images/secret-female-2/mouths/mouth_smile.png"),
};

const FRAMES_BY_BASE_PATH: Record<string, CharacterFrameMap> = {
  "/female": FEMALE_FRAMES,
  "/secret-female-1": SECRET_1_FRAMES,
  "/secret-female-2": SECRET_2_FRAMES,
};

export function getCharacterAssetKey(
  character: CharacterId,
  unlockedCharacters: UnlockedCharacter[],
): string {
  if (character === "male") {
    return "male";
  }

  if (character === "female") {
    return "female";
  }

  const unlocked = unlockedCharacters.find((item) => item.id === character);
  return unlocked?.assetBasePath ?? "female";
}

export function getCharacterFrames(
  character: CharacterId,
  unlockedCharacters: UnlockedCharacter[],
): CharacterFrameMap {
  if (character === "male") {
    return MALE_FRAMES;
  }

  if (character === "female") {
    return FEMALE_FRAMES;
  }

  const unlocked = unlockedCharacters.find((item) => item.id === character);
  if (unlocked && FRAMES_BY_BASE_PATH[unlocked.assetBasePath]) {
    return FRAMES_BY_BASE_PATH[unlocked.assetBasePath];
  }

  return FEMALE_FRAMES;
}
