import { useState } from "react";
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { getApiBaseUrl } from "@/lib/api/voicePipeline";
import type { UnlockedCharacter } from "@/types/maiyu";

interface SecretUnlockModalProps {
  visible: boolean;
  onClose: () => void;
  onUnlock: (character: UnlockedCharacter) => void;
}

export default function SecretUnlockModal({
  visible,
  onClose,
  onUnlock,
}: SecretUnlockModalProps) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleClose = () => {
    if (isSubmitting) {
      return;
    }
    setPassword("");
    setError("");
    onClose();
  };

  const handleSubmit = async () => {
    if (!password) {
      setError("Please enter a password.");
      return;
    }

    let baseUrl = "";
    try {
      baseUrl = getApiBaseUrl();
    } catch {
      setError("API URL is not configured.");
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      const response = await fetch(`${baseUrl}/api/characters/unlock`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ password }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok || !data?.character) {
        setError(data?.message || "Incorrect password.");
        return;
      }

      setPassword("");
      setError("");
      onUnlock(data.character as UnlockedCharacter);
      onClose();
    } catch {
      setError("Could not verify password. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <Pressable
        style={styles.backdrop}
        onPress={handleClose}
      >
        <Pressable
          style={styles.card}
          onPress={(event) => event.stopPropagation()}
        >
          <Text style={styles.title}>Enter Password</Text>

          <TextInput
            value={password}
            onChangeText={(text) => {
              setPassword(text);
              if (error) {
                setError("");
              }
            }}
            placeholder="Password"
            placeholderTextColor="#9CA3AF"
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            autoFocus
            editable={!isSubmitting}
            onSubmitEditing={handleSubmit}
            style={[styles.input, isSubmitting && styles.disabled]}
          />

          {error !== "" && <Text style={styles.errorText}>{error}</Text>}

          <View style={styles.actions}>
            <Pressable
              onPress={handleClose}
              disabled={isSubmitting}
              style={({ pressed }) => [
                styles.cancelButton,
                isSubmitting && styles.disabled,
                pressed && !isSubmitting && styles.pressed,
              ]}
            >
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>

            <Pressable
              onPress={handleSubmit}
              disabled={isSubmitting}
              style={({ pressed }) => [
                styles.unlockButton,
                isSubmitting && styles.disabled,
                pressed && !isSubmitting && styles.pressed,
              ]}
            >
              <Text style={styles.unlockText}>
                {isSubmitting ? "Checking..." : "Unlock"}
              </Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 16,
  },
  card: {
    width: "100%",
    maxWidth: 360,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    backgroundColor: "#FFFFFF",
    padding: 20,
    gap: 14,
  },
  title: {
    fontSize: 18,
    fontWeight: "600",
    color: "#111827",
  },
  input: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: "#111827",
  },
  errorText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#DC2626",
  },
  actions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 8,
  },
  cancelButton: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  cancelText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#374151",
  },
  unlockButton: {
    borderRadius: 8,
    backgroundColor: "#16A34A",
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  unlockText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  disabled: {
    opacity: 0.5,
  },
  pressed: {
    opacity: 0.8,
  },
});
