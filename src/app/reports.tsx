import { useMemo, useState } from "react";
import {
  Image,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { HeaderActions } from "@/components/header-actions";
import { useMenu } from "@/components/menu-context";
import { buildAnalyticsReport, formatPesos } from "@/lib/analytics-report";
import {
  exportReportPdf,
  exportReportWord,
  printReport,
} from "@/lib/pdf-report";

const colors = {
  blue: "#073B9A",
  ink: "#15243B",
  muted: "#64748B",
  paper: "#F4F7FB",
  white: "#FFFFFF",
  line: "#E3E9F1",
  soft: "#EDF3FF",
  red: "#E9233A",
  teal: "#0A9B9A",
  green: "#16845B",
  amber: "#B36B00",
};

export default function ReportsScreen() {
  const { toggle } = useMenu();
  const [refreshKey, setRefreshKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  // Regenerates when the screen opens or the user taps Regenerate.
  const report = useMemo(() => buildAnalyticsReport(new Date()), [refreshKey]);
  const s = report.summary;

  const run = async (action: () => Promise<unknown>, failure: string) => {
    setExportError(null);
    setBusy(true);
    try {
      await action();
    } catch {
      setExportError(failure);
    } finally {
      setBusy(false);
    }
  };

  const doPrint = () =>
    run(printReport, "Could not open the print dialog. Please try again.");
  const doPdf = () =>
    run(exportReportPdf, "Could not create the PDF. Please try again.");
  const doWord = () =>
    run(exportReportWord, "Could not create the Word file. Please try again.");

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="light-content" />
      <SafeAreaView edges={["top"]} style={styles.headerSafeArea}>
        <View style={styles.header}>
          <View style={styles.brandLine}>
            <Pressable
              onPress={toggle}
              accessibilityRole="button"
              accessibilityLabel="Open menu"
              style={styles.brandMark}
            >
              <Image
                source={require("../../assets/images/DICT.jpg")}
                style={styles.brandLogo}
                resizeMode="contain"
              />
            </Pressable>
            <View>
              <Text style={styles.brandEyebrow}>CAVITE PROVINCIAL OFFICE</Text>
              <Text style={styles.brandTitle}>Automated reports</Text>
            </View>
            <HeaderActions />
          </View>
        </View>
      </SafeAreaView>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.eyebrow}>ANALYTICS REPORT</Text>
        <Text style={styles.title}>Portfolio analytics</Text>
        <Text style={styles.subtitle}>
          Generated automatically from the project register each time this
          screen opens.
        </Text>

        <View style={styles.metricGrid}>
          <Metric
            label="PROJECTS"
            value={String(s.total)}
            color={colors.blue}
          />
          <Metric
            label="ON TRACK"
            value={String(s.onTrack)}
            color={colors.teal}
          />
          <Metric label="AT RISK" value={String(s.atRisk)} color={colors.red} />
          <Metric
            label="COMPLETED"
            value={String(s.completed)}
            color={colors.green}
          />
          <Metric
            label="AVG PROGRESS"
            value={`${s.avgProgress}%`}
            color={colors.blue}
          />
          <Metric
            label="TOTAL BUDGET"
            value={formatPesos(s.totalBudget)}
            color={colors.amber}
          />
        </View>

        <View style={styles.statusRow}>
          <View style={styles.statusCopy}>
            <Text style={styles.statusLabel}>LAST GENERATED</Text>
            <Text style={styles.statusValue}>{report.generatedAt}</Text>
          </View>
          <Pressable
            onPress={() => setRefreshKey((k) => k + 1)}
            accessibilityRole="button"
            style={styles.regenButton}
          >
            <Text style={styles.regenText}>Regenerate</Text>
          </Pressable>
        </View>

        {report.sections.map((section) => (
          <View key={section.heading} style={styles.panel}>
            <Text style={styles.panelTitle}>{section.heading}</Text>
            {section.lines.map((line, index) => (
              <View
                key={`${section.heading}-${index}`}
                style={[
                  styles.lineRow,
                  index === section.lines.length - 1 && styles.lastLine,
                ]}
              >
                <Text style={styles.lineText}>{line}</Text>
              </View>
            ))}
          </View>
        ))}

        {exportError && (
          <View style={styles.errorBox} accessibilityRole="alert">
            <Text style={styles.errorText}>{exportError}</Text>
          </View>
        )}

        <View style={styles.exportRow}>
          <Pressable
            onPress={doPrint}
            disabled={busy}
            accessibilityRole="button"
            style={[styles.secondaryButton, busy && styles.disabled]}
          >
            <Text style={styles.secondaryButtonText}>Print report</Text>
          </Pressable>
          <Pressable
            onPress={doPdf}
            disabled={busy}
            accessibilityRole="button"
            accessibilityState={{ disabled: busy, busy }}
            style={[styles.primaryButton, busy && styles.disabled]}
          >
            <Text style={styles.primaryButtonText}>
              {busy ? "Preparing..." : "Export PDF"}
            </Text>
          </Pressable>
          <Pressable
            onPress={doWord}
            disabled={busy}
            accessibilityRole="button"
            style={[styles.secondaryButton, busy && styles.disabled]}
          >
            <Text style={styles.secondaryButtonText}>Export Word</Text>
          </Pressable>
        </View>

        <Text style={styles.footnote}>
          Reports are generated on demand from the sample project register. They
          are not sent on a schedule yet. Scheduled delivery by email needs the
          backend.
        </Text>
      </ScrollView>
    </View>
  );
}

