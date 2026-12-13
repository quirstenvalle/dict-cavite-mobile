import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { getPendingEmail, maskEmail, requestOtp, verifyOtp } from "@/lib/otp";

const colors = {
  blue: "#073B9A",
  ink: "#15243B",
  muted: "#64748B",
  paper: "#F4F7FB",
  white: "#FFFFFF",
  line: "#E3E9F1",
  red: "#E9233A",
  gold: "#F6C445",
};

const CODE_LENGTH = 6;
const RESEND_SECONDS = 60;

type VerifyScreenProps = {
  onBack: () => void;
  onVerified: () => void;
};

export default function VerifyScreen({
  onBack,
  onVerified,
}: VerifyScreenProps) {
  const email = getPendingEmail();
  const inputRef = useRef<TextInput>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(RESEND_SECONDS);

  // Resend countdown: ticks once per second until it reaches zero.
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  if (!email) {
    return (
      <View style={styles.screen}>
        <SafeAreaView style={styles.center}>
          <Text style={styles.sessionTitle}>Session expired</Text>
          <Text style={styles.copy}>
            Enter your email again to receive a new code.
          </Text>
          <Pressable
            onPress={onBack}
            accessibilityRole="button"
            style={styles.primaryButton}
          >
            <Text style={styles.primaryButtonText}>Back to Login</Text>
          </Pressable>
        </SafeAreaView>
      </View>
    );
  }

  const handleVerify = async () => {
    if (code.length !== CODE_LENGTH) {
      setError(`Enter the ${CODE_LENGTH}-digit code.`);
      return;
    }
    setError(null);
    setNotice(null);
    setVerifying(true);
    try {
      const result = await verifyOtp(email, code);
      if (!result.ok) {
        setError(result.message);
        setCode("");
        inputRef.current?.focus();
        return;
      }
      onVerified();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setVerifying(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0 || resending) return;
    setResending(true);
    setError(null);
    try {
      const result = await requestOtp(email);
      setNotice(result.message);
      setCode("");
      setCooldown(RESEND_SECONDS);
    } catch {
      setError("Could not send a new code. Please try again.");
    } finally {
      setResending(false);
    }
  };

  const digits = Array.from({ length: CODE_LENGTH }, (_, i) => code[i] ?? "");
  const activeIndex = Math.min(code.length, CODE_LENGTH - 1);
  const incomplete = code.length !== CODE_LENGTH;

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
          <Text style={styles.brandTitle}>DICT Cavite Monitoring System</Text>
        </View>
      </SafeAreaView>

      <View style={styles.content}>
        <View style={styles.card}>
          <Text style={styles.welcome}>Enter your code</Text>
          <Text style={styles.copy}>
            We sent a six-digit verification code to{" "}
            <Text style={styles.emailText}>{maskEmail(email)}</Text>. The code
            expires in five minutes.
          </Text>

          {/* Six boxes. A hidden input receives the typing. */}
          <Pressable
            onPress={() => inputRef.current?.focus()}
            accessibilityLabel={`Verification code, ${code.length} of ${CODE_LENGTH} digits entered`}
            style={styles.codeRow}
          >
            {digits.map((digit, i) => {
              const focused = i === activeIndex;
              return (
                <View
                  key={i}
                  style={[
                    styles.codeBox,
                    focused && styles.codeBoxFocused,
                    error && styles.codeBoxError,
                  ]}
                >
                  <Text style={styles.codeDigit}>{digit}</Text>
                </View>
              );
            })}
            <TextInput
              ref={inputRef}
              value={code}
              onChangeText={(text) => {
                const clean = text.replace(/\D/g, "").slice(0, CODE_LENGTH);
                setCode(clean);
                if (error) setError(null);
              }}
              keyboardType="number-pad"
              textContentType="oneTimeCode"
              autoComplete="sms-otp"
              maxLength={CODE_LENGTH}
              autoFocus
              editable={!verifying}
              accessibilityLabel="Enter the six-digit code"
              style={styles.hiddenInput}
            />
          </Pressable>

          {error && (
            <Text style={styles.errorText} accessibilityLiveRegion="polite">
              {error}
            </Text>
          )}
          {notice && !error && (
            <Text style={styles.noticeText} accessibilityLiveRegion="polite">
              {notice}
            </Text>
          )}

          <Pressable
            onPress={handleVerify}
            disabled={verifying || incomplete}
            accessibilityRole="button"
            accessibilityState={{
              disabled: verifying || incomplete,
              busy: verifying,
            }}
            style={[
              styles.primaryButton,
              (verifying || incomplete) && styles.disabled,
            ]}
          >
            {verifying ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Text style={styles.primaryButtonText}>Verify and Continue</Text>
            )}
          </Pressable>

          <View style={styles.resendRow}>
            <Text style={styles.copy}>Did not receive a code?</Text>
            <Pressable
              onPress={handleResend}
              disabled={cooldown > 0 || resending}
              accessibilityRole="button"
              accessibilityState={{ disabled: cooldown > 0 || resending }}
            >
              <Text
                style={[
                  styles.resendText,
                  (cooldown > 0 || resending) && styles.resendDisabled,
                ]}
              >
                {resending
                  ? "Sending..."
                  : cooldown > 0
                    ? `Resend in ${cooldown}s`
                    : "Resend Code"}
              </Text>
            </Pressable>
          </View>

          <Pressable
            onPress={onBack}
            accessibilityRole="link"
            style={styles.backLink}
          >
            <Text style={styles.backText}>‹ Back to Login</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  sessionTitle: {
    color: colors.ink,
    fontSize: 18,
    fontWeight: "900",
    marginBottom: 8,
  },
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
  brandTitle: {
    color: colors.white,
    fontSize: 18,
    fontWeight: "900",
    marginTop: 12,
    textAlign: "center",
  },
  content: {
    flex: 1,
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
  copy: { color: colors.muted, fontSize: 11, lineHeight: 16, marginTop: 6 },
  emailText: { color: colors.ink, fontWeight: "800" },

  codeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 18,
    position: "relative",
  },
  codeBox: {
    width: 44,
    height: 52,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.paper,
    alignItems: "center",
    justifyContent: "center",
  },
  codeBoxFocused: { borderColor: colors.blue, backgroundColor: colors.white },
  codeBoxError: { borderColor: colors.red },
  codeDigit: { color: colors.ink, fontSize: 20, fontWeight: "900" },
  hiddenInput: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    opacity: 0,
  },

  errorText: {
    color: colors.red,
    fontSize: 10,
    fontWeight: "700",
    marginTop: 12,
  },
  noticeText: {
    color: colors.muted,
    fontSize: 10,
    lineHeight: 15,
    marginTop: 12,
  },

  primaryButton: {
    marginTop: 18,
    minHeight: 46,
    borderRadius: 4,
    backgroundColor: colors.blue,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryButtonText: { color: colors.white, fontSize: 13, fontWeight: "800" },
  disabled: { opacity: 0.5 },

  resendRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: 16,
    flexWrap: "wrap",
  },
  resendText: { color: colors.blue, fontSize: 11, fontWeight: "800" },
  resendDisabled: { color: colors.muted },

  backLink: { alignSelf: "center", marginTop: 14 },
  backText: { color: colors.blue, fontSize: 11, fontWeight: "700" },
});
