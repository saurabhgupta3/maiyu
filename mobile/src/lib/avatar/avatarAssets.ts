import type { ImageSourcePropType } from "react-native";
import type { CharacterId, UnlockedCharacter } from "@/types/maiyu";
import type { MouthImage } from "./imageMap";

export type CharacterPose = "person" | "blink" | "hi";

interface CharacterAssetSet {
  isFemaleLayout: boolean;
  poses: Record<CharacterPose, ImageSourcePropType>;
  mouths: Record<MouthImage, ImageSourcePropType>;
}

const MALE_ASSETS: CharacterAssetSet = {
  isFemaleLayout: false,
  poses: {
    person: require("../../../assets/images/person.png"),
    blink: require("../../../assets/images/person_blink.png"),
    hi: require("../../../assets/images/person_hi.png"),
  },
  mouths: {
    "mouth_neutral.png": require("../../../assets/images/male/mouths/mouth_neutral.png"),
    "mouth_wide.png": require("../../../assets/images/male/mouths/mouth_wide.png"),
    "mouth_round.png": require("../../../assets/images/male/mouths/mouth_round.png"),
    "mouth_teeth.png": require("../../../assets/images/male/mouths/mouth_teeth.png"),
    "mouth_pressed.png": require("../../../assets/images/male/mouths/mouth_pressed.png"),
    "mouth_lip_teeth.png": require("../../../assets/images/male/mouths/mouth_lip_teeth.png"),
    "mouth_tongue.png": require("../../../assets/images/male/mouths/mouth_tongue.png"),
    "mouth_narrow.png": require("../../../assets/images/male/mouths/mouth_narrow.png"),
    "mouth_smile.png": require("../../../assets/images/male/mouths/mouth_smile.png"),
  },
};

const FEMALE_ASSETS: CharacterAssetSet = {
  isFemaleLayout: true,
  poses: {
    person: require("../../../assets/images/female/person.png"),
    blink: require("../../../assets/images/female/person_blink.png"),
    hi: require("../../../assets/images/female/person_hi.png"),
  },
  mouths: {
    "mouth_neutral.png": require("../../../assets/images/female/person.png"),
    "mouth_wide.png": require("../../../assets/images/female/mouths/mouth_wide.png"),
    "mouth_round.png": require("../../../assets/images/female/mouths/mouth_round.png"),
    "mouth_teeth.png": require("../../../assets/images/female/mouths/mouth_teeth.png"),
    "mouth_pressed.png": require("../../../assets/images/female/mouths/mouth_pressed.png"),
    "mouth_lip_teeth.png": require("../../../assets/images/female/mouths/mouth_lip_teeth.png"),
    "mouth_tongue.png": require("../../../assets/images/female/mouths/mouth_tongue.png"),
    "mouth_narrow.png": require("../../../assets/images/female/mouths/mouth_narrow.png"),
    "mouth_smile.png": require("../../../assets/images/female/mouths/mouth_smile.png"),
  },
};

const SECRET_1_ASSETS: CharacterAssetSet = {
  isFemaleLayout: true,
  poses: {
    person: require("../../../assets/images/secret-female-1/person.png"),
    blink: require("../../../assets/images/secret-female-1/person_blink.png"),
    hi: require("../../../assets/images/secret-female-1/person_hi.png"),
  },
  mouths: {
    "mouth_neutral.png": require("../../../assets/images/secret-female-1/person.png"),
    "mouth_wide.png": require("../../../assets/images/secret-female-1/mouths/mouth_wide.png"),
    "mouth_round.png": require("../../../assets/images/secret-female-1/mouths/mouth_round.png"),
    "mouth_teeth.png": require("../../../assets/images/secret-female-1/mouths/mouth_teeth.png"),
    "mouth_pressed.png": require("../../../assets/images/secret-female-1/mouths/mouth_pressed.png"),
    "mouth_lip_teeth.png": require("../../../assets/images/secret-female-1/mouths/mouth_lip_teeth.png"),
    "mouth_tongue.png": require("../../../assets/images/secret-female-1/mouths/mouth_tongue.png"),
    "mouth_narrow.png": require("../../../assets/images/secret-female-1/mouths/mouth_narrow.png"),
    "mouth_smile.png": require("../../../assets/images/secret-female-1/mouths/mouth_smile.png"),
  },
};

const SECRET_2_ASSETS: CharacterAssetSet = {
  isFemaleLayout: true,
  poses: {
    person: require("../../../assets/images/secret-female-2/person.png"),
    blink: require("../../../assets/images/secret-female-2/person_blink.png"),
    hi: require("../../../assets/images/secret-female-2/person_hi.png"),
  },
  mouths: {
    "mouth_neutral.png": require("../../../assets/images/secret-female-2/person.png"),
    "mouth_wide.png": require("../../../assets/images/secret-female-2/mouths/mouth_wide.png"),
    "mouth_round.png": require("../../../assets/images/secret-female-2/mouths/mouth_round.png"),
    "mouth_teeth.png": require("../../../assets/images/secret-female-2/mouths/mouth_teeth.png"),
    "mouth_pressed.png": require("../../../assets/images/secret-female-2/mouths/mouth_pressed.png"),
    "mouth_lip_teeth.png": require("../../../assets/images/secret-female-2/mouths/mouth_lip_teeth.png"),
    "mouth_tongue.png": require("../../../assets/images/secret-female-2/mouths/mouth_tongue.png"),
    "mouth_narrow.png": require("../../../assets/images/secret-female-2/mouths/mouth_narrow.png"),
    "mouth_smile.png": require("../../../assets/images/secret-female-2/mouths/mouth_smile.png"),
  },
};

const ASSETS_BY_BASE_PATH: Record<string, CharacterAssetSet> = {
  "/female": FEMALE_ASSETS,
  "/secret-female-1": SECRET_1_ASSETS,
  "/secret-female-2": SECRET_2_ASSETS,
};

function resolveAssetSet(
  character: CharacterId,
  unlockedCharacters: UnlockedCharacter[],
): CharacterAssetSet {
  if (character === "male") {
    return MALE_ASSETS;
  }

  if (character === "female") {
    return FEMALE_ASSETS;
  }

  const unlocked = unlockedCharacters.find((item) => item.id === character);
  if (unlocked && ASSETS_BY_BASE_PATH[unlocked.assetBasePath]) {
    return ASSETS_BY_BASE_PATH[unlocked.assetBasePath];
  }

  return FEMALE_ASSETS;
}

export function getCharacterPoseSource(
  character: CharacterId,
  pose: CharacterPose,
  unlockedCharacters: UnlockedCharacter[],
): ImageSourcePropType {
  return resolveAssetSet(character, unlockedCharacters).poses[pose];
}

export function getCharacterMouthSource(
  character: CharacterId,
  mouthImage: MouthImage,
  unlockedCharacters: UnlockedCharacter[],
): ImageSourcePropType {
  return resolveAssetSet(character, unlockedCharacters).mouths[mouthImage];
}
