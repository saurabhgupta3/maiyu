import { useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Speech from "expo-speech";

import AvatarStage from "@/components/maiyu/AvatarStage";
import ModeSelector from "@/components/maiyu/ModeSelector";
import SecretUnlockModal from "@/components/maiyu/SecretUnlockModal";
import VoiceControls from "@/components/maiyu/VoiceControls";
import { useInstantMode } from "@/hooks/useInstantMode";
import { useStudioMode } from "@/hooks/useStudioMode";
import { getApiBaseUrl } from "@/lib/api/voicePipeline";
import {
  getCharacterAssetKey,
  getCharacterFrames,
  type AvatarFrameKey,
  type CharacterPose,
} from "@/lib/avatar/avatarAssets";
import type {
  CharacterId,
  ConversationMode,
  UnlockedCharacter,
} from "@/types/maiyu";

const MAIYU_LOGO = require("../../assets/images/splash-icon.png");

const FEMALE_VOICE_PATTERN =
  /\bfemale\b|sfg|tpf|tpc|iob|iog|gba|gbc|aua|auc|ena|ene|zira|samantha|susan|karen|victoria|aria|jenny|tessa|moira|martha|veena|kate|serena|catherine|allison|ava|nicky/i;

const MALE_VOICE_PATTERN =
  /\bmale\b|tpd|iom|iol|gbd|rjs|aub|aud|enc|end|david|mark|daniel|alex|guy|aaron|arthur|oliver|rishi|fred|gordon|ryan|liam|george|james/i;

function pickGreetingVoice(
  voices: Speech.Voice[],
  isFemale: boolean,
): Speech.Voice | undefined {
  const englishVoices = voices.filter((voice) =>
    voice.language.toLowerCase().startsWith("en"),
  );

  const pattern = isFemale ? FEMALE_VOICE_PATTERN : MALE_VOICE_PATTERN;
  const excludePattern = isFemale ? MALE_VOICE_PATTERN : FEMALE_VOICE_PATTERN;

  return (
    englishVoices.find((voice) => {
      const label = `${voice.name} ${voice.identifier}`;
      return pattern.test(label) && !excludePattern.test(label);
    }) ??
    englishVoices.find((voice) => {
      const label = `${voice.name} ${voice.identifier}`;
      return pattern.test(label);
    })
  );
}

export default function HomeScreen() {
  const [message, setMessage] = useState("");
  const [selectedCharacter, setSelectedCharacter] =
    useState<CharacterId>("male");
  const [unlockedCharacters, setUnlockedCharacters] = useState<
    UnlockedCharacter[]
  >([]);
  const [isUnlockModalOpen, setIsUnlockModalOpen] = useState(false);
  const [isInstantBlinking, setIsInstantBlinking] = useState(false);
  const [selectedMode, setSelectedMode] =
    useState<ConversationMode>("instant");
  const [greetingPose, setGreetingPose] = useState<CharacterPose | null>(null);

  // Opening animation
  const [showIntro, setShowIntro] = useState(true);
  const introOpacity = useRef(new Animated.Value(0)).current;
  const introScale = useRef(new Animated.Value(0.85)).current;
  const progress = useRef(new Animated.Value(0)).current;

  const activeGreetingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const activeGreetingFallbackRef = useRef<ReturnType<
    typeof setTimeout
  > | null>(null);
  const headingTapCountRef = useRef(0);
  const headingTapResetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const skipNextOutsideResetRef = useRef(false);
  const availableVoicesRef = useRef<Speech.Voice[]>([]);

  useEffect(() => {
    let mounted = true;

    Speech.getAvailableVoicesAsync()
      .then((voices) => {
        if (mounted) {
          availableVoicesRef.current = voices;
        }
      })
      .catch(() => {
        // Ignore if voices cannot be queried ahead of time.
      });

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const logoAnimation = Animated.parallel([
      Animated.timing(introOpacity, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.spring(introScale, {
        toValue: 1,
        speed: 12,
        bounciness: 3,
        useNativeDriver: true,
      }),
    ]);

    const progressAnimation = Animated.timing(progress, {
      toValue: 1,
      duration: 1700,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    });

    logoAnimation.start();
    progressAnimation.start();

    const timer = setTimeout(() => {
      setShowIntro(false);
    }, 1900);

    return () => {
      clearTimeout(timer);
      logoAnimation.stop();
      progressAnimation.stop();
    };
  }, [introOpacity, introScale, progress]);

  const progressWidth = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ["0%", "100%"],
  });

  // --------------------------------
  // STUDIO MODE
  // --------------------------------

  const {
    isRecording: studioIsRecording,
    isStartingRecording: studioIsStartingRecording,
    isProcessingAudio: studioIsProcessingAudio,
    audioStatus: studioAudioStatus,
    recordedAudioUrl: studioRecordedAudioUrl,
    isPlayingRecording: studioIsPlayingRecording,
    transcript: studioTranscript,
    chatReply: studioChatReply,
    avatarVideoUrl,
    handleStartRecording: startStudioRecording,
    handleStopRecording: stopStudioRecording,
    handleTogglePlayRecording: toggleStudioPlayRecording,
    handleCancelVideo,
  } = useStudioMode(() => {
    setGreetingPose(null);
  });

  // --------------------------------
  // INSTANT MODE
  // --------------------------------

  const {
    isRecording: instantIsRecording,
    isStartingRecording: instantIsStartingRecording,
    isProcessingAudio: instantIsProcessingAudio,
    audioStatus: instantAudioStatus,
    recordedAudioUrl: instantRecordedAudioUrl,
    isPlayingRecording: instantIsPlayingRecording,
    transcript: instantTranscript,
    chatReply: instantChatReply,
    speechAudioUrl,
    isSpeaking: instantIsSpeaking,
    mouthImage: instantMouthImage,
    speechDuration: instantSpeechDuration,
    handleStartRecording: startInstantRecording,
    handleStopRecording: stopInstantRecording,
    handleTogglePlayRecording: toggleInstantPlayRecording,
    handleStopSpeech,
    handleReplaySpeech,
    handleChatReplyChange,
  } = useInstantMode(selectedCharacter);

  // --------------------------------
  // INSTANT AVATAR BLINK ANIMATION
  // --------------------------------

  useEffect(() => {
    if (selectedMode !== "instant" || !instantIsSpeaking) {
      return;
    }

    const blinkTimers: ReturnType<typeof setTimeout>[] = [];
    let fallbackBlinkInterval: ReturnType<typeof setInterval> | undefined;

    const blinkAt = (delay: number) => {
      const timer = setTimeout(() => {
        setIsInstantBlinking(true);

        const closeEyesTimer = setTimeout(() => {
          setIsInstantBlinking(false);
        }, 160);

        blinkTimers.push(closeEyesTimer);
      }, Math.max(0, delay));

      blinkTimers.push(timer);
    };

    const reply = instantChatReply.trim();
    const sentenceEndings = reply
      ? Array.from(reply.matchAll(/[.!?।॥]+(?=\s|$)/g))
      : [];

    if (instantSpeechDuration > 0 && sentenceEndings.length > 0) {
      sentenceEndings.forEach((match) => {
        const characterPosition = (match.index ?? 0) + match[0].length;
        const estimatedTime =
          (characterPosition / reply.length) * instantSpeechDuration;

        if (
          estimatedTime > 0.35 &&
          estimatedTime < instantSpeechDuration - 0.15
        ) {
          blinkAt(estimatedTime * 1000);
        }
      });
    } else {
      fallbackBlinkInterval = setInterval(() => {
        setIsInstantBlinking(true);

        const closeEyesTimer = setTimeout(() => {
          setIsInstantBlinking(false);
        }, 160);

        blinkTimers.push(closeEyesTimer);
      }, 5000);
    }

    return () => {
      blinkTimers.forEach(clearTimeout);
      if (fallbackBlinkInterval) {
        clearInterval(fallbackBlinkInterval);
      }
      setIsInstantBlinking(false);
    };
  }, [
    selectedMode,
    selectedCharacter,
    instantIsSpeaking,
    instantChatReply,
    instantSpeechDuration,
  ]);

  // --------------------------------
  // SECRET CHARACTER UNLOCK TRIGGER
  // --------------------------------

  const resetHeadingTaps = () => {
    headingTapCountRef.current = 0;

    if (headingTapResetTimerRef.current) {
      clearTimeout(headingTapResetTimerRef.current);
      headingTapResetTimerRef.current = null;
    }
  };

  useEffect(() => {
    if (selectedMode !== "instant") {
      resetHeadingTaps();
    }

    return () => {
      resetHeadingTaps();
    };
  }, [selectedMode]);

  const handleHeadingPress = () => {
    skipNextOutsideResetRef.current = true;

    if (headingTapResetTimerRef.current) {
      clearTimeout(headingTapResetTimerRef.current);
    }

    const nextCount = headingTapCountRef.current + 1;

    if (nextCount >= 3) {
      resetHeadingTaps();
      setIsUnlockModalOpen(true);
      return;
    }

    headingTapCountRef.current = nextCount;
    headingTapResetTimerRef.current = setTimeout(() => {
      resetHeadingTaps();
    }, 1500);
  };

  const handleOutsideTouch = () => {
    if (skipNextOutsideResetRef.current) {
      skipNextOutsideResetRef.current = false;
      return;
    }

    if (headingTapCountRef.current > 0) {
      resetHeadingTaps();
    }
  };

  const handleCharacterUnlocked = (unlocked: UnlockedCharacter) => {
    setUnlockedCharacters((prev) => {
      if (prev.some((item) => item.id === unlocked.id)) {
        return prev;
      }

      return [...prev, unlocked];
    });
  };

  // --------------------------------
  // CHARACTER & MODE SWITCHING
  // --------------------------------

  const handleCharacterChange = (character: CharacterId) => {
    resetHeadingTaps();

    if (selectedCharacter === character) {
      return;
    }

    handleStopSpeech();
    setIsInstantBlinking(false);
    setGreetingPose(null);
    setSelectedCharacter(character);
  };

  const isModeBusy =
    studioIsRecording ||
    studioIsStartingRecording ||
    studioIsProcessingAudio ||
    instantIsRecording ||
    instantIsStartingRecording ||
    instantIsProcessingAudio;

  const handleModeChange = (mode: ConversationMode) => {
    resetHeadingTaps();

    if (isModeBusy) {
      return;
    }

    if (selectedMode === "studio" && avatarVideoUrl) {
      handleCancelVideo();
    }

    if (selectedMode === "instant") {
      handleStopSpeech();
    }

    setIsInstantBlinking(false);
    setGreetingPose(null);
    setSelectedMode(mode);
  };

  // --------------------------------
  // EXISTING MESSAGE ENDPOINT
  // --------------------------------

  const handleClick = async () => {
    resetHeadingTaps();

    try {
      const baseUrl = getApiBaseUrl();
      const response = await fetch(`${baseUrl}/api/msg`);
      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(data?.message || "API request failed.");
      }

      setMessage(data.message);
    } catch {
      setMessage("Something went wrong.");
    }
  };

  // --------------------------------
  // ACTIVE BUTTON
  // --------------------------------

  const handleActiveClick = () => {
    resetHeadingTaps();

    if (activeGreetingTimerRef.current) {
      clearTimeout(activeGreetingTimerRef.current);
    }

    if (activeGreetingFallbackRef.current) {
      clearTimeout(activeGreetingFallbackRef.current);
    }

    Speech.stop();

    const character: CharacterId =
      selectedMode === "instant" ? selectedCharacter : "male";
    const isFemaleCharacter = character !== "male";

    setIsInstantBlinking(false);
    setGreetingPose("blink");

    activeGreetingTimerRef.current = setTimeout(async () => {
      setGreetingPose("hi");

      let voices = availableVoicesRef.current;
      if (voices.length === 0) {
        try {
          voices = await Speech.getAvailableVoicesAsync();
          availableVoicesRef.current = voices;
        } catch {
          voices = [];
        }
      }

      const preferredVoice = pickGreetingVoice(voices, isFemaleCharacter);

      const resetGreeting = () => {
        if (activeGreetingFallbackRef.current) {
          clearTimeout(activeGreetingFallbackRef.current);
          activeGreetingFallbackRef.current = null;
        }
        setGreetingPose(null);
      };

      Speech.speak("Hi", {
        language: preferredVoice?.language ?? "en-US",
        voice: preferredVoice?.identifier,
        rate: 0.85,
        pitch: isFemaleCharacter ? 1.05 : preferredVoice ? 0.9 : 0.72,
        volume: 1,
        onDone: resetGreeting,
        onStopped: resetGreeting,
        onError: resetGreeting,
      });

      activeGreetingFallbackRef.current = setTimeout(resetGreeting, 2500);
    }, 200);
  };

  useEffect(() => {
    return () => {
      if (activeGreetingTimerRef.current) {
        clearTimeout(activeGreetingTimerRef.current);
      }

      if (activeGreetingFallbackRef.current) {
        clearTimeout(activeGreetingFallbackRef.current);
      }

      Speech.stop();
    };
  }, []);

  // Derive current character frames and active frame cleanly during render
  const effectiveBlinking =
    selectedMode === "instant" && instantIsSpeaking && isInstantBlinking;

  const stageCharacter: CharacterId =
    selectedMode === "instant" ? selectedCharacter : "male";

  const avatarCharacterKey = getCharacterAssetKey(
    stageCharacter,
    unlockedCharacters,
  );
  const avatarFrames = getCharacterFrames(
    stageCharacter,
    unlockedCharacters,
  );

  const activeAvatarFrame: AvatarFrameKey = greetingPose
    ? `pose:${greetingPose}`
    : selectedMode !== "instant"
      ? "pose:person"
      : !instantIsSpeaking
        ? "pose:person"
        : effectiveBlinking
          ? "pose:blink"
          : `mouth:${instantMouthImage}`;

  // Branded opening screen
  if (showIntro) {
    return (
      <View style={styles.introContainer}>
        <Animated.Image
          source={MAIYU_LOGO}
          resizeMode="contain"
          style={[
            styles.introLogo,
            {
              opacity: introOpacity,
              transform: [{ scale: introScale }],
            },
          ]}
        />

        <Text style={styles.startingText}>
          Starting Maiyu
          <Text style={styles.ellipsis}>...</Text>
        </Text>

        <View style={styles.progressTrack}>
          <Animated.View
            style={[styles.progressFill, { width: progressWidth }]}
          />
        </View>

        <Text style={styles.loadingHint}>Getting things ready</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
          onTouchStart={handleOutsideTouch}
        >
          <Text style={styles.title}>Maiyu — AI Talker</Text>

          <Text style={styles.subtitle}>
            Talk naturally with Maiyu, an interactive AI talker.
          </Text>

          {/* MODE SELECTOR */}
          <ModeSelector
            selectedMode={selectedMode}
            onModeChange={handleModeChange}
            disabled={isModeBusy}
          />

          <Pressable
            style={({ pressed }) => [
              styles.button,
              pressed && styles.buttonPressed,
            ]}
            onPress={handleClick}
          >
            <Text style={styles.buttonText}>How to use</Text>
          </Pressable>

          {/* CHARACTER SELECTOR */}
          {selectedMode === "instant" && (
            <View style={styles.characterSection}>
              <Text
                onPress={handleHeadingPress}
                suppressHighlighting
                style={styles.characterHeading}
              >
                Choose your Maiyu
              </Text>

              <View style={styles.characterGrid}>
                {/* MALE */}
                <Pressable
                  onPress={() => handleCharacterChange("male")}
                  accessibilityRole="button"
                  accessibilityState={{
                    selected: selectedCharacter === "male",
                  }}
                  style={[
                    styles.characterCard,
                    selectedCharacter === "male"
                      ? styles.characterCardSelected
                      : styles.characterCardDefault,
                  ]}
                >
                  <Text style={styles.characterName}>Male</Text>
                  <Text style={styles.characterSubtitle}>Original Maiyu</Text>
                  {selectedCharacter === "male" && (
                    <Text style={styles.characterSelected}>Selected</Text>
                  )}
                </Pressable>

                {/* FEMALE */}
                <Pressable
                  onPress={() => handleCharacterChange("female")}
                  accessibilityRole="button"
                  accessibilityState={{
                    selected: selectedCharacter === "female",
                  }}
                  style={[
                    styles.characterCard,
                    selectedCharacter === "female"
                      ? styles.characterCardSelected
                      : styles.characterCardDefault,
                  ]}
                >
                  <Text style={styles.characterName}>Female</Text>
                  <Text style={styles.characterSubtitle}>New Maiyu</Text>
                  {selectedCharacter === "female" && (
                    <Text style={styles.characterSelected}>Selected</Text>
                  )}
                </Pressable>

                {unlockedCharacters.map((character) => {
                  const isSelected = selectedCharacter === character.id;

                  return (
                    <Pressable
                      key={character.id}
                      onPress={() => handleCharacterChange(character.id)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isSelected }}
                      style={[
                        styles.characterCard,
                        isSelected
                          ? styles.characterCardSelected
                          : styles.characterCardDefault,
                      ]}
                    >
                      <Text style={styles.characterName}>{character.name}</Text>
                      <Text style={styles.characterSubtitle}>
                        {character.subtitle}
                      </Text>
                      {isSelected && (
                        <Text style={styles.characterSelected}>Selected</Text>
                      )}
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}

          {/* SHARED AVATAR DISPLAY */}
          <AvatarStage
            characterKey={avatarCharacterKey}
            frames={avatarFrames}
            activeFrame={activeAvatarFrame}
            avatarVideoUrl={selectedMode === "studio" ? avatarVideoUrl : ""}
            onCancelVideo={handleCancelVideo}
          />

          {/* ACTIVE BUTTON */}
          <Pressable
            style={({ pressed }) => [
              styles.button,
              greetingPose !== null && styles.buttonDisabled,
              pressed && styles.buttonPressed,
            ]}
            onPress={handleActiveClick}
            disabled={greetingPose !== null}
          >
            <Text style={styles.buttonText}>
              {greetingPose !== null ? "Active..." : "Active"}
            </Text>
          </Pressable>

          {message !== "" && <Text style={styles.message}>{message}</Text>}

          {/* INSTANT MODE */}
          {selectedMode === "instant" && (
            <VoiceControls
              isRecording={instantIsRecording}
              isStartingRecording={instantIsStartingRecording}
              isProcessingAudio={instantIsProcessingAudio}
              audioStatus={instantAudioStatus}
              recordedAudioUrl={instantRecordedAudioUrl}
              isPlayingRecording={instantIsPlayingRecording}
              transcript={instantTranscript}
              chatReply={instantChatReply}
              responseAudioUrl={speechAudioUrl}
              isSpeaking={instantIsSpeaking}
              onStartRecording={startInstantRecording}
              onStopRecording={stopInstantRecording}
              onTogglePlayRecording={toggleInstantPlayRecording}
              onReplayResponseAudio={handleReplaySpeech}
              onChatReplyChange={handleChatReplyChange}
            />
          )}

          {/* STUDIO MODE */}
          {selectedMode === "studio" && (
            <VoiceControls
              isRecording={studioIsRecording}
              isStartingRecording={studioIsStartingRecording}
              isProcessingAudio={studioIsProcessingAudio}
              audioStatus={studioAudioStatus}
              recordedAudioUrl={studioRecordedAudioUrl}
              isPlayingRecording={studioIsPlayingRecording}
              transcript={studioTranscript}
              chatReply={studioChatReply}
              onStartRecording={startStudioRecording}
              onStopRecording={stopStudioRecording}
              onTogglePlayRecording={toggleStudioPlayRecording}
              onReplayResponseAudio={() => {}}
            />
          )}
        </ScrollView>

        <SecretUnlockModal
          visible={isUnlockModalOpen}
          onClose={() => setIsUnlockModalOpen(false)}
          onUnlock={handleCharacterUnlocked}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  scrollView: {
    flex: 1,
  },
  introContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#000000",
    paddingHorizontal: 24,
  },
  introLogo: {
    width: 155,
    height: 155,
    marginBottom: 28,
  },
  startingText: {
    fontSize: 18,
    fontWeight: "600",
    color: "#0369A1",
    marginBottom: 18,
    letterSpacing: 0.3,
  },
  ellipsis: {
    color: "#0284C7",
  },
  progressTrack: {
    width: 220,
    height: 5,
    borderRadius: 999,
    backgroundColor: "#DCEFFB",
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: "#0284C7",
    borderRadius: 999,
  },
  loadingHint: {
    marginTop: 12,
    fontSize: 13,
    color: "#64748B",
  },
  container: {
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 16,
    paddingTop: 24,
    paddingBottom: 40,
    gap: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    textAlign: "center",
    color: "#111827",
  },
  subtitle: {
    fontSize: 18,
    textAlign: "center",
    lineHeight: 26,
    maxWidth: 380,
    color: "#1F2937",
  },
  button: {
    backgroundColor: "#22C55E",
    borderWidth: 1,
    borderColor: "#22C55E",
    borderRadius: 8,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  buttonPressed: {
    opacity: 0.7,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: "#A855F7",
    fontSize: 16,
    fontWeight: "bold",
  },
  characterSection: {
    width: "100%",
    maxWidth: 448,
    gap: 12,
  },
  characterHeading: {
    textAlign: "center",
    fontSize: 18,
    fontWeight: "600",
    color: "#111827",
  },
  characterGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 12,
  },
  characterCard: {
    width: "48%",
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    alignItems: "center",
  },
  characterCardDefault: {
    borderColor: "#D1D5DB",
    backgroundColor: "#FFFFFF",
  },
  characterCardSelected: {
    borderColor: "#16A34A",
    backgroundColor: "#F0FDF4",
    borderWidth: 2,
  },
  characterName: {
    fontSize: 18,
    fontWeight: "600",
    color: "#111827",
  },
  characterSubtitle: {
    marginTop: 4,
    fontSize: 12,
    color: "#4B5563",
  },
  characterSelected: {
    marginTop: 8,
    fontSize: 12,
    fontWeight: "600",
    color: "#15803D",
  },
  message: {
    fontSize: 18,
    textAlign: "center",
    lineHeight: 26,
    maxWidth: 380,
    color: "#111827",
  },
});
