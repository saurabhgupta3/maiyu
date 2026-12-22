import { Pressable, StyleSheet, Text, View } from "react-native";
import type { ConversationMode } from "@/types/maiyu";

interface ModeSelectorProps {
  selectedMode: ConversationMode;
  onModeChange: (mode: ConversationMode) => void;
  disabled?: boolean;
}

const MODES: {
  id: ConversationMode;
  title: string;
  description: string;
  speed: string;
}[] = [
  {
    id: "instant",
    title: "Instant",
    description: "Quick voice responses with a static avatar.",
    speed: "Fastest",
  },
  {
    id: "live",
    title: "Live",
    description: "Real-time conversation with an animated avatar.",
    speed: "Real-time",
  },
  {
    id: "studio",
    title: "Studio",
    description: "High-quality generated talking videos.",
    speed: "Highest visual quality",
  },
];

export default function ModeSelector({
  selectedMode,
  onModeChange,
  disabled = false,
}: ModeSelectorProps) {
  return (
    <View style={styles.wrapper}>
      <Text style={styles.heading}>Choose your experience</Text>

      <View style={styles.grid}>
        {MODES.map((mode) => {
          const isSelected = selectedMode === mode.id;

          return (
            <Pressable
              key={mode.id}
              onPress={() => onModeChange(mode.id)}
              disabled={disabled}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected, disabled }}
              style={({ pressed }) => [
                styles.card,
                isSelected ? styles.cardSelected : styles.cardDefault,
                disabled && styles.cardDisabled,
                pressed && !disabled && styles.cardPressed,
              ]}
            >
              <View style={styles.cardHeader}>
                <Text style={styles.cardTitle}>{mode.title}</Text>
                {isSelected && (
                  <Text style={styles.selectedBadge}>Selected</Text>
                )}
              </View>

              <Text style={styles.speed}>{mode.speed}</Text>
              <Text style={styles.description}>{mode.description}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: "100%",
    maxWidth: 480,
    gap: 12,
  },
  heading: {
    textAlign: "center",
    fontSize: 18,
    fontWeight: "600",
    color: "#111827",
  },
  grid: {
    gap: 10,
  },
  card: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
  },
  cardDefault: {
    borderColor: "#E5E7EB",
    backgroundColor: "#FFFFFF",
  },
  cardSelected: {
    borderColor: "#16A34A",
    backgroundColor: "#F0FDF4",
    borderWidth: 2,
  },
  cardDisabled: {
    opacity: 0.5,
  },
  cardPressed: {
    opacity: 0.85,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#111827",
  },
  selectedBadge: {
    fontSize: 12,
    fontWeight: "600",
    color: "#15803D",
  },
  speed: {
    marginTop: 6,
    fontSize: 12,
    fontWeight: "500",
    color: "#6B7280",
  },
  description: {
    marginTop: 6,
    fontSize: 14,
    color: "#374151",
  },
});
