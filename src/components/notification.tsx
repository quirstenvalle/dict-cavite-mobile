import { useMemo, useSyncExternalStore } from "react";
import { Link } from "expo-router";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SymbolView } from "expo-symbols";

import { canAccessAlerts, useAuth } from "@/lib/auth";
import { buildAlerts, type AlertItem, type Severity } from "@/lib/monitoring";

const colors = {
  blue: "#073B9A",
  ink: "#15243B",
  muted: "#64748B",
  white: "#FFFFFF",
  line: "#E3E9F1",
  paper: "#F4F7FB",
  red: "#E9233A",
  amber: "#B36B00",
  teal: "#0A9B9A",
  soft: "#EDF3FF",
};

const severityColor: Record<Severity, string> = {
  Critical: colors.red,
  Warning: colors.amber,
  Info: colors.teal,
};

// ---------- shared read state (kept for the app session) ----------

type ReadMap = Record<string, true>;

let readState: ReadMap = {};
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getReadState() {
  return readState;
}

function setReadStatus(ids: string[], isRead: boolean) {
  const next: ReadMap = { ...readState };
  ids.forEach((id) => {
    if (isRead) next[id] = true;
    else delete next[id];
  });
  readState = next;
  listeners.forEach((listener) => listener());
}

function useReadState() {
  return useSyncExternalStore(subscribe, getReadState, getReadState);
}

// ---------- component ----------

export function NotificationBell() {
  const { currentUser } = useAuth();
  const [open, setOpen] = useSyncExternalStoreOpen();
  const alerts = useMemo<AlertItem[]>(() => buildAlerts(), []);
  const reads = useReadState();

  if (!canAccessAlerts(currentUser)) return null;

  const unreadCount = alerts.filter((a) => !reads[a.id]).length;
  const allIds = alerts.map((a) => a.id);
  const unreadIds = alerts.filter((a) => !reads[a.id]).map((a) => a.id);

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`Notifications, ${unreadCount} unread`}
        style={styles.bell}
      >
        <SymbolView
          name={{
            ios: "bell.fill",
            android: "notifications",
            web: "notifications",
          }}
          size={18}
          tintColor={colors.white}
        />
        {unreadCount > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>
              {unreadCount > 9 ? "9+" : unreadCount}
            </Text>
          </View>
        )}
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <View style={styles.backdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setOpen(false)}
            accessibilityLabel="Close notifications"
          />
          <View style={styles.panel}>
            <View style={styles.panelHeader}>
              <View>
                <Text style={styles.panelTitle}>Notifications</Text>
                <Text style={styles.panelSub}>
                  {unreadCount} unread of {alerts.length}
                </Text>
              </View>
              <Pressable
                onPress={() => setOpen(false)}
                accessibilityRole="button"
                accessibilityLabel="Close"
                style={styles.closeButton}
              >
                <Text style={styles.closeText}>×</Text>
              </Pressable>
            </View>

            {alerts.length > 0 && (
              <View style={styles.bulkRow}>
                <Pressable
                  onPress={() => setReadStatus(allIds, true)}
                  disabled={unreadCount === 0}
                  accessibilityRole="button"
                  style={[
                    styles.bulkButton,
                    unreadCount === 0 && styles.disabled,
                  ]}
                >
                  <Text style={styles.bulkText}>Mark all as read</Text>
                </Pressable>
                <Pressable
                  onPress={() => setReadStatus(allIds, false)}
                  disabled={unreadIds.length === allIds.length}
                  accessibilityRole="button"
                  style={[
                    styles.bulkButton,
                    unreadIds.length === allIds.length && styles.disabled,
                  ]}
                >
                  <Text style={styles.bulkText}>Mark all as unread</Text>
                </Pressable>
              </View>
            )}

            <Link href="/alerts" asChild>
              <Pressable
                onPress={() => setOpen(false)}
                accessibilityRole="button"
                style={styles.openAlertsButton}
              >
                <Text style={styles.openAlertsText}>Open all alerts</Text>
              </Pressable>
            </Link>

            {alerts.length === 0 ? (
              <Text style={styles.empty}>No project alerts right now.</Text>
            ) : (
              <ScrollView showsVerticalScrollIndicator={false}>
                {alerts.map((a) => {
                  const color = severityColor[a.severity];
                  const isRead = !!reads[a.id];
                  return (
                    <View
                      key={a.id}
                      style={[
                        styles.item,
                        { borderLeftColor: color },
                        isRead && styles.itemRead,
                      ]}
                    >
                      <View style={styles.itemTop}>
                        <View style={styles.tagRow}>
                          {!isRead && <View style={styles.unreadDot} />}
                          <Text style={[styles.severity, { color }]}>
                            {a.severity.toUpperCase()}
                          </Text>
                          <Text style={styles.statusTag}>
                            {isRead ? "READ" : "UNREAD"}
                          </Text>
                        </View>
                        <Text style={styles.code}>{a.project.code}</Text>
                      </View>
                      <Text
                        style={[
                          styles.itemTitle,
                          isRead && styles.itemTitleRead,
                        ]}
                      >
                        {a.title}
                      </Text>
                      <Text style={styles.itemProject}>{a.project.name}</Text>
                      <Text style={styles.itemDetail}>{a.detail}</Text>
                      <Text style={styles.itemMeta}>
                        {a.project.location} · {a.project.district}
                      </Text>

                      <Pressable
                        onPress={() => setReadStatus([a.id], !isRead)}
                        accessibilityRole="button"
                        accessibilityLabel={
                          isRead ? "Mark as unread" : "Mark as read"
                        }
                        style={[
                          styles.toggleButton,
                          isRead ? styles.toggleUnread : styles.toggleRead,
                        ]}
                      >
                        <Text
                          style={[
                            styles.toggleText,
                            isRead
                              ? styles.toggleUnreadText
                              : styles.toggleReadText,
                          ]}
                        >
                          {isRead ? "Mark as unread" : "Mark as read"}
                        </Text>
                      </Pressable>
                    </View>
                  );
                })}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </>
  );
}

