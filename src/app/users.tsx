import { useEffect, useMemo, useState } from "react";
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { NotificationBell } from "@/components/notification";
import { useMenu } from "@/components/menu-context";
import {
  ActivityEntry,
  AccountStatus,
  AppUser,
  assignableRoles,
  canManageUser,
  DEPARTMENTS,
  EMAIL_PATTERN,
  NewUserInput,
  PERMISSION_LABELS,
  ROLE_PERMISSIONS,
  ROLES,
  Role,
  STATUSES,
  UserPatch,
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
};

const PAGE_SIZE = 5;

const COLS = {
  name: 170,
  email: 210,
  department: 210,
  position: 180,
  role: 160,
  status: 180,
  created: 120,
  actions: 90,
};
const TABLE_WIDTH = Object.values(COLS).reduce((sum, w) => sum + w, 0);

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

type Note = { tone: "success" | "error"; text: string };
type ConfirmRequest = {
  title: string;
  message: string;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => void;
};
type FormValues = {
  name: string;
  email: string;
  position: string;
  department: string;
};
type FormErrors = Partial<Record<keyof FormValues, string>>;

function validate(values: FormValues): FormErrors {
  const errors: FormErrors = {};
  if (!values.name.trim()) errors.name = "Enter the full name.";
  const email = values.email.trim().toLowerCase();
  if (!email) errors.email = "Enter the official email address.";
  else if (!EMAIL_PATTERN.test(email))
    errors.email = "Enter a valid email address.";
  if (!values.position.trim())
    errors.position = "Enter the position or designation.";
  if (!values.department) errors.department = "Select a department.";
  return errors;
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

export default function UsersScreen() {
  const { toggle } = useMenu();
  const {
    users,
    activity,
    currentUser,
    can,
    addUser,
    updateUser,
    resendInvitation,
  } = useAuth();
  const canManage = can("manageUsers");

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<AccountStatus | "All">(
    "All",
  );
  const [roleFilter, setRoleFilter] = useState<Role | "All">("All");
  const [deptFilter, setDeptFilter] = useState<string | "All">("All");
  const [page, setPage] = useState(1);
  const [showCreate, setShowCreate] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [toast, setToast] = useState<Note | null>(null);
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const counts = {
    total: users.length,
    active: users.filter((u) => u.status === "Active").length,
    pending: users.filter((u) => u.status === "Pending Verification").length,
    deactivated: users.filter((u) => u.status === "Deactivated").length,
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u: AppUser) => {
      if (statusFilter !== "All" && u.status !== statusFilter) return false;
      if (roleFilter !== "All" && u.role !== roleFilter) return false;
      if (deptFilter !== "All" && u.department !== deptFilter) return false;
      if (!q) return true;
      return [u.name, u.email, u.position, u.department, u.role].some((v) =>
        v.toLowerCase().includes(q),
      );
    });
  }, [users, query, statusFilter, roleFilter, deptFilter]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const rows = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  const selected = users.find((u) => u.id === selectedId);

  const handleCreate = (input: NewUserInput): string | null => {
    const error = addUser(input);
    if (error) return error;
    setToast({
      tone: "success",
      text: `Account created for ${input.name.trim()}. A verification invitation has been issued.`,
    });
    setShowCreate(false);
    return null;
  };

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
              <Text style={styles.brandTitle}>User management</Text>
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
        <Text style={styles.eyebrow}>ACCESS CONTROL</Text>
        <Text style={styles.title}>Users and roles</Text>
        <Text style={styles.subtitle}>
          Create accounts, assign roles and departments, and control access.
        </Text>

        {!canManage ? (
          <View style={styles.restricted}>
            <Text style={styles.restrictedTitle}>Access restricted</Text>
            <Text style={styles.restrictedCopy}>
              Only Super Admins and Admins can manage users. Sign in with an
              authorized account to continue.
            </Text>
          </View>
        ) : (
          <>
            {toast && (
              <Pressable
                onPress={() => setToast(null)}
                accessibilityRole="alert"
                style={[
                  styles.toast,
                  toast.tone === "error"
                    ? styles.toastError
                    : styles.toastSuccess,
                ]}
              >
                <Text style={styles.toastText}>{toast.text}</Text>
              </Pressable>
            )}

            <View style={styles.statGrid}>
              <Stat
                label="TOTAL USERS"
                value={counts.total}
                color={colors.blue}
              />
              <Stat label="ACTIVE" value={counts.active} color={colors.green} />
              <Stat
                label="PENDING VERIFICATION"
                value={counts.pending}
                color={colors.amber}
              />
              <Stat
                label="DEACTIVATED"
                value={counts.deactivated}
                color={colors.red}
              />
            </View>

            <View style={styles.toolbar}>
              <TextInput
                value={query}
                onChangeText={(text) => {
                  setQuery(text);
                  setPage(1);
                }}
                placeholder="Search name, email, position, office"
                placeholderTextColor="#8A97A9"
                accessibilityLabel="Search users"
                style={styles.search}
              />
              <Pressable
                onPress={() => setShowCreate(true)}
                accessibilityRole="button"
                style={styles.createButton}
              >
                <Text style={styles.createButtonText}>+ Create User</Text>
              </Pressable>
            </View>

            <FilterRow
              label="STATUS"
              options={["All", ...STATUSES]}
              value={statusFilter}
              onChange={(v) => {
                setStatusFilter(v as AccountStatus | "All");
                setPage(1);
              }}
            />
            <FilterRow
              label="ROLE"
              options={["All", ...ROLES]}
              value={roleFilter}
              onChange={(v) => {
                setRoleFilter(v as Role | "All");
                setPage(1);
              }}
            />
            <FilterRow
              label="DEPARTMENT"
              options={["All", ...DEPARTMENTS]}
              value={deptFilter}
              onChange={(v) => {
                setDeptFilter(v);
                setPage(1);
              }}
            />

            <View style={styles.resultsRow}>
              <Text style={styles.resultsText}>
                {filtered.length} {filtered.length === 1 ? "user" : "users"}
              </Text>
              <Text style={styles.resultsText}>
                Page {currentPage} of {pageCount}
              </Text>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator>
              <View style={{ width: TABLE_WIDTH }}>
                <View style={styles.tableHead}>
                  <HeadCell width={COLS.name} label="FULL NAME" />
                  <HeadCell width={COLS.email} label="EMAIL" />
                  <HeadCell width={COLS.department} label="DEPARTMENT" />
                  <HeadCell width={COLS.position} label="POSITION" />
                  <HeadCell width={COLS.role} label="ROLE" />
                  <HeadCell width={COLS.status} label="STATUS" />
                  <HeadCell width={COLS.created} label="CREATED" />
                  <HeadCell width={COLS.actions} label="ACTIONS" />
                </View>

                {rows.length === 0 ? (
                  <Text style={styles.emptyRow}>
                    No users match these filters.
                  </Text>
                ) : (
                  rows.map((u: AppUser) => {
                    const isSelf = u.id === currentUser?.id;
                    return (
                      <View key={u.id} style={styles.tableRow}>
                        <Cell width={COLS.name}>
                          <Text style={styles.cellStrong} numberOfLines={1}>
                            {u.name}
                            {isSelf ? " (you)" : ""}
                          </Text>
                        </Cell>
                        <Cell width={COLS.email}>
                          <Text style={styles.cellText} numberOfLines={1}>
                            {u.email}
                          </Text>
                        </Cell>
                        <Cell width={COLS.department}>
                          <Text style={styles.cellText} numberOfLines={2}>
                            {u.department}
                          </Text>
                        </Cell>
                        <Cell width={COLS.position}>
                          <Text style={styles.cellText} numberOfLines={2}>
                            {u.position}
                          </Text>
                        </Cell>
                        <Cell width={COLS.role}>
                          <Pill label={u.role} color={ROLE_COLOR[u.role]} />
                        </Cell>
                        <Cell width={COLS.status}>
                          <Pill
                            label={u.status}
                            color={STATUS_COLOR[u.status]}
                          />
                        </Cell>
                        <Cell width={COLS.created}>
                          <Text style={styles.cellText}>
                            {formatDate(u.createdAt)}
                          </Text>
                        </Cell>
                        <Cell width={COLS.actions}>
                          <Pressable
                            onPress={() => setSelectedId(u.id)}
                            accessibilityRole="button"
                            accessibilityLabel={`View details for ${u.name}`}
                            style={styles.viewButton}
                          >
                            <Text style={styles.viewButtonText}>View</Text>
                          </Pressable>
                        </Cell>
                      </View>
                    );
                  })
                )}
              </View>
            </ScrollView>

            <View style={styles.pager}>
              <Pressable
                onPress={() => setPage(Math.max(1, currentPage - 1))}
                disabled={currentPage <= 1}
                accessibilityRole="button"
                style={[styles.pageButton, currentPage <= 1 && styles.disabled]}
              >
                <Text style={styles.pageButtonText}>‹ Previous</Text>
              </Pressable>
              <Text style={styles.pageInfo}>
                {currentPage} / {pageCount}
              </Text>
              <Pressable
                onPress={() => setPage(Math.min(pageCount, currentPage + 1))}
                disabled={currentPage >= pageCount}
                accessibilityRole="button"
                style={[
                  styles.pageButton,
                  currentPage >= pageCount && styles.disabled,
                ]}
              >
                <Text style={styles.pageButtonText}>Next ›</Text>
              </Pressable>
            </View>

            <Text style={styles.sectionHeading}>Recent activity</Text>
            <View style={styles.panel}>
              {activity.length === 0 ? (
                <Text style={styles.emptyText}>No activity recorded yet.</Text>
              ) : (
                activity
                  .slice(0, 6)
                  .map(
                    (
                      entry: ActivityEntry,
                      index: number,
                      list: ActivityEntry[],
                    ) => (
                      <ActivityRow
                        key={entry.id}
                        entry={entry}
                        last={index === list.length - 1}
                      />
                    ),
                  )
              )}
            </View>
          </>
        )}

        <Text style={styles.footnote}>
          Demo only. Accounts, activity, and invitations are kept in memory and
          reset when the app reloads. Invitation emails and server-side
          enforcement start once the Supabase backend is connected.
        </Text>
      </ScrollView>

      {showCreate && (
        <CreateUserModal
          assignable={assignableRoles(currentUser)}
          onSubmit={handleCreate}
          onClose={() => setShowCreate(false)}
        />
      )}

      {selected && (
        <UserDetailModal
          key={selected.id}
          user={selected}
          actor={currentUser}
          canManage={canManage}
          activity={activity}
          onClose={() => setSelectedId(null)}
          onSave={(id, patch) => updateUser(id, patch)}
          onResend={(id) => resendInvitation(id)}
          onAskConfirm={setConfirm}
        />
      )}

      {confirm && (
        <ConfirmDialog
          request={confirm}
          onCancel={() => setConfirm(null)}
          onConfirm={() => {
            confirm.onConfirm();
            setConfirm(null);
          }}
        />
      )}
    </View>
  );
}

