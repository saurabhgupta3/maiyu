import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

interface VoiceControlsProps {
  isRecording: boolean;
  isStartingRecording: boolean;
  isProcessingAudio: boolean;

  audioStatus: string;
  recordedAudioUrl: string;
  isPlayingRecording?: boolean;
  transcript: string;
  chatReply: string;

  responseAudioUrl?: string;
  isSpeaking?: boolean;

  onChatReplyChange?: (value: string) => void;
  onStartRecording: () => void | Promise<void>;
  onStopRecording: () => void | Promise<void>;
  onTogglePlayRecording?: () => void | Promise<void>;
  onReplayResponseAudio: () => void | Promise<void>;
}

export default function VoiceControls({
  isRecording,
  isStartingRecording,
  isProcessingAudio,
  audioStatus,
  recordedAudioUrl,
  isPlayingRecording = false,
  transcript,
  chatReply,
  responseAudioUrl,
  isSpeaking = false,
  onChatReplyChange,
  onStartRecording,
  onStopRecording,
  onTogglePlayRecording,
  onReplayResponseAudio,
}: VoiceControlsProps) {
  const isRecordDisabled = isStartingRecording || isProcessingAudio;

  const buttonLabel = isStartingRecording
    ? "Opening microphone..."
    : isProcessingAudio
      ? "Processing..."
      : isRecording
        ? "Stop Recording"
        : "Listen";

  return (
    <View style={styles.section}>
      <Text style={styles.title}>Talk to Maiyu</Text>

      <Pressable
        onPress={isRecording ? onStopRecording : onStartRecording}
        disabled={isRecordDisabled}
        style={({ pressed }) => [
          styles.recordButton,
          isRecording ? styles.recordButtonStop : styles.recordButtonStart,
          isRecordDisabled && styles.disabled,
          pressed && !isRecordDisabled && styles.pressed,
        ]}
      >
        <Text style={styles.recordButtonText}>{buttonLabel}</Text>
      </Pressable>

      {audioStatus !== "" && (
        <Text style={styles.statusText}>{audioStatus}</Text>
      )}

      {recordedAudioUrl !== "" && onTogglePlayRecording && (
        <View style={styles.block}>
          <Text style={styles.subLabel}>Play your recording</Text>
          <Pressable
            onPress={onTogglePlayRecording}
            style={({ pressed }) => [
              styles.secondaryButton,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.secondaryButtonText}>
              {isPlayingRecording ? "Pause Recording" : "Play Recording"}
            </Text>
          </Pressable>
        </View>
      )}

      {transcript !== "" && (
        <View style={styles.fullBlock}>
          <Text style={styles.blockHeading}>You said:</Text>
          <View style={styles.transcriptBox}>
            <Text style={styles.blockText}>{transcript}</Text>
          </View>
        </View>
      )}

      {chatReply !== "" && (
        <View style={styles.fullBlock}>
          <Text style={styles.blockHeading}>Maiyu replied:</Text>

          {onChatReplyChange ? (
            <TextInput
              value={chatReply}
              onChangeText={onChatReplyChange}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              placeholder="Edit Maiyu's response here..."
              placeholderTextColor="#9CA3AF"
              style={styles.replyInput}
            />
          ) : (
            <View style={styles.replyReadonlyBox}>
              <Text style={styles.blockText}>{chatReply}</Text>
            </View>
          )}
        </View>
      )}

      {responseAudioUrl !== undefined && responseAudioUrl !== "" && (
        <View style={styles.fullBlock}>
          <Text style={styles.blockHeading}>Listen to Maiyu:</Text>

          <Pressable
            onPress={onReplayResponseAudio}
            disabled={isProcessingAudio || isRecording}
            style={({ pressed }) => [
              styles.replayButton,
              (isProcessingAudio || isRecording) && styles.disabled,
              pressed && !isProcessingAudio && !isRecording && styles.pressed,
            ]}
          >
            <Text style={styles.replayButtonText}>
              {isSpeaking ? "Replay Maiyu's Voice" : "Replay"}
            </Text>
          </Pressable>

          <Text style={styles.hintText}>
            Replays the voice using the current text above.
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    width: "100%",
    maxWidth: 448,
    alignItems: "center",
    gap: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    backgroundColor: "#FFFFFF",
    padding: 18,
  },
  title: {
    fontSize: 20,
    fontWeight: "600",
    color: "#111827",
  },
  recordButton: {
    borderRadius: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  recordButtonStart: {
    backgroundColor: "#2563EB",
  },
  recordButtonStop: {
    backgroundColor: "#DC2626",
  },
  recordButtonText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 16,
  },
  statusText: {
    textAlign: "center",
    fontSize: 14,
    color: "#4B5563",
  },
  block: {
    width: "100%",
    alignItems: "center",
    gap: 8,
  },
  subLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: "#111827",
  },
  secondaryButton: {
    width: "100%",
    alignItems: "center",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    backgroundColor: "#F9FAFB",
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  secondaryButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#111827",
  },
  fullBlock: {
    width: "100%",
    gap: 8,
  },
  blockHeading: {
    fontSize: 15,
    fontWeight: "600",
    color: "#111827",
  },
  transcriptBox: {
    borderRadius: 8,
    backgroundColor: "#F3F4F6",
    padding: 12,
  },
  replyReadonlyBox: {
    borderRadius: 8,
    backgroundColor: "#EFF6FF",
    padding: 12,
  },
  replyInput: {
    minHeight: 96,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#BFDBFE",
    backgroundColor: "#EFF6FF",
    padding: 12,
    fontSize: 15,
    color: "#111827",
  },
  blockText: {
    fontSize: 15,
    color: "#111827",
  },
  replayButton: {
    width: "100%",
    alignItems: "center",
    borderRadius: 8,
    backgroundColor: "#9333EA",
    paddingVertical: 12,
    paddingHorizontal: 20,
  },
  replayButtonText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 15,
  },
  hintText: {
    textAlign: "center",
    fontSize: 12,
    color: "#6B7280",
  },
  disabled: {
    opacity: 0.5,
  },
  pressed: {
    opacity: 0.8,
  },
});