import { useState } from "react";
function useSyncExternalStoreOpen() {
  return useState(false);
}

const styles = StyleSheet.create({
  bell: {
    width: 40,
    height: 40,
    borderRadius: 4,
    marginLeft: "auto",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.14)",
  },
  badge: {
    position: "absolute",
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: colors.red,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: { color: colors.white, fontSize: 9, fontWeight: "900" },

  backdrop: {
    flex: 1,
    justifyContent: "flex-start",
    alignItems: "flex-end",
    paddingTop: 70,
    paddingHorizontal: 12,
    backgroundColor: "rgba(7, 24, 53, 0.35)",
  },
  panel: {
    width: "94%",
    maxWidth: 420,
    maxHeight: "78%",
    padding: 14,
    borderRadius: 6,
    backgroundColor: colors.white,
  },
  panelHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  panelTitle: { color: colors.ink, fontSize: 15, fontWeight: "900" },
  panelSub: { color: colors.muted, fontSize: 9, marginTop: 2 },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 4,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.soft,
  },
  closeText: { color: colors.ink, fontSize: 20, lineHeight: 22 },

  bulkRow: { flexDirection: "row", gap: 8, marginBottom: 10 },
  openAlertsButton: {
    alignItems: "center",
    paddingVertical: 8,
    marginBottom: 8,
    borderRadius: 4,
    backgroundColor: colors.soft,
  },
  openAlertsText: { color: colors.blue, fontSize: 10, fontWeight: "800" },
  bulkButton: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 4,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.paper,
  },
  bulkText: { color: colors.ink, fontSize: 10, fontWeight: "800" },
  disabled: { opacity: 0.4 },

  empty: { color: colors.muted, fontSize: 11, paddingVertical: 16 },

  item: {
    paddingVertical: 10,
    paddingLeft: 10,
    borderLeftWidth: 3,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  itemRead: { opacity: 0.75 },
  itemTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  tagRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  unreadDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.blue,
  },
  severity: { fontSize: 8, fontWeight: "900", letterSpacing: 0.6 },
  statusTag: {
    color: colors.muted,
    fontSize: 7,
    fontWeight: "800",
    letterSpacing: 0.6,
  },
  code: { color: "#8290A4", fontSize: 8, fontWeight: "800" },
  itemTitle: {
    color: colors.ink,
    fontSize: 12,
    fontWeight: "800",
    marginTop: 4,
  },
  itemTitleRead: { fontWeight: "600" },
  itemProject: {
    color: colors.ink,
    fontSize: 10,
    fontWeight: "700",
    marginTop: 2,
  },
  itemDetail: { color: colors.ink, fontSize: 10, lineHeight: 15, marginTop: 4 },
  itemMeta: { color: colors.muted, fontSize: 9, marginTop: 4 },

  toggleButton: {
    alignSelf: "flex-start",
    marginTop: 8,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 4,
    borderWidth: 1,
  },
  toggleRead: { borderColor: colors.blue, backgroundColor: colors.soft },
  toggleUnread: { borderColor: colors.line, backgroundColor: colors.white },
  toggleText: { fontSize: 9, fontWeight: "800" },
  toggleReadText: { color: colors.blue },
  toggleUnreadText: { color: colors.muted },
});
