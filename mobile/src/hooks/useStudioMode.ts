import { useEffect, useRef, useState } from "react";

import {
  getApiBaseUrl,
  requestChatReply,
  transcribeRecording,
} from "@/lib/api/voicePipeline";
import { useAudioRecording } from "./useAudioRecording";

export const useStudioMode = (onAvatarReset: () => void) => {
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
  const [avatarVideoUrl, setAvatarVideoUrl] = useState("");

  const pollCanceledRef = useRef(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      pollCanceledRef.current = true;
    };
  }, []);

  const handleCancelVideo = () => {
    pollCanceledRef.current = true;
    setAvatarVideoUrl("");
    onAvatarReset();
    setAudioStatus("Video closed. Maiyu is back.");
  };

  const handleStartRecording = async () => {
    if (isStartingRecording || isRecording || isProcessingAudio) {
      return;
    }

    try {
      pollCanceledRef.current = false;
      clearRecordedAudio();
      setTranscript("");
      setChatReply("");
      setAvatarVideoUrl("");
      setAudioStatus("Listening... Speak now.");
      onAvatarReset();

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
      pollCanceledRef.current = false;

      const baseUrl = getApiBaseUrl();

      setAudioStatus("Converting your voice into text...");
      const spokenText = await transcribeRecording(baseUrl, recordingUri);
      setTranscript(spokenText);

      setAudioStatus("Maiyu is thinking...");
      const reply = await requestChatReply(baseUrl, spokenText);
      setChatReply(reply);

      setAudioStatus("Creating Maiyu's talking video...");
      const avatarResponse = await fetch(`${baseUrl}/api/avatar/generate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ text: reply }),
      });

      const avatarData = await avatarResponse.json().catch(() => null);

      if (!avatarResponse.ok) {
        throw new Error(
          avatarData?.message ||
            "Avatar video generation could not be started.",
        );
      }

      const generationId = avatarData?.generationId;

      if (typeof generationId !== "string" || !generationId.trim()) {
        throw new Error("Sync Labs did not return a generation ID.");
      }

      let videoReady = false;

      for (let attempt = 0; attempt < 60; attempt++) {
        if (pollCanceledRef.current || !isMountedRef.current) {
          return;
        }

        const statusResponse = await fetch(
          `${baseUrl}/api/avatar/status/${encodeURIComponent(generationId)}`,
        );

        const statusData = await statusResponse.json().catch(() => null);

        if (!statusResponse.ok) {
          throw new Error(
            statusData?.message || "Could not check the avatar video status.",
          );
        }

        const status = String(statusData?.status || "").toUpperCase();

        if (status === "COMPLETED") {
          const videoUrl = statusData?.videoUrl;

          if (typeof videoUrl !== "string" || !videoUrl.trim()) {
            throw new Error(
              "Video generation completed, but no video URL was returned.",
            );
          }

          setAvatarVideoUrl(videoUrl);
          setAudioStatus("Maiyu's video is ready.");
          videoReady = true;
          break;
        }

        if (status === "FAILED" || status === "REJECTED") {
          throw new Error(
            statusData?.error || "Sync Labs could not generate the video.",
          );
        }

        setAudioStatus(
          `Creating Maiyu's talking video... (${status || "PROCESSING"})`,
        );

        if (attempt < 59) {
          await new Promise((resolve) => setTimeout(resolve, 10000));
        }
      }

      if (!videoReady && !pollCanceledRef.current) {
        throw new Error(
          `Video generation is still processing. Generation ID: ${generationId}`,
        );
      }
    } catch (error) {
      if (!pollCanceledRef.current) {
        setAudioStatus(
          error instanceof Error
            ? error.message
            : "Something went wrong. Please try again.",
        );
      }
    } finally {
      if (isMountedRef.current) {
        setIsProcessingAudio(false);
      }
    }
  };

  return {
    isRecording,
    isStartingRecording,
    isProcessingAudio,

    audioStatus,
    recordedAudioUrl: recordedAudioUri,
    isPlayingRecording,
    transcript,
    chatReply,
    avatarVideoUrl,

    handleStartRecording,
    handleStopRecording,
    handleTogglePlayRecording: togglePlayRecording,
    handleCancelVideo,
  };
};
