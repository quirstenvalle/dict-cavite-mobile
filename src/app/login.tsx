import { useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { SymbolView } from "expo-symbols";

import { requestOtp, setPendingEmail } from "@/lib/otp";

const colors = {
  blue: "#073B9A",
  blueDeep: "#062B70",
  ink: "#15243B",
  muted: "#64748B",
  paper: "#F4F7FB",
  white: "#FFFFFF",
  line: "#E3E9F1",
  red: "#E9233A",
  soft: "#EDF3FF",
  gold: "#F6C445",
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type LoginScreenProps = {
  onCodeSent: () => void;
};

export default function LoginScreen({ onCodeSent }: LoginScreenProps) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    const cleanEmail = email.trim().toLowerCase();

    if (!EMAIL_PATTERN.test(cleanEmail)) {
      setNotice(null);
      setError("Enter a valid official email address.");
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const result = await requestOtp(cleanEmail);
      if (!result.ok) {
        setError("Something went wrong. Please try again.");
        return;
      }
      setPendingEmail(cleanEmail);
      setNotice(result.message);
      onCodeSent();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="light-content" />
      <SafeAreaView edges={["top"]} style={styles.headerSafeArea}>
        <View style={styles.brandBlock}>
          <View style={styles.logoWrap}>
            <Image
              source={require("../../assets/images/DICT.jpg")}
              style={styles.logo}
              resizeMode="contain"
              accessibilityLabel="DICT Cavite logo"
            />
          </View>
          <Text style={styles.brandEyebrow}>CAVITE PROVINCIAL OFFICE</Text>
          <Text style={styles.brandTitle}>DICT Cavite Monitoring System</Text>
        </View>
      </SafeAreaView>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.card}>
            <Text style={styles.welcome}>Welcome Back</Text>
            <Text style={styles.copy}>
              Sign in using your registered official email address. We will send
              a six-digit verification code to confirm it is you.
            </Text>

            <Text style={styles.label}>OFFICIAL EMAIL ADDRESS</Text>
            <TextInput
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                if (error) setError(null);
              }}
              placeholder="name@dict.gov.ph"
              placeholderTextColor="#8A97A9"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="send"
              onSubmitEditing={handleSubmit}
              editable={!loading}
              accessibilityLabel="Official email address"
              accessibilityHint="Enter the email address registered to your account"
              style={[styles.input, error && styles.inputError]}
            />
            {error && (
              <Text style={styles.errorText} accessibilityLiveRegion="polite">
                {error}
              </Text>
            )}

            <Pressable
              onPress={handleSubmit}
              disabled={loading}
              accessibilityRole="button"
              accessibilityState={{ disabled: loading, busy: loading }}
              style={[styles.primaryButton, loading && styles.disabled]}
            >
              {loading ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <Text style={styles.primaryButtonText}>
                  Send Verification Code
                </Text>
              )}
            </Pressable>

            {notice && !error && (
              <Text style={styles.noticeText} accessibilityLiveRegion="polite">
                {notice}
              </Text>
            )}
          </View>

          <View style={styles.privacy}>
            <SymbolView
              name={{ ios: "lock.shield.fill", android: "lock", web: "lock" }}
              size={18}
              tintColor={colors.blue}
            />
            <View style={styles.privacyCopy}>
              <Text style={styles.privacyTitle}>Security notice</Text>
              <Text style={styles.privacyText}>
                This system is for authorized DICT Cavite personnel only. No
                password is used. Codes expire after five minutes and can be
                used once. Accounts are created by an administrator; there is no
                public registration.
              </Text>
            </View>
          </View>

          <Text style={styles.footer}>
            Having trouble signing in? Contact your system administrator.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  flex: { flex: 1 },
  headerSafeArea: { backgroundColor: colors.blue },
  brandBlock: {
    alignItems: "center",
    paddingVertical: 24,
    paddingHorizontal: 20,
  },
  logoWrap: {
    width: 84,
    height: 72,
    borderRadius: 6,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
    padding: 6,
    borderBottomWidth: 3,
    borderBottomColor: colors.gold,
  },
  logo: { width: "100%", height: "100%" },
  brandEyebrow: {
    color: "#B9D2FF",
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 1,
    marginTop: 14,
  },
  brandTitle: {
    color: colors.white,
    fontSize: 18,
    fontWeight: "900",
    marginTop: 4,
    textAlign: "center",
  },
  content: {
    padding: 18,
    maxWidth: 480,
    width: "100%",
    alignSelf: "center",
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 20,
  },
  welcome: { color: colors.ink, fontSize: 22, fontWeight: "900" },
  copy: {
    color: colors.muted,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 6,
    marginBottom: 18,
  },
  label: {
    color: colors.muted,
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 4,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 13,
    color: colors.ink,
    backgroundColor: colors.paper,
  },
  inputError: { borderColor: colors.red },
  errorText: {
    color: colors.red,
    fontSize: 10,
    fontWeight: "700",
    marginTop: 6,
  },
  primaryButton: {
    marginTop: 16,
    minHeight: 46,
    borderRadius: 4,
    backgroundColor: colors.blue,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryButtonText: { color: colors.white, fontSize: 13, fontWeight: "800" },
  disabled: { opacity: 0.6 },
  noticeText: {
    color: colors.muted,
    fontSize: 10,
    lineHeight: 15,
    marginTop: 12,
    textAlign: "center",
  },
  privacy: {
    flexDirection: "row",
    gap: 10,
    marginTop: 14,
    padding: 14,
    borderRadius: 4,
    backgroundColor: colors.soft,
    borderLeftWidth: 3,
    borderLeftColor: colors.blue,
  },
  privacyCopy: { flex: 1 },
  privacyTitle: { color: colors.ink, fontSize: 11, fontWeight: "800" },
  privacyText: {
    color: colors.muted,
    fontSize: 10,
    lineHeight: 15,
    marginTop: 3,
  },
  footer: {
    color: "#8390A2",
    fontSize: 9,
    textAlign: "center",
    marginTop: 18,
  },
});