// ---------- user details ----------

function UserDetailModal({
  user,
  actor,
  canManage,
  activity,
  onClose,
  onSave,
  onResend,
  onAskConfirm,
}: {
  user: AppUser;
  actor: AppUser | undefined;
  canManage: boolean;
  activity: ActivityEntry[];
  onClose: () => void;
  onSave: (id: string, patch: UserPatch) => string | null;
  onResend: (id: string) => string | null;
  onAskConfirm: (request: ConfirmRequest) => void;
}) {
  const isSelf = actor?.id === user.id;
  const manageable = canManage && canManageUser(actor, user);
  const roleOptions = assignableRoles(actor);
  const history = activity.filter((a) => a.targetId === user.id).slice(0, 8);

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({
    name: user.name,
    email: user.email,
    position: user.position,
    department: user.department,
    role: user.role as Role,
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [note, setNote] = useState<Note | null>(null);

  const startEdit = () => {
    setDraft({
      name: user.name,
      email: user.email,
      position: user.position,
      department: user.department,
      role: user.role,
    });
    setErrors({});
    setNote(null);
    setEditing(true);
  };

  const saveEdits = () => {
    const found = validate(draft);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const patch: UserPatch = {
      name: draft.name.trim(),
      email: draft.email.trim().toLowerCase(),
      position: draft.position.trim(),
      department: draft.department,
      role: draft.role,
    };

    const commit = () => {
      const error = onSave(user.id, patch);
      setNote(
        error
          ? { tone: "error", text: error }
          : { tone: "success", text: "Account details saved." },
      );
      if (!error) setEditing(false);
    };

    if (draft.role !== user.role) {
      onAskConfirm({
        title: "Change role?",
        message: `Change ${user.name} from ${user.role} to ${draft.role}? Their permissions change immediately.`,
        confirmLabel: "Change role",
        onConfirm: commit,
      });
    } else {
      commit();
    }
  };

  const askStatusChange = () => {
    const activate = user.status === "Deactivated";
    onAskConfirm({
      title: activate ? "Activate account?" : "Deactivate account?",
      message: activate
        ? `${user.name} will be able to sign in again.`
        : `${user.name} will be signed out and cannot sign in until the account is reactivated.`,
      confirmLabel: activate ? "Activate" : "Deactivate",
      danger: !activate,
      onConfirm: () => {
        const error = onSave(user.id, {
          status: activate ? "Active" : "Deactivated",
        });
        setNote(
          error
            ? { tone: "error", text: error }
            : {
                tone: "success",
                text: activate ? "Account activated." : "Account deactivated.",
              },
        );
      },
    });
  };

  const resend = () => {
    const error = onResend(user.id);
    setNote(
      error
        ? { tone: "error", text: error }
        : { tone: "success", text: "Verification invitation resent." },
    );
  };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityLabel="Close user details"
        />
        <View style={styles.dialog} accessibilityViewIsModal>
          <View style={styles.dialogHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.dialogEyebrow}>USER DETAILS</Text>
              <Text style={styles.dialogTitle} numberOfLines={1}>
                {user.name}
              </Text>
            </View>
            <Pill label={user.status} color={STATUS_COLOR[user.status]} />
            <CloseButton onPress={onClose} />
          </View>

          <ScrollView
            style={styles.dialogBody}
            keyboardShouldPersistTaps="handled"
          >
            {note && <Banner tone={note.tone} text={note.text} />}

            {isSelf ? (
              <Text style={styles.notice}>
                This is your account. You can update your name, email, and
                position, but not your own role, department, or status.
              </Text>
            ) : !manageable ? (
              <Text style={styles.notice}>
                Your role cannot change this account.
              </Text>
            ) : null}

            {editing ? (
              <>
                <Field
                  label="FULL NAME"
                  value={draft.name}
                  onChangeText={(t) => setDraft((d) => ({ ...d, name: t }))}
                  error={errors.name}
                />
                <Field
                  label="OFFICIAL EMAIL ADDRESS"
                  value={draft.email}
                  onChangeText={(t) => setDraft((d) => ({ ...d, email: t }))}
                  error={errors.email}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
                <Field
                  label="POSITION / DESIGNATION"
                  value={draft.position}
                  onChangeText={(t) => setDraft((d) => ({ ...d, position: t }))}
                  error={errors.position}
                />
                <Text style={styles.fieldLabel}>DEPARTMENT / OFFICE</Text>
                <ChoiceGroup
                  options={DEPARTMENTS}
                  value={draft.department}
                  onChange={(d) => setDraft((x) => ({ ...x, department: d }))}
                  disabled={isSelf}
                />
                {errors.department && (
                  <Text style={styles.fieldError}>{errors.department}</Text>
                )}
                <Text style={styles.fieldLabel}>ASSIGNED ROLE</Text>
                <ChoiceGroup
                  options={roleOptions}
                  value={draft.role}
                  onChange={(r) => setDraft((x) => ({ ...x, role: r as Role }))}
                  disabled={isSelf}
                />
                <View style={styles.actionRow}>
                  <Pressable
                    onPress={() => setEditing(false)}
                    accessibilityRole="button"
                    style={styles.secondaryButton}
                  >
                    <Text style={styles.secondaryButtonText}>Cancel</Text>
                  </Pressable>
                  <Pressable
                    onPress={saveEdits}
                    accessibilityRole="button"
                    style={styles.primaryButton}
                  >
                    <Text style={styles.primaryButtonText}>Save changes</Text>
                  </Pressable>
                </View>
              </>
            ) : (
              <>
                <InfoRow label="Email" value={user.email} />
                <InfoRow label="Department / office" value={user.department} />
                <InfoRow label="Position" value={user.position} />
                <InfoRow label="Assigned role" value={user.role} />
                <InfoRow label="Account status" value={user.status} />
                <InfoRow
                  label="Date created"
                  value={formatDate(user.createdAt)}
                />

                <View style={styles.permBox}>
                  <Text style={styles.permTitle}>Permissions</Text>
                  {ROLE_PERMISSIONS[user.role].map((p) => (
                    <Text key={p} style={styles.permItem}>
                      ✓ {PERMISSION_LABELS[p]}
                    </Text>
                  ))}
                </View>

                <View style={styles.actionRow}>
                  {manageable && (
                    <ActionButton label="Edit details" onPress={startEdit} />
                  )}
                  {manageable && user.status === "Pending Verification" && (
                    <ActionButton label="Resend invitation" onPress={resend} />
                  )}
                  {manageable && !isSelf && user.status !== "Deactivated" && (
                    <ActionButton
                      label="Deactivate"
                      danger
                      onPress={askStatusChange}
                    />
                  )}
                  {manageable && !isSelf && user.status === "Deactivated" && (
                    <ActionButton
                      label="Activate"
                      ok
                      onPress={askStatusChange}
                    />
                  )}
                </View>
              </>
            )}

            <Text style={styles.sectionHeading}>Activity</Text>
            {history.length === 0 ? (
              <Text style={styles.emptyText}>
                No activity recorded for this account yet.
              </Text>
            ) : (
              history.map((entry, index) => (
                <ActivityRow
                  key={entry.id}
                  entry={entry}
                  last={index === history.length - 1}
                />
              ))
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

// ---------- create user ----------

function CreateUserModal({
  assignable,
  onSubmit,
  onClose,
}: {
  assignable: Role[];
  onSubmit: (input: NewUserInput) => string | null;
  onClose: () => void;
}) {
  const [values, setValues] = useState<FormValues>({
    name: "",
    email: "",
    position: "",
    department: "",
  });
  const [role, setRole] = useState<Role>("Viewer");
  const [errors, setErrors] = useState<FormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  const setField = (key: keyof FormValues) => (text: string) =>
    setValues((v) => ({ ...v, [key]: text }));

  const submit = () => {
    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    const error = onSubmit({
      name: values.name.trim(),
      email: values.email.trim().toLowerCase(),
      position: values.position.trim(),
      department: values.department,
      role,
    });
    setFormError(error);
  };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityLabel="Close create user form"
        />
        <View style={styles.dialog} accessibilityViewIsModal>
          <View style={styles.dialogHeader}>
            <Text style={[styles.dialogTitle, { flex: 1 }]}>
              Create user account
            </Text>
            <CloseButton onPress={onClose} />
          </View>

          <ScrollView
            style={styles.dialogBody}
            keyboardShouldPersistTaps="handled"
          >
            <Field
              label="FULL NAME"
              value={values.name}
              onChangeText={setField("name")}
              error={errors.name}
            />
            <Field
              label="OFFICIAL EMAIL ADDRESS"
              value={values.email}
              onChangeText={setField("email")}
              error={errors.email}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <Field
              label="POSITION / DESIGNATION"
              value={values.position}
              onChangeText={setField("position")}
              error={errors.position}
            />

            <Text style={styles.fieldLabel}>DEPARTMENT / OFFICE</Text>
            <ChoiceGroup
              options={DEPARTMENTS}
              value={values.department}
              onChange={setField("department")}
            />
            {errors.department && (
              <Text style={styles.fieldError}>{errors.department}</Text>
            )}

            <Text style={styles.fieldLabel}>ASSIGNED ROLE</Text>
            <ChoiceGroup
              options={assignable}
              value={role}
              onChange={(r) => setRole(r as Role)}
            />

            <Text style={styles.hint}>
              No password is created. The person receives a verification
              invitation and signs in with a one-time code. Account status
              starts as Pending Verification.
            </Text>

            {formError && <Text style={styles.fieldError}>{formError}</Text>}

            <View style={styles.actionRow}>
              <Pressable
                onPress={onClose}
                accessibilityRole="button"
                style={styles.secondaryButton}
              >
                <Text style={styles.secondaryButtonText}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={submit}
                accessibilityRole="button"
                style={styles.primaryButton}
              >
                <Text style={styles.primaryButtonText}>Create account</Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

// ---------- confirmation ----------

function ConfirmDialog({
  request,
  onCancel,
  onConfirm,
}: {
  request: ConfirmRequest;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <View
          style={[styles.dialog, styles.confirmDialog]}
          accessibilityViewIsModal
        >
          <Text style={styles.dialogTitle}>{request.title}</Text>
          <Text style={styles.confirmMessage}>{request.message}</Text>
          <View style={styles.actionRow}>
            <Pressable
              onPress={onCancel}
              accessibilityRole="button"
              style={styles.secondaryButton}
            >
              <Text style={styles.secondaryButtonText}>Cancel</Text>
            </Pressable>
            <Pressable
              onPress={onConfirm}
              accessibilityRole="button"
              style={[
                styles.primaryButton,
                request.danger && styles.dangerSolid,
              ]}
            >
              <Text style={styles.primaryButtonText}>
                {request.confirmLabel}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

// ---------- small components ----------

function FilterRow({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <View style={styles.filterBlock}>
      <Text style={styles.filterLabel}>{label}</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterChips}
      >
        {options.map((opt) => (
          <Chip
            key={opt}
            label={opt}
            selected={opt === value}
            onPress={() => onChange(opt)}
          />
        ))}
      </ScrollView>
    </View>
  );
}

function ChoiceGroup({
  options,
  value,
  onChange,
  disabled = false,
}: {
  options: string[];
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  return (
    <View style={styles.choiceWrap}>
      {options.map((opt) => (
        <Chip
          key={opt}
          label={opt}
          selected={opt === value}
          disabled={disabled}
          onPress={() => onChange(opt)}
        />
      ))}
    </View>
  );
}

function Chip({
  label,
  selected,
  disabled = false,
  onPress,
}: {
  label: string;
  selected: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={() => {
        if (!disabled) onPress();
      }}
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      style={[
        styles.chip,
        selected && styles.chipActive,
        disabled && !selected && styles.chipOff,
      ]}
    >
      <Text style={[styles.chipText, selected && styles.chipTextActive]}>
        {label}
      </Text>
    </Pressable>
  );
}

function Field({
  label,
  value,
  onChangeText,
  error,
  keyboardType,
  autoCapitalize = "words",
}: {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  error?: string;
  keyboardType?: "default" | "email-address";
  autoCapitalize?: "none" | "words";
}) {
  return (
    <View>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        autoCorrect={false}
        accessibilityLabel={label}
        style={[styles.input, error ? styles.inputError : null]}
      />
      {error ? <Text style={styles.fieldError}>{error}</Text> : null}
    </View>
  );
}

function Stat({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) {
  return (
    <View style={[styles.statCard, { borderLeftColor: color }]}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
    </View>
  );
}

function Pill({ label, color }: { label: string; color: string }) {
  return (
    <View style={[styles.pill, { backgroundColor: `${color}1A` }]}>
      <Text style={[styles.pillText, { color }]} numberOfLines={1}>
        {label.toUpperCase()}
      </Text>
    </View>
  );
}

function Cell({
  width,
  children,
}: {
  width: number;
  children: React.ReactNode;
}) {
  return <View style={[styles.cell, { width }]}>{children}</View>;
}

function HeadCell({ width, label }: { width: number; label: string }) {
  return (
    <View style={[styles.cell, { width }]}>
      <Text style={styles.headText}>{label}</Text>
    </View>
  );
}

function CloseButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Close"
      style={styles.closeButton}
    >
      <Text style={styles.closeText}>×</Text>
    </Pressable>
  );
}

function ActionButton({
  label,
  onPress,
  danger = false,
  ok = false,
}: {
  label: string;
  onPress: () => void;
  danger?: boolean;
  ok?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={[
        styles.actionButton,
        danger && styles.dangerButton,
        ok && styles.okButton,
      ]}
    >
      <Text
        style={[
          styles.actionButtonText,
          danger && { color: colors.red },
          ok && { color: colors.green },
        ]}
      >
        {label}
      </Text>
    </Pressable>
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

function Banner({ tone, text }: { tone: "success" | "error"; text: string }) {
  return (
    <View
      style={[
        styles.toast,
        tone === "error" ? styles.toastError : styles.toastSuccess,
      ]}
    >
      <Text style={styles.toastText}>{text}</Text>
    </View>
  );
}

function ActivityRow({ entry, last }: { entry: ActivityEntry; last: boolean }) {
  return (
    <View style={[styles.activityRow, last && styles.lastRow]}>
      <Text style={styles.activityText}>{entry.action}</Text>
      <Text style={styles.activityMeta}>
        {entry.actor} · {formatDateTime(entry.at)}
      </Text>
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
    maxWidth: 900,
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

  restricted: {
    marginTop: 16,
    padding: 18,
    borderRadius: 4,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: "center",
  },
  restrictedTitle: { color: colors.red, fontSize: 13, fontWeight: "800" },
  restrictedCopy: {
    color: colors.muted,
    fontSize: 10,
    textAlign: "center",
    marginTop: 6,
    lineHeight: 15,
  },

  toast: { marginTop: 14, padding: 10, borderRadius: 4, borderLeftWidth: 3 },
  toastSuccess: { backgroundColor: colors.soft, borderLeftColor: colors.blue },
  toastError: { backgroundColor: "#FDECEE", borderLeftColor: colors.red },
  toastText: {
    color: colors.ink,
    fontSize: 10,
    fontWeight: "700",
    lineHeight: 15,
  },

  statGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 14 },
  statCard: {
    flexGrow: 1,
    flexBasis: 150,
    padding: 12,
    borderRadius: 4,
    borderLeftWidth: 3,
    backgroundColor: colors.white,
  },
  statLabel: {
    color: colors.muted,
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  statValue: { fontSize: 22, fontWeight: "900", marginTop: 4 },

  toolbar: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 14 },
  search: {
    flexGrow: 1,
    flexBasis: 220,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 4,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 12,
    color: colors.ink,
    backgroundColor: colors.white,
  },
  createButton: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 4,
    backgroundColor: colors.blue,
    justifyContent: "center",
  },
  createButtonText: { color: colors.white, fontSize: 11, fontWeight: "800" },

  filterBlock: { marginTop: 12 },
  filterLabel: {
    color: colors.muted,
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  filterChips: {
    flexDirection: "row",
    gap: 6,
    paddingTop: 6,
    paddingRight: 12,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 3,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
  },
  chipActive: { backgroundColor: colors.blue, borderColor: colors.blue },
  chipOff: { opacity: 0.45 },
  chipText: { color: colors.muted, fontSize: 10, fontWeight: "700" },
  chipTextActive: { color: colors.white },
  choiceWrap: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 },

  resultsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 16,
    marginBottom: 8,
  },
  resultsText: { color: colors.ink, fontSize: 11, fontWeight: "800" },

  tableHead: {
    flexDirection: "row",
    backgroundColor: colors.soft,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    borderWidth: 1,
    borderColor: colors.line,
  },
  headText: {
    color: colors.muted,
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 0.6,
  },
  tableRow: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 54,
    backgroundColor: colors.white,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.line,
  },
  cell: {
    paddingHorizontal: 10,
    paddingVertical: 10,
    justifyContent: "center",
  },
  cellStrong: { color: colors.ink, fontSize: 11, fontWeight: "800" },
  cellText: { color: colors.ink, fontSize: 10, lineHeight: 14 },
  emptyRow: {
    padding: 16,
    color: colors.muted,
    fontSize: 11,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
  },

  pill: {
    alignSelf: "flex-start",
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 3,
  },
  pillText: { fontSize: 8, fontWeight: "900", letterSpacing: 0.5 },

  viewButton: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.blue,
    backgroundColor: colors.soft,
    alignSelf: "flex-start",
  },
  viewButtonText: { color: colors.blue, fontSize: 10, fontWeight: "800" },

  pager: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 12,
  },
  pageButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
  },
  pageButtonText: { color: colors.ink, fontSize: 10, fontWeight: "800" },
  pageInfo: { color: colors.muted, fontSize: 10, fontWeight: "700" },
  disabled: { opacity: 0.4 },

  sectionHeading: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: "800",
    marginTop: 22,
    marginBottom: 8,
  },
  panel: {
    padding: 14,
    borderRadius: 4,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
  },
  activityRow: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#EDF1F6",
  },
  lastRow: { borderBottomWidth: 0 },
  activityText: {
    color: colors.ink,
    fontSize: 10,
    fontWeight: "700",
    lineHeight: 14,
  },
  activityMeta: { color: colors.muted, fontSize: 9, marginTop: 3 },
  emptyText: { color: colors.muted, fontSize: 11, paddingVertical: 8 },

  backdrop: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 14,
    backgroundColor: "rgba(7, 24, 53, 0.45)",
  },
  dialog: {
    width: "100%",
    maxWidth: 520,
    maxHeight: "88%",
    borderRadius: 6,
    backgroundColor: colors.white,
    overflow: "hidden",
  },
  confirmDialog: { maxHeight: undefined, padding: 18 },
  dialogHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  dialogEyebrow: {
    color: colors.muted,
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  dialogTitle: { color: colors.ink, fontSize: 15, fontWeight: "900" },
  dialogBody: { paddingHorizontal: 16, paddingVertical: 14 },
  confirmMessage: {
    color: colors.muted,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 8,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 4,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.soft,
  },
  closeText: { color: colors.ink, fontSize: 20, lineHeight: 22 },

  notice: {
    color: colors.muted,
    fontSize: 10,
    lineHeight: 15,
    padding: 10,
    borderRadius: 4,
    backgroundColor: colors.paper,
    marginBottom: 10,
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

  permBox: {
    marginTop: 12,
    padding: 12,
    borderRadius: 4,
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.line,
  },
  permTitle: {
    color: colors.ink,
    fontSize: 10,
    fontWeight: "800",
    marginBottom: 4,
  },
  permItem: { color: colors.ink, fontSize: 10, lineHeight: 16 },

  actionRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 14,
  },
  actionButton: {
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.paper,
  },
  actionButtonText: { color: colors.ink, fontSize: 10, fontWeight: "800" },
  dangerButton: { borderColor: "#F5C2C8", backgroundColor: "#FDECEE" },
  okButton: { borderColor: "#BFE3D2", backgroundColor: "#E6F3EC" },

  primaryButton: {
    flexGrow: 1,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 4,
    alignItems: "center",
    backgroundColor: colors.blue,
  },
  primaryButtonText: { color: colors.white, fontSize: 11, fontWeight: "800" },
  dangerSolid: { backgroundColor: colors.red },
  secondaryButton: {
    flexGrow: 1,
    paddingVertical: 11,
    paddingHorizontal: 14,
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
  inputError: { borderColor: colors.red },
  fieldError: {
    color: colors.red,
    fontSize: 10,
    fontWeight: "700",
    marginTop: 5,
  },
  hint: { color: colors.muted, fontSize: 9, lineHeight: 14, marginTop: 14 },

  footnote: {
    color: "#8390A2",
    fontSize: 9,
    lineHeight: 14,
    marginTop: 18,
    textAlign: "center",
  },
});
