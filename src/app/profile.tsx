import { useState } from "react";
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
import { Link } from "expo-router";

import { NotificationBell } from "@/components/notification";
import { useMenu } from "@/components/menu-context";
import {
  AccountStatus,
  ActivityEntry,
  AppUser,
  PERMISSION_LABELS,
  PERMISSIONS,
  ROLE_PERMISSIONS,
  Role,
  useAuth,
} from "@/lib/auth";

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
  gold: "#F6C445",
};

const STATUS_COLOR: Record<AccountStatus, string> = {
  Active: colors.green,
  "Pending Verification": colors.amber,
  Deactivated: colors.red,
};

const ROLE_COLOR: Record<Role, string> = {
  "Super Admin": "#5B2A86",
  Admin: colors.blue,
  "Project Manager": colors.teal,
  "Project Staff": "#3D6BB3",
  "Field Personnel": "#6B7A2A",
  Viewer: colors.muted,
};

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("en-PH", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function ProfileScreen() {
  const { toggle } = useMenu();
  const { currentUser, can, activity, updateOwnProfile, signOut } = useAuth();

  if (!currentUser) {
    return (
      <View style={styles.screen}>
        <SafeAreaView style={styles.center}>
          <Text style={styles.emptyTitle}>No one is signed in</Text>
        </SafeAreaView>
      </View>
    );
  }

  return (
    <ProfileContent
      key={currentUser.id}
      user={currentUser}
      canManageUsers={can("manageUsers")}
      activity={activity}
      onToggleMenu={toggle}
      onSaveProfile={updateOwnProfile}
      onSignOut={signOut}
    />
  );
}

function ProfileContent({
  user,
  canManageUsers,
  activity,
  onToggleMenu,
  onSaveProfile,
  onSignOut,
}: {
  user: AppUser;
  canManageUsers: boolean;
  activity: ActivityEntry[];
  onToggleMenu: () => void;
  onSaveProfile: (patch: { name: string; position: string }) => string | null;
  onSignOut: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user.name);
  const [position, setPosition] = useState(user.position);
  const [notice, setNotice] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  const myActivity = activity
    .filter((a) => a.targetId === user.id || a.actor === user.name)
    .slice(0, 6);

  const startEdit = () => {
    setName(user.name);
    setPosition(user.position);
    setNotice(null);
    setEditing(true);
  };

  const save = () => {
    const error = onSaveProfile({ name, position });
    if (error) {
      setNotice({ tone: "error", text: error });
      return;
    }
    setNotice({ tone: "success", text: "Profile updated." });
    setEditing(false);
  };

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="light-content" />
      <SafeAreaView edges={["top"]} style={styles.headerSafeArea}>
        <View style={styles.header}>
          <View style={styles.brandLine}>
            <Pressable
              onPress={onToggleMenu}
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
              <Text style={styles.brandTitle}>My profile</Text>
            </View>
            <NotificationBell />
          </View>
        </View>
      </SafeAreaView>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Identity card */}
        <View style={styles.identityCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials(user.name)}</Text>
          </View>
          <View style={styles.identityCopy}>
            <Text style={styles.identityName} numberOfLines={1}>
              {user.name}
            </Text>
            <Text style={styles.identityEmail} numberOfLines={1}>
              {user.email}
            </Text>
            <View style={styles.pillRow}>
              <Pill label={user.role} color={ROLE_COLOR[user.role]} />
              <Pill label={user.status} color={STATUS_COLOR[user.status]} />
            </View>
          </View>
        </View>

        {notice && (
          <View
            accessibilityRole="alert"
            style={[
              styles.banner,
              notice.tone === "error" ? styles.bannerError : styles.bannerOk,
            ]}
          >
            <Text style={styles.bannerText}>{notice.text}</Text>
          </View>
        )}

        {/* Personal details */}
        <View style={styles.sectionHead}>
          <Text style={styles.sectionTitle}>Personal details</Text>
          {!editing && (
            <Pressable
              onPress={startEdit}
              accessibilityRole="button"
              style={styles.editButton}
            >
              <Text style={styles.editButtonText}>Edit</Text>
            </Pressable>
          )}
        </View>

        <View style={styles.panel}>
          {editing ? (
            <>
              <Field label="FULL NAME" value={name} onChangeText={setName} />
              <Field
                label="POSITION / DESIGNATION"
                value={position}
                onChangeText={setPosition}
              />
              <Text style={styles.hint}>
                Your email, office, and role are managed by an administrator.
                Changing your email will require verification once the backend
                is connected.
              </Text>
              <View style={styles.actionRow}>
                <Pressable
                  onPress={() => setEditing(false)}
                  accessibilityRole="button"
                  style={styles.secondaryButton}
                >
                  <Text style={styles.secondaryButtonText}>Cancel</Text>
                </Pressable>
                <Pressable
                  onPress={save}
                  accessibilityRole="button"
                  style={styles.primaryButton}
                >
                  <Text style={styles.primaryButtonText}>Save changes</Text>
                </Pressable>
              </View>
            </>
          ) : (
            <>
              <InfoRow label="Full name" value={user.name} />
              <InfoRow label="Email" value={user.email} />
              <InfoRow label="Position" value={user.position} />
              <InfoRow label="Department / office" value={user.department} />
              <InfoRow label="Assigned role" value={user.role} />
              <InfoRow label="Account status" value={user.status} />
              <InfoRow
                label="Member since"
                value={formatDate(user.createdAt)}
              />
              <Text style={styles.hint}>
                To change your office or role, contact your administrator.
              </Text>
            </>
          )}
        </View>

        {/* Permissions */}
        <Text style={styles.sectionTitle}>Your permissions</Text>
        <View style={styles.panel}>
          {PERMISSIONS.map((p, index) => {
            const granted = ROLE_PERMISSIONS[user.role].includes(p);
            return (
              <View
                key={p}
                style={[
                  styles.permRow,
                  index === PERMISSIONS.length - 1 && styles.lastRow,
                ]}
              >
                <Text
                  style={[
                    styles.permMark,
                    { color: granted ? colors.green : colors.muted },
                  ]}
                >
                  {granted ? "✓" : "—"}
                </Text>
                <Text
                  style={[styles.permText, !granted && { color: colors.muted }]}
                >
                  {PERMISSION_LABELS[p]}
                </Text>
              </View>
            );
          })}
        </View>

        {/* Administration shortcut */}
        {canManageUsers && (
          <>
            <Text style={styles.sectionTitle}>Administration</Text>
            <View style={styles.panel}>
              <Text style={styles.adminCopy}>
                As {user.role}, you can create and manage user accounts.
              </Text>
              <Link href="/users" asChild>
                <Pressable
                  accessibilityRole="button"
                  style={styles.primaryButton}
                >
                  <Text style={styles.primaryButtonText}>
                    Open user management
                  </Text>
                </Pressable>
              </Link>
            </View>
          </>
        )}

        {/* Security */}
        <Text style={styles.sectionTitle}>Account security</Text>
        <View style={styles.panel}>
          <Text style={styles.securityCopy}>
            This account uses passwordless sign-in. You receive a six-digit code
            at your official email address each time you sign in. Codes expire
            after five minutes and can be used once.
          </Text>
          <Pressable
            onPress={onSignOut}
            accessibilityRole="button"
            accessibilityLabel="Sign out"
            style={styles.signOutButton}
          >
            <Text style={styles.signOutText}>Sign out</Text>
          </Pressable>
        </View>

        {/* Recent activity */}
        <Text style={styles.sectionTitle}>Recent activity</Text>
        <View style={styles.panel}>
          {myActivity.length === 0 ? (
            <Text style={styles.emptyText}>No activity recorded yet.</Text>
          ) : (
            myActivity.map((entry, index) => (
              <View
                key={entry.id}
                style={[
                  styles.activityRow,
                  index === myActivity.length - 1 && styles.lastRow,
                ]}
              >
                <Text style={styles.activityText}>{entry.action}</Text>
                <Text style={styles.activityMeta}>
                  {entry.actor} · {formatDateTime(entry.at)}
                </Text>
              </View>
            ))
          )}
        </View>

        <Text style={styles.footnote}>
          Demo build. Profile changes are kept in memory and reset when the app
          reloads.
        </Text>
      </ScrollView>
    </View>
  );
}

