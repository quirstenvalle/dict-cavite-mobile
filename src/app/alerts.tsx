import { useMemo, useState } from "react";
import {
  Image,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { canAccessAlerts, useAuth } from "@/lib/auth";
import { useMenu } from "@/components/menu-context";
import { MonitoringProject, projects } from "@/constants/projects";
import { buildAlerts, type AlertItem, type Severity } from "@/lib/monitoring";

const colors = {
  blue: "#073B9A",
  ink: "#15243B",
  muted: "#64748B",
  paper: "#F4F7FB",
  white: "#FFFFFF",
  line: "#E3E9F1",
  red: "#E9233A",
  amber: "#B36B00",
  teal: "#0A9B9A",
  soft: "#EDF3FF",
};

const SEVERITIES: Severity[] = ["Critical", "Warning", "Info"];
const severityColor: Record<Severity, string> = {
  Critical: colors.red,
  Warning: colors.amber,
  Info: colors.teal,
};

type Filter = "All" | "Unread" | "Projects" | "DICT-wide" | Severity;
const FILTERS: Filter[] = [
  "All",
  "Unread",
  "Projects",
  "DICT-wide",
  "Critical",
  "Warning",
  "Info",
];

type AlertScope = "Project" | "DICT-wide";
type Notification = {
  id: string;
  severity: Severity;
  scope: AlertScope;
  title: string;
  detail: string;
  project?: MonitoringProject;
  source: "Automatic" | "Reported";
  time: string;
};

export default function AlertsScreen() {
  const { toggle } = useMenu();
  const { can, currentUser } = useAuth();
  const hasAccess = canAccessAlerts(currentUser);
  const canAddAlerts = can("logIssue");
  const canResolveAlerts = can("resolveIssue");

  // Automatic notifications, generated from dates and progress
  const automatic = useMemo<Notification[]>(
    () =>
      buildAlerts().map(
        (a: AlertItem): Notification => ({
          id: a.id,
          severity: a.severity,
          scope: "Project",
          title: a.title,
          detail: a.detail,
          project: a.project,
          source: "Automatic",
          time: "Live",
        }),
      ),
    [],
  );

  // Notifications logged by staff, kept in memory for this session
  const [reported, setReported] = useState<Notification[]>([]);
  const [readIds, setReadIds] = useState<Record<string, boolean>>({});
  const [dismissedIds, setDismissedIds] = useState<Record<string, boolean>>({});
  const [filter, setFilter] = useState<Filter>("All");

  // Log-issue form
  const [showForm, setShowForm] = useState(false);
  const [projectId, setProjectId] = useState(projects[0].id);
  const [scope, setScope] = useState<AlertScope>("Project");
  const [severity, setSeverity] = useState<Severity>("Warning");
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");

  const all = [...reported, ...automatic].filter((n) => !dismissedIds[n.id]);
  const unread = all.filter((n) => !readIds[n.id]);
  const unreadCount = unread.length;
  const criticalUnread = unread.filter((n) => n.severity === "Critical").length;

  const visible = all.filter((n) => {
    if (filter === "All") return true;
    if (filter === "Unread") return !readIds[n.id];
    if (filter === "Projects") return n.scope === "Project";
    if (filter === "DICT-wide") return n.scope === "DICT-wide";
    return n.severity === filter;
  });

  const countFor = (s: Severity) => all.filter((n) => n.severity === s).length;

  const markRead = (id: string) =>
    setReadIds((prev) => ({ ...prev, [id]: true }));

  const markAllRead = () => {
    const next: Record<string, boolean> = { ...readIds };
    all.forEach((n) => (next[n.id] = true));
    setReadIds(next);
  };

  const dismiss = (id: string) =>
    setDismissedIds((prev) => ({ ...prev, [id]: true }));

  const submitIssue = () => {
    if (!canAddAlerts) return;
    const project =
      scope === "Project"
        ? projects.find((p) => p.id === projectId)
        : undefined;
    if ((scope === "Project" && !project) || !title.trim()) return;
    const entry: Notification = {
      id: `reported-${Date.now()}`,
      severity,
      scope,
      title: title.trim(),
      detail: note.trim() || "No additional details provided.",
      project,
      source: "Reported",
      time: new Date().toLocaleString("en-PH"),
    };
    setReported((prev) => [entry, ...prev]);
    setTitle("");
    setNote("");
    setSeverity("Warning");
    setShowForm(false);
  };

  if (!hasAccess) {
    return (
      <View style={styles.screen}>
        <SafeAreaView style={styles.accessDenied}>
          <Text style={styles.accessDeniedTitle}>Alerts access restricted</Text>
          <Text style={styles.accessDeniedText}>
            An active DICT staff account with an assigned position is required
            to view alerts.
          </Text>
        </SafeAreaView>
      </View>
    );
  }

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
              <Text style={styles.brandTitle}>Alerts</Text>
            </View>
          </View>
        </View>
      </SafeAreaView>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.titleRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.eyebrow}>PROJECT & DICT ALERTS</Text>
            <Text style={styles.title}>Alerts</Text>
            <Text style={styles.subtitle}>
              Project issues and DICT-wide notices in one place.
            </Text>
          </View>
        </View>

        {criticalUnread > 0 && (
          <View style={styles.criticalBanner}>
            <Text style={styles.criticalBannerText}>
              {criticalUnread} critical{" "}
              {criticalUnread === 1 ? "alert needs" : "alerts need"} attention
            </Text>
          </View>
        )}

        <View style={styles.summaryRow}>
          {SEVERITIES.map((s) => (
            <Pressable
              key={s}
              onPress={() => setFilter(s)}
              accessibilityRole="button"
              style={[
                styles.summaryCard,
                { borderLeftColor: severityColor[s] },
              ]}
            >
              <Text style={styles.summaryLabel}>{s.toUpperCase()}</Text>
              <Text style={[styles.summaryValue, { color: severityColor[s] }]}>
                {countFor(s)}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.actionRow}>
          <Pressable
            onPress={markAllRead}
            disabled={unreadCount === 0}
            accessibilityRole="button"
            style={[styles.ghostButton, unreadCount === 0 && styles.disabled]}
          >
            <Text style={styles.ghostButtonText}>Mark all as read</Text>
          </Pressable>
          {canAddAlerts && (
            <Pressable
              onPress={() => setShowForm((v) => !v)}
              accessibilityRole="button"
              style={styles.primaryButton}
            >
              <Text style={styles.primaryButtonText}>
                {showForm ? "Close form" : "+ Add alert"}
              </Text>
            </Pressable>
          )}
        </View>

        {showForm && canAddAlerts && (
          <View style={styles.formPanel}>
            <Text style={styles.fieldLabel}>ALERT SCOPE</Text>
            <View style={styles.chipRow}>
              {(["Project", "DICT-wide"] as const).map((option) => {
                const active = option === scope;
                return (
                  <Pressable
                    key={option}
                    onPress={() => setScope(option)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text
                      style={[styles.chipText, active && styles.chipTextActive]}
                    >
                      {option === "Project" ? "Project alert" : "DICT-wide"}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {scope === "Project" && (
              <>
                <Text style={styles.fieldLabel}>PROJECT</Text>
                <View style={styles.chipRow}>
                  {projects.map((p) => {
                    const active = p.id === projectId;
                    return (
                      <Pressable
                        key={p.id}
                        onPress={() => setProjectId(p.id)}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                        style={[styles.chip, active && styles.chipActive]}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            active && styles.chipTextActive,
                          ]}
                        >
                          {p.location}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </>
            )}

            <Text style={styles.fieldLabel}>SEVERITY</Text>
            <View style={styles.chipRow}>
              {SEVERITIES.map((s) => {
                const active = s === severity;
                return (
                  <Pressable
                    key={s}
                    onPress={() => setSeverity(s)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    style={[
                      styles.chip,
                      active && {
                        backgroundColor: severityColor[s],
                        borderColor: severityColor[s],
                      },
                    ]}
                  >
                    <Text
                      style={[styles.chipText, active && styles.chipTextActive]}
                    >
                      {s}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.fieldLabel}>
              {scope === "Project" ? "ISSUE" : "NOTICE"}
            </Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder={
                scope === "Project"
                  ? "e.g. Equipment delivery delayed"
                  : "e.g. Office-wide advisory"
              }
              placeholderTextColor="#8A97A9"
              style={styles.input}
            />

            <Text style={styles.fieldLabel}>DETAILS (OPTIONAL)</Text>
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder="What happened, and what is needed?"
              placeholderTextColor="#8A97A9"
              multiline
              style={[styles.input, styles.inputMultiline]}
            />

            <Pressable
              onPress={submitIssue}
              disabled={!title.trim()}
              accessibilityRole="button"
              style={[styles.submit, !title.trim() && styles.disabled]}
            >
              <Text style={styles.submitText}>Add alert</Text>
            </Pressable>
          </View>
        )}

        <View style={styles.chipRow}>
          {FILTERS.map((f) => {
            const selected = f === filter;
            return (
              <Pressable
                key={f}
                onPress={() => setFilter(f)}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                style={[styles.chip, selected && styles.chipActive]}
              >
                <Text
                  style={[styles.chipText, selected && styles.chipTextActive]}
                >
                  {f}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {visible.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>You're all caught up</Text>
            <Text style={styles.emptyCopy}>
              No notifications match this filter.
            </Text>
          </View>
        ) : (
          visible.map((n) => {
            const color = severityColor[n.severity];
            const isRead = !!readIds[n.id];
            return (
              <View
                key={n.id}
                style={[
                  styles.card,
                  { borderLeftColor: color },
                  isRead && styles.cardRead,
                ]}
              >
                <Pressable
                  onPress={() => markRead(n.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`${n.severity} notification: ${n.title}`}
                >
                  <View style={styles.cardTop}>
                    <View style={styles.tagRow}>
                      {!isRead && <View style={styles.unreadDot} />}
                      <View
                        style={[
                          styles.badge,
                          { backgroundColor: `${color}1A` },
                        ]}
                      >
                        <Text style={[styles.badgeText, { color }]}>
                          {n.severity.toUpperCase()}
                        </Text>
                      </View>
                      <Text style={styles.sourceTag}>
                        {n.source.toUpperCase()}
                      </Text>
                    </View>
                    <Text style={styles.projectCode}>
                      {n.project?.code ?? "DICT-WIDE"}
                    </Text>
                  </View>

                  <Text style={[styles.notifTitle, isRead && styles.readText]}>
                    {n.title}
                  </Text>
                  {n.project ? (
                    <Text style={styles.projectName}>{n.project.name}</Text>
                  ) : (
                    <Text style={styles.projectName}>DICT-wide notice</Text>
                  )}
                  <Text style={styles.detail}>{n.detail}</Text>
                  <Text style={styles.meta}>
                    {n.project
                      ? `${n.project.location} · ${n.project.district} · ${n.time}`
                      : `DICT-wide · ${n.time}`}
                  </Text>
                </Pressable>

                {canResolveAlerts && (
                  <View style={styles.actions}>
                    <Pressable
                      onPress={() => dismiss(n.id)}
                      accessibilityRole="button"
                      style={styles.dismissButton}
                    >
                      <Text style={styles.dismissText}>Dismiss</Text>
                    </Pressable>
                  </View>
                )}
              </View>
            );
          })
        )}

        <Text style={styles.footnote}>
          Tap a notification to mark it as read. Automatic notifications update
          from project data. Project and DICT-wide alerts you add, read status,
          and dismissals stay in memory and reset when the app reloads.
          Distributing alerts to other devices requires a backend.
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  accessDenied: {
    flex: 1,
    justifyContent: "center",
    padding: 24,
  },
  accessDeniedTitle: {
    color: colors.ink,
    fontSize: 18,
    fontWeight: "900",
    textAlign: "center",
  },
  accessDeniedText: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 8,
    textAlign: "center",
  },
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
  titleRow: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  eyebrow: {
    color: colors.blue,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1,
  },
  title: { color: colors.ink, fontSize: 22, fontWeight: "900", marginTop: 4 },
  subtitle: { color: colors.muted, fontSize: 11, lineHeight: 16, marginTop: 5 },

  criticalBanner: {
    marginTop: 14,
    padding: 12,
    borderRadius: 4,
    backgroundColor: "#FDECEE",
    borderLeftWidth: 3,
    borderLeftColor: colors.red,
  },
  criticalBannerText: { color: colors.red, fontSize: 11, fontWeight: "800" },

  summaryRow: { flexDirection: "row", gap: 10, marginTop: 14 },
  summaryCard: {
    flex: 1,
    padding: 12,
    borderRadius: 4,
    borderLeftWidth: 3,
    backgroundColor: colors.white,
  },
  summaryLabel: {
    color: colors.muted,
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 0.6,
  },
  summaryValue: { fontSize: 22, fontWeight: "900", marginTop: 4 },

  actionRow: { flexDirection: "row", gap: 8, marginTop: 14 },
  ghostButton: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 4,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
  },
  ghostButtonText: { color: colors.ink, fontSize: 11, fontWeight: "800" },
  primaryButton: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 4,
    alignItems: "center",
    backgroundColor: colors.blue,
  },
  primaryButtonText: { color: colors.white, fontSize: 11, fontWeight: "800" },
  disabled: { opacity: 0.45 },

  formPanel: {
    marginTop: 12,
    padding: 14,
    borderRadius: 4,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
  },
  fieldLabel: {
    color: colors.muted,
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 0.8,
    marginTop: 12,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 9,
    fontSize: 12,
    color: colors.ink,
    backgroundColor: colors.paper,
  },
  inputMultiline: { minHeight: 70, textAlignVertical: "top" },
  submit: {
    marginTop: 14,
    paddingVertical: 11,
    borderRadius: 4,
    alignItems: "center",
    backgroundColor: colors.blue,
  },
  submitText: { color: colors.white, fontSize: 12, fontWeight: "800" },

  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 14 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 3,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
  },
  chipActive: { backgroundColor: colors.blue, borderColor: colors.blue },
  chipText: { color: colors.muted, fontSize: 10, fontWeight: "700" },
  chipTextActive: { color: colors.white },

  card: {
    marginTop: 12,
    padding: 14,
    borderRadius: 4,
    borderLeftWidth: 3,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
  },
  cardRead: { opacity: 0.7 },
  cardTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  tagRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  unreadDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.blue,
  },
  badge: { paddingHorizontal: 7, paddingVertical: 3, borderRadius: 3 },
  badgeText: { fontSize: 8, fontWeight: "900", letterSpacing: 0.6 },
  sourceTag: {
    color: colors.muted,
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 0.6,
  },
  projectCode: {
    color: "#8290A4",
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 0.6,
  },
  notifTitle: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: "800",
    marginTop: 10,
  },
  readText: { fontWeight: "600" },
  projectName: {
    color: colors.ink,
    fontSize: 11,
    fontWeight: "700",
    marginTop: 3,
  },
  detail: { color: colors.ink, fontSize: 10, lineHeight: 15, marginTop: 6 },
  meta: { color: colors.muted, fontSize: 9, marginTop: 6 },

  actions: { flexDirection: "row", marginTop: 12 },
  dismissButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.line,
  },
  dismissText: { color: colors.muted, fontSize: 10, fontWeight: "800" },

  emptyState: {
    marginTop: 14,
    padding: 24,
    alignItems: "center",
    borderRadius: 4,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
  },
  emptyTitle: { color: colors.ink, fontSize: 13, fontWeight: "800" },
  emptyCopy: {
    color: colors.muted,
    fontSize: 10,
    marginTop: 4,
    textAlign: "center",
  },

  footnote: {
    color: "#8390A2",
    fontSize: 9,
    lineHeight: 14,
    marginTop: 18,
    textAlign: "center",
  },
});
