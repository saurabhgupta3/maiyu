import { Pressable, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { useVideoPlayer, VideoView } from "expo-video";
import type {
  AvatarFrameKey,
  CharacterFrameMap,
} from "@/lib/avatar/avatarAssets";

interface AvatarStageProps {
  characterKey: string;
  frames: CharacterFrameMap;
  activeFrame: AvatarFrameKey;
  avatarVideoUrl: string;
  onCancelVideo: () => void;
}

const OVERLAY_FRAME_KEYS: AvatarFrameKey[] = [
  "pose:blink",
  "pose:hi",
  "mouth:mouth_neutral.png",
  "mouth:mouth_wide.png",
  "mouth:mouth_round.png",
  "mouth:mouth_teeth.png",
  "mouth:mouth_pressed.png",
  "mouth:mouth_lip_teeth.png",
  "mouth:mouth_tongue.png",
  "mouth:mouth_narrow.png",
  "mouth:mouth_smile.png",
];

function StudioVideoPlayer({ videoUrl }: { videoUrl: string }) {
  const player = useVideoPlayer(videoUrl, (instance) => {
    instance.loop = false;
    instance.play();
  });

  return (
    <VideoView
      player={player}
      style={styles.media}
      contentFit="contain"
      nativeControls
    />
  );
}

export default function AvatarStage({
  characterKey,
  frames,
  activeFrame,
  avatarVideoUrl,
  onCancelVideo,
}: AvatarStageProps) {
  const baseSource = frames["pose:person"];

  return (
    <View style={styles.container}>
      <View style={styles.stageBox}>
        {avatarVideoUrl ? (
          <StudioVideoPlayer videoUrl={avatarVideoUrl} />
        ) : (
          <>
            <Image
              key={`${characterKey}:base`}
              source={baseSource}
              contentFit="contain"
              transition={0}
              cachePolicy="memory-disk"
              priority="high"
              style={[styles.layer, styles.baseLayer]}
              accessibilityLabel="Maiyu character"
            />

            {OVERLAY_FRAME_KEYS.map((frameKey) => {
              const source = frames[frameKey];

              if (source === baseSource) {
                return null;
              }

              const isActive = activeFrame === frameKey;

              return (
                <Image
                  key={`${characterKey}:${frameKey}`}
                  source={source}
                  contentFit="contain"
                  transition={0}
                  cachePolicy="memory-disk"
                  priority="high"
                  style={[
                    styles.layer,
                    isActive ? styles.activeLayer : styles.hiddenLayer,
                  ]}
                />
              );
            })}
          </>
        )}
      </View>

      {avatarVideoUrl !== "" && (
        <Pressable
          onPress={onCancelVideo}
          style={({ pressed }) => [
            styles.cancelButton,
            pressed && styles.cancelButtonPressed,
          ]}
        >
          <Text style={styles.cancelButtonText}>Cancel video</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    gap: 12,
    width: "100%",
  },
  stageBox: {
    width: "100%",
    maxWidth: 340,
    aspectRatio: 1,
    overflow: "hidden",
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },
  media: {
    width: "100%",
    height: "100%",
  },
  layer: {
    ...StyleSheet.absoluteFill,
  },
  baseLayer: {
    opacity: 1,
    zIndex: 1,
  },
  activeLayer: {
    opacity: 1,
    zIndex: 2,
  },
  hiddenLayer: {
    opacity: 0,
    zIndex: 0,
  },
  cancelButton: {
    borderRadius: 8,
    backgroundColor: "#DC2626",
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  cancelButtonPressed: {
    opacity: 0.8,
  },
  cancelButtonText: {
    color: "#FFFFFF",
    fontWeight: "600",
    fontSize: 15,
  },
});
