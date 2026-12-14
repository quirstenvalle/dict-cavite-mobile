import { DarkTheme, DefaultTheme, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from "react-native";

import { AnimatedSplashOverlay } from "@/components/animated-icon";
import AppTabs from "@/components/app-tabs";
import { MenuProvider } from "@/components/menu-context";
import LoginScreen from "@/app/login";
import VerifyScreen from "@/app/verify";
import { useAuth, UserProvider } from "@/lib/auth";

SplashScreen.preventAutoHideAsync();

function AppShell() {
  const { currentUser, users, signIn } = useAuth();
  const [step, setStep] = useState<"login" | "verify">("login");

  if (currentUser) return <AppTabs />;

  return (
    <View style={styles.flex}>
      {step === "login" ? (
        <LoginScreen onCodeSent={() => setStep("verify")} />
      ) : (
        <VerifyScreen
          onBack={() => setStep("login")}
          onVerified={() => {
            // Task 3.4: sign in with the verified session here.
          }}
        />
      )}

      {/* Development only: skips OTP until the server is connected. */}
      {__DEV__ && (
        <View style={styles.devPanel}>
          <Text style={styles.devTitle}>Dev only: skip OTP</Text>
          {users
            .filter((u) => u.status === "Active")
            .map((u) => (
              <Pressable
                key={u.id}
                onPress={() => signIn(u.id)}
                accessibilityRole="button"
                style={styles.devButton}
              >
                <Text style={styles.devButtonText}>
                  Sign in as {u.name} ({u.role})
                </Text>
              </Pressable>
            ))}
        </View>
      )}
    </View>
  );
}

export default function TabLayout() {
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
      <MenuProvider>
        <UserProvider>
          <AnimatedSplashOverlay />
          <AppShell />
        </UserProvider>
      </MenuProvider>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  devPanel: {
    position: "absolute",
    left: 12,
    right: 12,
    bottom: 12,
    padding: 10,
    borderRadius: 4,
    backgroundColor: "rgba(21,36,59,0.92)",
    gap: 6,
  },
  devTitle: {
    color: "#FFFFFF",
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  devButton: {
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 4,
    backgroundColor: "#073B9A",
  },
  devButtonText: { color: "#FFFFFF", fontSize: 11, fontWeight: "700" },
});