function Metric({
  label,
  value,
  color,
}: {
  label: string;
  value: string;
  color: string;
}) {
  return (
    <View style={[styles.metricCard, { borderLeftColor: color }]}>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={[styles.metricValue, { color }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  headerSafeArea: { backgroundColor: colors.blue },
  header: {
    paddingLeft: 20,
    paddingRight: 20,
    paddingTop: 8,
    paddingBottom: 15,
  },
  brandLine: { flexDirection: "row", alignItems: "center", gap: 10 },
  brandMark: {
    width: 56,
    height: 48,
    borderRadius: 4,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
    padding: 4,
  },
  brandLogo: { width: "100%", height: "100%" },
  brandEyebrow: {
    color: "#B9D2FF",
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 1,
  },
  brandTitle: {
    color: colors.white,
    fontWeight: "800",
    fontSize: 16,
    marginTop: 2,
  },

  scroll: { flex: 1 },
  content: {
    paddingHorizontal: 18,
    paddingTop: 20,
    paddingBottom: 30,
    maxWidth: 720,
    alignSelf: "center",
    width: "100%",
  },
  eyebrow: {
    color: colors.blue,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1,
  },
  title: { color: colors.ink, fontSize: 22, fontWeight: "900", marginTop: 4 },
  subtitle: { color: colors.muted, fontSize: 11, lineHeight: 16, marginTop: 5 },

  metricGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 16 },
  metricCard: {
    width: "31.5%",
    flexGrow: 1,
    padding: 10,
    borderRadius: 4,
    borderLeftWidth: 3,
    backgroundColor: colors.white,
  },
  metricLabel: {
    color: colors.muted,
    fontSize: 7,
    fontWeight: "800",
    letterSpacing: 0.4,
  },
  metricValue: { fontSize: 14, fontWeight: "900", marginTop: 4 },

  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    marginTop: 16,
    padding: 12,
    borderRadius: 4,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
  },
  statusCopy: { flex: 1 },
  statusLabel: {
    color: colors.muted,
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  statusValue: {
    color: colors.ink,
    fontSize: 11,
    fontWeight: "700",
    marginTop: 3,
  },
  regenButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.blue,
    backgroundColor: colors.soft,
  },
  regenText: { color: colors.blue, fontSize: 10, fontWeight: "800" },

  panel: {
    marginTop: 12,
    padding: 14,
    borderRadius: 4,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
  },
  panelTitle: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: "800",
    marginBottom: 6,
  },
  lineRow: {
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#EDF1F6",
  },
  lastLine: { borderBottomWidth: 0 },
  lineText: { color: colors.ink, fontSize: 10, lineHeight: 15 },

  errorBox: {
    marginTop: 14,
    padding: 10,
    borderRadius: 4,
    backgroundColor: "#FDECEE",
    borderLeftWidth: 3,
    borderLeftColor: colors.red,
  },
  errorText: { color: colors.ink, fontSize: 10, fontWeight: "700" },

  exportRow: { flexDirection: "row", gap: 6, marginTop: 16 },
  primaryButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 4,
    alignItems: "center",
    backgroundColor: colors.blue,
  },
  primaryButtonText: { color: colors.white, fontSize: 11, fontWeight: "800" },
  secondaryButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 4,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.blue,
    backgroundColor: colors.soft,
  },
  secondaryButtonText: { color: colors.blue, fontSize: 11, fontWeight: "800" },
  disabled: { opacity: 0.6 },

  footnote: {
    color: "#8390A2",
    fontSize: 9,
    lineHeight: 14,
    marginTop: 18,
    textAlign: "center",
  },
});
