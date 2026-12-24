import { useEffect, useRef, useState } from "react";
import { Platform } from "react-native";
import { File, Paths } from "expo-file-system";
import {
  setAudioModeAsync,
  useAudioPlayer,
  useAudioPlayerStatus,
} from "expo-audio";

import { parseDevanagari } from "@/lib/hindi-parser/parser";
import { getMouthImageForUnit } from "@/lib/avatar/imageMap";
import type { MouthImage } from "@/lib/avatar/imageMap";
import {
  getApiBaseUrl,
  requestChatReply,
  transcribeRecording,
} from "@/lib/api/voicePipeline";
import type { CharacterId } from "@/types/maiyu";
import { useAudioRecording } from "./useAudioRecording";

const MOUTH_SWITCH_INTERVAL_MS = 210;

export const useInstantMode = (character: CharacterId) => {
  const {
    isRecording,
    isStartingRecording,
    recordedAudioUri,
    isPlayingRecording,
    startRecording,
    stopRecording,
    togglePlayRecording,
    clearRecordedAudio,
  } = useAudioRecording();

  const [isProcessingAudio, setIsProcessingAudio] = useState(false);
  const [audioStatus, setAudioStatus] = useState("");
  const [transcript, setTranscript] = useState("");
  const [chatReply, setChatReply] = useState("");
  const [speechAudioUrl, setSpeechAudioUrl] = useState("");
  const [mouthImage, setMouthImage] = useState<MouthImage>("mouth_neutral.png");

  const speechPlayer = useAudioPlayer(null, { updateInterval: 80 });
  const speechStatus = useAudioPlayerStatus(speechPlayer);

  const cachedSpeechFileRef = useRef<File | null>(null);
  const webSpeechObjectUrlRef = useRef<string | null>(null);
  const lastMouthSwitchTimeRef = useRef(0);
  const wasPlayingRef = useRef(false);
  const characterRef = useRef<CharacterId>(character);

  useEffect(() => {
    characterRef.current = character;
  }, [character]);

  const cleanupSpeechFile = () => {
    if (cachedSpeechFileRef.current) {
      try {
        if (cachedSpeechFileRef.current.exists) {
          cachedSpeechFileRef.current.delete();
        }
      } catch {
        // Ignore cache file cleanup errors.
      }
      cachedSpeechFileRef.current = null;
    }

    if (webSpeechObjectUrlRef.current && Platform.OS === "web") {
      URL.revokeObjectURL(webSpeechObjectUrlRef.current);
      webSpeechObjectUrlRef.current = null;
    }
  };

  const clearSpeechAudio = () => {
    speechPlayer.pause();
    setMouthImage("mouth_neutral.png");
    cleanupSpeechFile();
    setSpeechAudioUrl("");
  };

  const playSpeechFromResponse = async (speechResponse: Response) => {
    const audioArrayBuffer = await speechResponse.arrayBuffer();

    if (audioArrayBuffer.byteLength === 0) {
      throw new Error("Maiyu's voice response was empty.");
    }

    cleanupSpeechFile();

    let playableUri = "";

    if (Platform.OS === "web") {
      const blob = new Blob([audioArrayBuffer], { type: "audio/wav" });
      playableUri = URL.createObjectURL(blob);
      webSpeechObjectUrlRef.current = playableUri;
    } else {
      const speechFile = new File(
        Paths.cache,
        `maiyu-speech-${Date.now()}.wav`,
      );
      speechFile.create({ overwrite: true });
      speechFile.write(new Uint8Array(audioArrayBuffer));
      cachedSpeechFileRef.current = speechFile;
      playableUri = speechFile.uri;
    }

    setSpeechAudioUrl(playableUri);

    await setAudioModeAsync({
      allowsRecording: false,
      playsInSilentMode: true,
    });

    speechPlayer.replace({ uri: playableUri });
    await speechPlayer.seekTo(0);
    speechPlayer.play();
  };

  const generateAndPlaySpeech = async (text: string) => {
    const baseUrl = getApiBaseUrl();

    const speechResponse = await fetch(`${baseUrl}/api/speak`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        text,
        character: characterRef.current,
      }),
    });

    if (!speechResponse.ok) {
      const errorData = await speechResponse.json().catch(() => null);
      throw new Error(
        errorData?.message || "Could not generate Maiyu's voice.",
      );
    }

    await playSpeechFromResponse(speechResponse);
  };

  const handleStartRecording = async () => {
    if (isStartingRecording || isRecording || isProcessingAudio) {
      return;
    }

    try {
      clearSpeechAudio();
      clearRecordedAudio();
      setTranscript("");
      setChatReply("");
      setAudioStatus("Listening... Speak now.");

      await startRecording();
    } catch (error) {
      setAudioStatus(
        error instanceof Error
          ? error.message
          : "Microphone access denied or unavailable.",
      );
    }
  };

  const handleStopRecording = async () => {
    if (!isRecording || isProcessingAudio) {
      return;
    }

    setAudioStatus("Preparing your recording...");

    try {
      const recordingUri = await stopRecording();

      if (!recordingUri) {
        setAudioStatus("No audio was captured. Please try again.");
        return;
      }

      setIsProcessingAudio(true);
      setTranscript("");
      setChatReply("");

      const baseUrl = getApiBaseUrl();

      setAudioStatus("Converting your voice into text...");
      const spokenText = await transcribeRecording(baseUrl, recordingUri);
      setTranscript(spokenText);

      setAudioStatus("Maiyu is thinking...");
      const reply = await requestChatReply(baseUrl, spokenText);
      setChatReply(reply);

      setAudioStatus("Generating Maiyu's voice...");
      await generateAndPlaySpeech(reply);

      setAudioStatus("Maiyu is speaking...");
    } catch (error) {
      setAudioStatus(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setIsProcessingAudio(false);
    }
  };

  const handleStopSpeech = () => {
    speechPlayer.pause();
    setMouthImage("mouth_neutral.png");
  };

  const handleReplaySpeech = async () => {
    const textToSpeak = chatReply.trim();

    if (!textToSpeak || isProcessingAudio || isRecording) {
      return;
    }

    try {
      setAudioStatus("Generating Maiyu's voice...");
      await generateAndPlaySpeech(textToSpeak);
      setAudioStatus("Playing your edited response...");
    } catch (error) {
      setAudioStatus(
        error instanceof Error
          ? error.message
          : "Could not generate Maiyu's voice.",
      );
    }
  };

  // Sync Devanagari lip-sync mouth frames and speech status with playback.
  useEffect(() => {
    if (!speechStatus.playing) {
      setMouthImage("mouth_neutral.png");

      if (wasPlayingRef.current && speechStatus.didJustFinish) {
        setAudioStatus("Maiyu finished speaking.");
      }

      wasPlayingRef.current = false;
      return;
    }

    wasPlayingRef.current = true;

    const speechUnits = parseDevanagari(chatReply).filter(
      (unit) => unit.type !== "other",
    );

    if (
      speechUnits.length === 0 ||
      !speechStatus.duration ||
      !Number.isFinite(speechStatus.duration)
    ) {
      setMouthImage("mouth_neutral.png");
      return;
    }

    const now = Date.now();
    if (now - lastMouthSwitchTimeRef.current < MOUTH_SWITCH_INTERVAL_MS) {
      return;
    }

    lastMouthSwitchTimeRef.current = now;

    const progress = Math.min(
      speechStatus.currentTime / speechStatus.duration,
      0.999,
    );
    const unitIndex = Math.floor(progress * speechUnits.length);
    const currentUnit = speechUnits[unitIndex];

    setMouthImage(
      currentUnit ? getMouthImageForUnit(currentUnit) : "mouth_neutral.png",
    );
  }, [
    speechStatus.playing,
    speechStatus.currentTime,
    speechStatus.duration,
    speechStatus.didJustFinish,
    chatReply,
  ]);

  useEffect(() => {
    return () => {
      cleanupSpeechFile();
    };
  }, []);

  return {
    isRecording,
    isStartingRecording,
    isProcessingAudio,
    audioStatus,
    recordedAudioUrl: recordedAudioUri,
    isPlayingRecording,
    transcript,
    chatReply,
    speechAudioUrl,

    isSpeaking: speechStatus.playing,
    mouthImage,
    speechDuration: speechStatus.duration || 0,

    handleStartRecording,
    handleStopRecording,
    handleTogglePlayRecording: togglePlayRecording,
    handleStopSpeech,
    handleReplaySpeech,
    handleChatReplyChange: setChatReply,
  };
};
