import { useEffect, useRef, useState } from "react";
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioPlayer,
  useAudioPlayerStatus,
  useAudioRecorder,
  useAudioRecorderState,
} from "expo-audio";

export function useAudioRecording() {
  const audioRecorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recorderState = useAudioRecorderState(audioRecorder, 150);

  const [recordedAudioUri, setRecordedAudioUri] = useState("");
  const [isStartingRecording, setIsStartingRecording] = useState(false);

  const recordingPlayer = useAudioPlayer(null, { updateInterval: 150 });
  const recordingPlayerStatus = useAudioPlayerStatus(recordingPlayer);

  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const startRecording = async (): Promise<void> => {
    if (isStartingRecording || recorderState.isRecording) {
      return;
    }

    setIsStartingRecording(true);

    try {
      const permission = await requestRecordingPermissionsAsync();

      if (!permission.granted) {
        throw new Error("Microphone permission is required to talk to Maiyu.");
      }

      if (recordingPlayerStatus.playing) {
        recordingPlayer.pause();
      }

      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });

      await audioRecorder.prepareToRecordAsync();
      audioRecorder.record();
    } finally {
      if (isMountedRef.current) {
        setIsStartingRecording(false);
      }
    }
  };

  const stopRecording = async (): Promise<string | null> => {
    await audioRecorder.stop();

    await setAudioModeAsync({
      allowsRecording: false,
      playsInSilentMode: true,
    });

    const uri = audioRecorder.uri;

    if (!uri) {
      return null;
    }

    setRecordedAudioUri(uri);
    recordingPlayer.replace({ uri });

    return uri;
  };

  const togglePlayRecording = async () => {
    if (!recordedAudioUri) {
      return;
    }

    if (recordingPlayerStatus.playing) {
      recordingPlayer.pause();
      return;
    }

    await setAudioModeAsync({
      allowsRecording: false,
      playsInSilentMode: true,
    });

    if (
      recordingPlayerStatus.didJustFinish ||
      (recordingPlayerStatus.duration > 0 &&
        recordingPlayerStatus.currentTime >= recordingPlayerStatus.duration)
    ) {
      await recordingPlayer.seekTo(0);
    }

    recordingPlayer.play();
  };

  const clearRecordedAudio = () => {
    if (recordingPlayerStatus.playing) {
      recordingPlayer.pause();
    }
    setRecordedAudioUri("");
  };

  return {
    isRecording: recorderState.isRecording,
    isStartingRecording,
    recordedAudioUri,
    isPlayingRecording: recordingPlayerStatus.playing,
    startRecording,
    stopRecording,
    togglePlayRecording,
    clearRecordedAudio,
  };
}
