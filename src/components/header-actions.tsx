import { Link } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { NotificationBell } from "@/components/notification";
import { useAuth } from "@/lib/auth";

function initials(name: string) {
  const letters = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
  return letters || "?";
}

export function HeaderActions() {
  const { currentUser } = useAuth();
  const label = currentUser
    ? `Open profile for ${currentUser.name}`
    : "Open profile";

  return (
    <View style={styles.row}>
      {/* Bell on the left */}
      <View style={styles.bellWrap}>
        <NotificationBell />
      </View>

      {/* Profile on the right */}
      <Link href="/profile" asChild>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          style={styles.profile}
        >
          <Text style={styles.profileText}>
            {currentUser ? initials(currentUser.name) : "?"}
          </Text>
        </Pressable>
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginLeft: "auto",
  },
  bellWrap: { marginLeft: 0 },
  profile: {
    width: 40,
    height: 40,
    borderRadius: 4,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.14)",
  },
  profileText: { color: "#FFFFFF", fontSize: 12, fontWeight: "900" },
});