function Field({
  label,
  value,
  onChangeText,
}: {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
}) {
  return (
    <View>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        autoCorrect={false}
        accessibilityLabel={label}
        style={styles.input}
      />
    </View>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

function Pill({ label, color }: { label: string; color: string }) {
  return (
    <View style={[styles.pill, { backgroundColor: `${color}1A` }]}>
      <Text style={[styles.pillText, { color }]}>{label.toUpperCase()}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  emptyTitle: { color: colors.ink, fontSize: 14, fontWeight: "800" },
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

  identityCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16,
    borderRadius: 4,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
  },
  avatar: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: colors.blue,
    alignItems: "center",
    justifyContent: "center",
    borderBottomWidth: 3,
    borderBottomColor: colors.gold,
  },
  avatarText: { color: colors.white, fontSize: 20, fontWeight: "900" },
  identityCopy: { flex: 1 },
  identityName: { color: colors.ink, fontSize: 16, fontWeight: "900" },
  identityEmail: { color: colors.muted, fontSize: 10, marginTop: 2 },
  pillRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 8 },
  pill: {
    alignSelf: "flex-start",
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 3,
  },
  pillText: { fontSize: 8, fontWeight: "900", letterSpacing: 0.5 },

  banner: {
    marginTop: 14,
    padding: 10,
    borderRadius: 4,
    borderLeftWidth: 3,
  },
  bannerOk: { backgroundColor: colors.soft, borderLeftColor: colors.blue },
  bannerError: { backgroundColor: "#FDECEE", borderLeftColor: colors.red },
  bannerText: { color: colors.ink, fontSize: 10, fontWeight: "700" },

  sectionHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 22,
    marginBottom: 8,
  },
  sectionTitle: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: "800",
    marginTop: 22,
    marginBottom: 8,
  },
  editButton: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.blue,
    backgroundColor: colors.soft,
  },
  editButtonText: { color: colors.blue, fontSize: 10, fontWeight: "800" },

  panel: {
    padding: 14,
    borderRadius: 4,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#EDF1F6",
  },
  infoLabel: { color: colors.muted, fontSize: 10, fontWeight: "700" },
  infoValue: {
    color: colors.ink,
    fontSize: 10,
    fontWeight: "800",
    flexShrink: 1,
    textAlign: "right",
  },
  hint: {
    color: colors.muted,
    fontSize: 9,
    lineHeight: 14,
    marginTop: 12,
  },

  fieldLabel: {
    color: colors.muted,
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 0.8,
    marginTop: 10,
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
  actionRow: { flexDirection: "row", gap: 8, marginTop: 14 },
  primaryButton: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 4,
    alignItems: "center",
    backgroundColor: colors.blue,
  },
  primaryButtonText: { color: colors.white, fontSize: 11, fontWeight: "800" },
  secondaryButton: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 4,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
  },
  secondaryButtonText: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: "800",
  },

  permRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: "#EDF1F6",
  },
  permMark: { width: 14, fontSize: 12, fontWeight: "900", textAlign: "center" },
  permText: { color: colors.ink, fontSize: 10, fontWeight: "700" },
  lastRow: { borderBottomWidth: 0 },

  adminCopy: {
    color: colors.ink,
    fontSize: 10,
    lineHeight: 15,
    marginBottom: 12,
  },

  securityCopy: { color: colors.muted, fontSize: 10, lineHeight: 15 },
  signOutButton: {
    marginTop: 14,
    paddingVertical: 11,
    borderRadius: 4,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#F5C2C8",
    backgroundColor: "#FDECEE",
  },
  signOutText: { color: colors.red, fontSize: 11, fontWeight: "800" },

  activityRow: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#EDF1F6",
  },
  activityText: {
    color: colors.ink,
    fontSize: 10,
    fontWeight: "700",
    lineHeight: 14,
  },
  activityMeta: { color: colors.muted, fontSize: 9, marginTop: 3 },
  emptyText: { color: colors.muted, fontSize: 11, paddingVertical: 8 },

  footnote: {
    color: "#8390A2",
    fontSize: 9,
    lineHeight: 14,
    marginTop: 18,
    textAlign: "center",
  },
});
