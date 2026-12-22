import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ImageSourcePropType,
} from "react-native";
import { useVideoPlayer, VideoView } from "expo-video";

interface AvatarStageProps {
  imageSource: ImageSourcePropType;
  avatarVideoUrl: string;
  onCancelVideo: () => void;
}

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
  imageSource,
  avatarVideoUrl,
  onCancelVideo,
}: AvatarStageProps) {
  return (
    <View style={styles.container}>
      <View style={styles.stageBox}>
        {avatarVideoUrl ? (
          <StudioVideoPlayer videoUrl={avatarVideoUrl} />
        ) : (
          <Image
            source={imageSource}
            style={styles.media}
            resizeMode="contain"
            accessibilityLabel="Maiyu character"
          />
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
    alignItems: "center",
    justifyContent: "center",
  },
  media: {
    width: "100%",
    height: "100%",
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
