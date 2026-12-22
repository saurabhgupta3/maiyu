import { useState } from "react";
import { requestRecordingPermissionsAsync } from "expo-audio";
import { getApiBaseUrl } from "@/lib/api/voicePipeline";

export type LiveSessionState =
  | "INACTIVE"
  | "CONNECTING"
  | "CONNECTED"
  | "DISCONNECTED";

export const useLiveAvatar = () => {
  const [sessionToken, setSessionToken] = useState("");
  const [sessionState, setSessionState] =
    useState<LiveSessionState>("INACTIVE");
  const [isStreamReady, setIsStreamReady] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const handleStartSession = async () => {
    if (sessionToken || isLoading) {
      return;
    }

    setIsLoading(true);
    setError("");
    setIsStreamReady(false);

    try {
      const micPermission = await requestRecordingPermissionsAsync();
      if (!micPermission.granted) {
        throw new Error(
          "Microphone permission is required for Live mode.",
        );
      }

      const baseUrl = getApiBaseUrl();

      const response = await fetch(`${baseUrl}/api/liveavatar/token`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          data?.message || "Could not create LiveAvatar session.",
        );
      }

      const token = data?.sessionToken;

      if (typeof token !== "string" || !token) {
        throw new Error("LiveAvatar session token was not returned.");
      }

      setSessionState("CONNECTING");
      setSessionToken(token);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not start LiveAvatar session.",
      );
      setSessionToken("");
      setIsStreamReady(false);
      setSessionState("DISCONNECTED");
      setIsLoading(false);
    }
  };

  const handleStopSession = async () => {
    setSessionToken("");
    setIsStreamReady(false);
    setIsLoading(false);
    setSessionState("DISCONNECTED");
  };

  const handleLiveEvent = (event: {
    type: string;
    state?: string;
    message?: string;
  }) => {
    if (event.type === "SESSION_STATE_CHANGED" && event.state) {
      const upper = event.state.toUpperCase();
      if (
        upper === "INACTIVE" ||
        upper === "CONNECTING" ||
        upper === "CONNECTED" ||
        upper === "DISCONNECTED"
      ) {
        setSessionState(upper);
      }
      return;
    }

    if (event.type === "SESSION_STREAM_READY") {
      setIsStreamReady(true);
      setIsLoading(false);
      setSessionState("CONNECTED");
      return;
    }

    if (event.type === "SESSION_DISCONNECTED") {
      setIsStreamReady(false);
      setIsLoading(false);
      setSessionToken("");
      setSessionState("DISCONNECTED");
      return;
    }

    if (event.type === "ERROR") {
      setError(event.message || "Could not connect to LiveAvatar.");
      setIsStreamReady(false);
      setIsLoading(false);
      setSessionToken("");
      setSessionState("DISCONNECTED");
    }
  };

  return {
    sessionToken,
    sessionState,
    isStreamReady,
    isLoading,
    error,
    handleStartSession,
    handleStopSession,
    handleLiveEvent,
  };
};
