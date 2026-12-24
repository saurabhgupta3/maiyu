import { Platform } from "react-native";
import { File } from "expo-file-system";

export function getApiBaseUrl(): string {
  const apiUrl = process.env.EXPO_PUBLIC_API_URL;

  if (!apiUrl || !apiUrl.trim()) {
    throw new Error("EXPO_PUBLIC_API_URL is not configured.");
  }

  return apiUrl.replace(/\/+$/, "");
}

function getMimeTypeForUri(uri: string): { ext: string; mimeType: string } {
  const cleanPath = uri.split("?")[0] ?? "";
  const rawExt = cleanPath.split(".").pop()?.toLowerCase() || "m4a";

  if (rawExt === "wav") {
    return { ext: "wav", mimeType: "audio/wav" };
  }
  if (rawExt === "mp3") {
    return { ext: "mp3", mimeType: "audio/mpeg" };
  }
  if (rawExt === "ogg") {
    return { ext: "ogg", mimeType: "audio/ogg" };
  }
  if (rawExt === "webm") {
    return { ext: "webm", mimeType: "audio/webm" };
  }
  if (rawExt === "mp4") {
    return { ext: "mp4", mimeType: "audio/mp4" };
  }

  return { ext: "m4a", mimeType: "audio/m4a" };
}

export async function transcribeRecording(
  baseUrl: string,
  recordingUri: string,
): Promise<string> {
  const formData = new FormData();

  if (Platform.OS === "web") {
    const audioResponse = await fetch(recordingUri);
    const audioBlob = await audioResponse.blob();
    const audioType = audioBlob.type.toLowerCase();
    const extension = audioType.includes("mp4")
      ? "m4a"
      : audioType.includes("ogg")
        ? "ogg"
        : "webm";

    formData.append("audio", audioBlob, `recording.${extension}`);
  } else {
    const { ext, mimeType } = getMimeTypeForUri(recordingUri);
    const audioFile = new File(recordingUri);
    const resolvedType =
      audioFile.type && audioFile.type.startsWith("audio/")
        ? audioFile.type
        : mimeType;

    formData.append("audio", {
      name: audioFile.name || `recording.${ext}`,
      type: resolvedType,
      bytes: () => audioFile.bytes(),
    } as unknown as Blob);
  }

  const response = await fetch(`${baseUrl}/api/transcribe`, {
    method: "POST",
    body: formData,
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(data?.message || "Speech transcription failed.");
  }

  const transcript = data?.transcript;

  if (typeof transcript !== "string" || !transcript.trim()) {
    throw new Error("No speech was recognized. Please try again.");
  }

  return transcript;
}

export async function requestChatReply(
  baseUrl: string,
  message: string,
): Promise<string> {
  const response = await fetch(`${baseUrl}/api/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ message }),
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(data?.message || "Could not get a response from Maiyu.");
  }

  const reply = typeof data?.reply === "string" ? data.reply : data?.msg;

  if (typeof reply !== "string" || !reply.trim()) {
    throw new Error("Maiyu returned an empty response.");
  }

  return reply;
}
