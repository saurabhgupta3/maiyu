import { useMemo } from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { WebView } from "react-native-webview";
import type { LiveSessionState } from "@/hooks/useLiveAvatar";

interface LiveAvatarStageProps {
  sessionToken: string;
  sessionState: LiveSessionState;
  isStreamReady: boolean;
  isLoading: boolean;
  error: string;
  onStartSession: () => void | Promise<void>;
  onStopSession: () => void | Promise<void>;
  onLiveEvent: (event: {
    type: string;
    state?: string;
    message?: string;
  }) => void;
}

function buildLiveAvatarHtml(sessionToken: string): string {
  const safeToken = JSON.stringify(sessionToken);

  return `<!DOCTYPE html>
<html>
  <head>
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0" />
    <style>
      html, body {
        margin: 0;
        padding: 0;
        width: 100%;
        height: 100%;
        background: #111827;
        overflow: hidden;
      }
      video {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
    </style>
  </head>
  <body>
    <video id="avatar-video" autoplay playsinline webkit-playsinline></video>
    <script type="module">
      const sendEvent = (payload) => {
        const serialized = JSON.stringify(payload);
        if (window.ReactNativeWebView) {
          window.ReactNativeWebView.postMessage(serialized);
        } else if (window.parent && window.parent !== window) {
          window.parent.postMessage(serialized, "*");
        }
      };

      (async () => {
        try {
          const {
            LiveAvatarSession,
            SessionEvent,
          } = await import("https://cdn.jsdelivr.net/npm/@heygen/liveavatar-web-sdk@0.0.20/+esm");

          const session = new LiveAvatarSession(${safeToken}, {
            autoKeepAlive: true,
          });

          const videoEl = document.getElementById("avatar-video");

          session.on(SessionEvent.SESSION_STATE_CHANGED, (state) => {
            sendEvent({ type: "SESSION_STATE_CHANGED", state: String(state) });
          });

          session.on(SessionEvent.SESSION_STREAM_READY, () => {
            if (videoEl) {
              session.attach(videoEl);
              videoEl.play().catch(() => {});
            }
            sendEvent({ type: "SESSION_STREAM_READY" });
          });

          session.on(SessionEvent.SESSION_DISCONNECTED, () => {
            sendEvent({ type: "SESSION_DISCONNECTED" });
          });

          window.addEventListener("beforeunload", () => {
            session.stop().catch(() => {});
          });

          await session.start();
        } catch (err) {
          sendEvent({
            type: "ERROR",
            message: err && err.message ? err.message : "Could not connect to LiveAvatar.",
          });
        }
      })();
    </script>
  </body>
</html>`;
}

export default function LiveAvatarStage({
  sessionToken,
  sessionState,
  isStreamReady,
  isLoading,
  error,
  onStartSession,
  onStopSession,
  onLiveEvent,
}: LiveAvatarStageProps) {
  const html = useMemo(
    () => (sessionToken ? buildLiveAvatarHtml(sessionToken) : ""),
    [sessionToken],
  );

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Maiyu Live Mode</Text>

      <View style={styles.videoFrame}>
        {sessionToken !== "" && Platform.OS !== "web" && (
          <WebView
            source={{ html }}
            style={styles.webview}
            originWhitelist={["*"]}
            javaScriptEnabled
            domStorageEnabled
            allowsInlineMediaPlayback
            mediaPlaybackRequiresUserAction={false}
            mediaCapturePermissionGrantType="grant"
            onMessage={(event) => {
              try {
                const parsed = JSON.parse(event.nativeEvent.data);
                if (parsed && typeof parsed.type === "string") {
                  onLiveEvent(parsed);
                }
              } catch {
                // Ignore malformed WebView messages.
              }
            }}
          />
        )}

        {sessionToken !== "" && Platform.OS === "web" && (
          <iframe
            title="Maiyu Live Avatar"
            srcDoc={html}
            allow="microphone; camera; autoplay"
            style={{
              width: "100%",
              height: "100%",
              border: "none",
            }}
          />
        )}

        {!isStreamReady && (
          <View style={styles.overlay} pointerEvents="none">
            <Text style={styles.overlayEmoji}>🤖</Text>
            <Text style={styles.overlayText}>
              {isLoading ? "Connecting to Maiyu..." : "Maiyu is waiting for you"}
            </Text>
          </View>
        )}
      </View>

      <View style={styles.statusBox}>
        <Text style={styles.statusText}>Status: {String(sessionState)}</Text>
        {isStreamReady && (
          <Text style={styles.connectedText}>Live connection established</Text>
        )}
      </View>

      {error !== "" && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      <View style={styles.controlsRow}>
        <Pressable
          onPress={onStartSession}
          disabled={isLoading || isStreamReady}
          style={({ pressed }) => [
            styles.button,
            styles.startButton,
            (isLoading || isStreamReady) && styles.disabled,
            pressed && !isLoading && !isStreamReady && styles.pressed,
          ]}
        >
          <Text style={styles.buttonText}>
            {isLoading ? "Connecting..." : "Start Live"}
          </Text>
        </Pressable>

        <Pressable
          onPress={onStopSession}
          disabled={isLoading || (!isStreamReady && sessionToken === "")}
          style={({ pressed }) => [
            styles.button,
            styles.stopButton,
            (isLoading || (!isStreamReady && sessionToken === "")) &&
              styles.disabled,
            pressed &&
              !isLoading &&
              (isStreamReady || sessionToken !== "") &&
              styles.pressed,
          ]}
        >
          <Text style={styles.buttonText}>Stop Live</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    maxWidth: 448,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    backgroundColor: "#FFFFFF",
    padding: 18,
    gap: 14,
  },
  heading: {
    textAlign: "center",
    fontSize: 22,
    fontWeight: "700",
    color: "#111827",
  },
  videoFrame: {
    width: "100%",
    aspectRatio: 3 / 4,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "#111827",
    position: "relative",
  },
  webview: {
    flex: 1,
    backgroundColor: "#111827",
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#111827",
    gap: 10,
  },
  overlayEmoji: {
    fontSize: 44,
  },
  overlayText: {
    fontSize: 14,
    color: "#D1D5DB",
  },
  statusBox: {
    alignItems: "center",
    gap: 4,
  },
  statusText: {
    fontSize: 14,
    color: "#6B7280",
  },
  connectedText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#16A34A",
  },
  errorBox: {
    borderRadius: 8,
    backgroundColor: "#FEF2F2",
    padding: 12,
  },
  errorText: {
    fontSize: 14,
    color: "#DC2626",
  },
  controlsRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 12,
  },
  button: {
    borderRadius: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  startButton: {
    backgroundColor: "#2563EB",
  },
  stopButton: {
    backgroundColor: "#DC2626",
  },
  buttonText: {
    color: "#FFFFFF",
    fontWeight: "600",
    fontSize: 15,
  },
  disabled: {
    opacity: 0.5,
  },
  pressed: {
    opacity: 0.8,
  },
});
