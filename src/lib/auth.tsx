import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useState,
} from "react";

import { POSITIONS } from "@/lib/positions";

export type Role =
  | "Super Admin"
  | "Admin"
  | "Project Manager"
  | "Project Staff"
  | "Field Personnel"
  | "Viewer";

export type AccountStatus = "Active" | "Pending Verification" | "Deactivated";

export type Permission =
  | "viewData"
  | "logIssue"
  | "resolveIssue"
  | "generateReports"
  | "manageProjects"
  | "manageUsers";

export type AppUser = {
  id: string;
  name: string;
  email: string;
  department: string;
  position: string;
  role: Role;
  status: AccountStatus;
  createdAt: string; // YYYY-MM-DD
};

export type NewUserInput = {
  name: string;
  email: string;
  department: string;
  position: string;
  role: Role;
};

export type UserPatch = Partial<
  Pick<
    AppUser,
    "name" | "email" | "department" | "position" | "role" | "status"
  >
>;

export type OwnProfilePatch = {
  name: string;
  position: string;
};

export type ActivityEntry = {
  id: string;
  at: string; // ISO timestamp
  actor: string;
  targetId: string | null;
  action: string;
};

export const ROLES: Role[] = [
  "Super Admin",
  "Admin",
  "Project Manager",
  "Project Staff",
  "Field Personnel",
  "Viewer",
];

export const ROLE_RANK: Record<Role, number> = {
  "Super Admin": 6,
  Admin: 5,
  "Project Manager": 4,
  "Project Staff": 3,
  "Field Personnel": 2,
  Viewer: 1,
};

export const STATUSES: AccountStatus[] = [
  "Active",
  "Pending Verification",
  "Deactivated",
];

// Placeholder office names. Replace with the official DICT Cavite structure.
export const DEPARTMENTS: string[] = [
  "Office of the Provincial ICT Coordinator",
  "Infrastructure and Connectivity",
  "Digital Government Services",
  "Capacity Building and Training",
  "Cybersecurity and Compliance",
  "Administrative and Finance",
];

export const PERMISSIONS: Permission[] = [
  "viewData",
  "logIssue",
  "resolveIssue",
  "generateReports",
  "manageProjects",
  "manageUsers",
];

export const PERMISSION_LABELS: Record<Permission, string> = {
  viewData: "View dashboard and projects",
  logIssue: "Log issues",
  resolveIssue: "Resolve issues",
  generateReports: "Generate reports",
  manageProjects: "Manage projects",
  manageUsers: "Manage users",
};

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  "Super Admin": [...PERMISSIONS],
  Admin: [
    "viewData",
    "logIssue",
    "resolveIssue",
    "generateReports",
    "manageProjects",
    "manageUsers",
  ],
  "Project Manager": [
    "viewData",
    "logIssue",
    "resolveIssue",
    "generateReports",
    "manageProjects",
  ],
  "Project Staff": ["viewData", "logIssue", "resolveIssue"],
  "Field Personnel": ["viewData", "logIssue"],
  Viewer: ["viewData"],
};

export function canAccessAlerts(user: AppUser | undefined): boolean {
  return (
    user?.status === "Active" &&
    POSITIONS.includes(user.position) &&
    ROLE_PERMISSIONS[user.role].includes("viewData")
  );
}

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Roles the actor is allowed to assign.
export function assignableRoles(actor: AppUser | undefined): Role[] {
  if (!actor || actor.status !== "Active") return [];
  return ROLES.filter(
    (r) => actor.role === "Super Admin" || ROLE_RANK[actor.role] > ROLE_RANK[r],
  );
}

// Whether the actor may manage the target account (self-protection is
// enforced separately in updateUser).
export function canManageUser(actor: AppUser | undefined, target: AppUser) {
  if (!actor || actor.status !== "Active") return false;
  if (actor.role === "Super Admin") return true;
  return ROLE_RANK[actor.role] > ROLE_RANK[target.role];
}

function defined<T extends Record<string, unknown>>(obj: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(obj).filter(([, v]) => v !== undefined),
  ) as Partial<T>;
}

// Sample accounts for testing. Replace with accounts from the database.
const SEED_USERS: AppUser[] = [
  {
    id: "u-superadmin",
    name: "Maria Santos",
    email: "m.santos@dict.gov.ph",
    department: DEPARTMENTS[0],
    position: "Chief Administrative Officer",
    role: "Super Admin",
    status: "Active",
    createdAt: "2026-01-05",
  },
  {
    id: "u-admin",
    name: "Rosario Dela Cruz",
    email: "r.delacruz@dict.gov.ph",
    department: DEPARTMENTS[5],
    position: "Administrative Assistant III",
    role: "Admin",
    status: "Active",
    createdAt: "2026-01-12",
  },
  {
    id: "u-pm",
    name: "Jose Reyes",
    email: "j.reyes@dict.gov.ph",
    department: DEPARTMENTS[1],
    position: "Engineer IV",
    role: "Project Manager",
    status: "Active",
    createdAt: "2026-01-20",
  },
  {
    id: "u-staff",
    name: "Ana Cruz",
    email: "a.cruz@dict.gov.ph",
    department: DEPARTMENTS[2],
    position: "Information Technology Officer II",
    role: "Project Staff",
    status: "Active",
    createdAt: "2026-02-03",
  },
  {
    id: "u-field",
    name: "Pedro Villanueva",
    email: "p.villanueva@dict.gov.ph",
    department: DEPARTMENTS[1],
    position: "Electronics and Communications Equipment Technician I",
    role: "Field Personnel",
    status: "Active",
    createdAt: "2026-02-10",
  },
  {
    id: "u-viewer",
    name: "Liza Mendoza",
    email: "l.mendoza@dict.gov.ph",
    department: DEPARTMENTS[0],
    position: "Planning Officer V",
    role: "Viewer",
    status: "Active",
    createdAt: "2026-02-18",
  },
  {
    id: "u-pending",
    name: "Carlo Bautista",
    email: "c.bautista@dict.gov.ph",
    department: DEPARTMENTS[3],
    position: "Training Specialist I",
    role: "Project Staff",
    status: "Pending Verification",
    createdAt: "2026-03-02",
  },
  {
    id: "u-deactivated",
    name: "Ramon Aquino",
    email: "r.aquino@dict.gov.ph",
    department: DEPARTMENTS[4],
    position: "Information Systems Analyst I",
    role: "Field Personnel",
    status: "Deactivated",
    createdAt: "2025-11-20",
  },
];

const SEED_ACTIVITY: ActivityEntry[] = [
  {
    id: "act-seed-1",
    at: new Date(Date.now() - 2 * 3600e3).toISOString(),
    actor: "Maria Santos",
    targetId: "u-pending",
    action: "Created account (pending verification)",
  },
  {
    id: "act-seed-2",
    at: new Date(Date.now() - 26 * 3600e3).toISOString(),
    actor: "Maria Santos",
    targetId: "u-deactivated",
    action: "Updated Ramon Aquino: status to Deactivated",
  },
  {
    id: "act-seed-3",
    at: new Date(Date.now() - 50 * 3600e3).toISOString(),
    actor: "Rosario Dela Cruz",
    targetId: "u-staff",
    action: "Updated Ana Cruz: role to Project Staff",
  },
];

type AuthValue = {
  users: AppUser[];
  activity: ActivityEntry[];
  currentUser: AppUser | undefined;
  can: (permission: Permission) => boolean;
  signIn: (id: string) => void;
  signOut: () => void;
  addUser: (input: NewUserInput) => string | null;
  updateUser: (id: string, patch: UserPatch) => string | null;
  updateOwnProfile: (patch: OwnProfilePatch) => string | null;
  resendInvitation: (id: string) => string | null;
};

const AuthContext = createContext<AuthValue | null>(null);

export function UserProvider({ children }: { children: ReactNode }) {
  const [users, setUsers] = useState<AppUser[]>(SEED_USERS);
  const [activity, setActivity] = useState<ActivityEntry[]>(SEED_ACTIVITY);
  const [currentId, setCurrentId] = useState<string | null>(null);

  const currentUser = users.find((u) => u.id === currentId);

  const can = useCallback(
    (permission: Permission) => {
      if (!currentUser || currentUser.status !== "Active") return false;
      return ROLE_PERMISSIONS[currentUser.role].includes(permission);
    },
    [currentUser],
  );

  const record = (actor: string, action: string, targetId: string | null) => {
    setActivity((prev) =>
      [
        {
          id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          at: new Date().toISOString(),
          actor,
          targetId,
          action,
        },
        ...prev,
      ].slice(0, 200),
    );
  };

  const signIn = (id: string) => {
    const target = users.find((u) => u.id === id);
    if (target?.status === "Active") setCurrentId(id);
  };

  const signOut = () => setCurrentId(null);

  // Returns an error message, or null on success.
  const addUser = (input: NewUserInput): string | null => {
    const actor = currentUser;
    if (!actor || !can("manageUsers"))
      return "You do not have permission to create users.";

    const name = input.name.trim();
    const email = input.email.trim().toLowerCase();
    const position = input.position.trim();

    if (!name) return "Enter the full name.";
    if (!EMAIL_PATTERN.test(email)) return "Enter a valid email address.";
    if (!POSITIONS.includes(position)) return "Select a valid position.";
    if (!DEPARTMENTS.includes(input.department))
      return "Select a valid department.";
    if (!assignableRoles(actor).includes(input.role))
      return "You cannot assign that role.";
    if (users.some((u) => u.email === email))
      return "That email is already registered.";

    const id = `u-${Date.now()}`;
    setUsers((prev) => [
      ...prev,
      {
        id,
        name,
        email,
        department: input.department,
        position,
        role: input.role,
        status: "Pending Verification",
        createdAt: new Date().toISOString().slice(0, 10),
      },
    ]);
    record(
      actor.name,
      `Created ${name} (pending verification). Invitation issued (demo)`,
      id,
    );
    return null;
  };

  // Returns an error message, or null on success.
  const updateUser = (id: string, patch: UserPatch): string | null => {
    const actor = currentUser;
    if (!actor || !can("manageUsers"))
      return "You do not have permission to edit users.";

    const target = users.find((u) => u.id === id);
    if (!target) return "User not found.";

    const isSelf = actor.id === target.id;
    if (!isSelf && !canManageUser(actor, target))
      return "Your role cannot change an account at this level.";

    const name = patch.name?.trim();
    const email = patch.email?.trim().toLowerCase();
    const position = patch.position?.trim();
    const roleChanged = patch.role !== undefined && patch.role !== target.role;
    const statusChanged =
      patch.status !== undefined && patch.status !== target.status;
    const deptChanged =
      patch.department !== undefined && patch.department !== target.department;

    if (isSelf && (roleChanged || statusChanged || deptChanged))
      return "You cannot change your own role, department, or status.";
    if (name !== undefined && !name) return "Enter the full name.";
    if (position !== undefined && !POSITIONS.includes(position))
      return "Select a valid position.";
    if (email !== undefined) {
      if (!EMAIL_PATTERN.test(email)) return "Enter a valid email address.";
      if (users.some((u) => u.id !== id && u.email === email))
        return "That email is already registered.";
    }
    if (
      roleChanged &&
      patch.role &&
      !assignableRoles(actor).includes(patch.role)
    )
      return "You cannot assign that role.";
    if (
      deptChanged &&
      patch.department &&
      !DEPARTMENTS.includes(patch.department)
    )
      return "Select a valid department.";

    const clean = defined({
      name,
      email,
      position,
      role: patch.role,
      department: patch.department,
      status: patch.status,
    });
    const next = { ...target, ...clean } as AppUser;

    const losesSuper =
      target.role === "Super Admin" &&
      target.status === "Active" &&
      !(next.role === "Super Admin" && next.status === "Active");
    if (
      losesSuper &&
      !users.some(
        (u) => u.id !== id && u.role === "Super Admin" && u.status === "Active",
      )
    ) {
      return "At least one active Super Admin is required.";
    }

    const changes: string[] = [];
    if (name && name !== target.name) changes.push("name");
    if (email && email !== target.email) changes.push("email");
    if (position && position !== target.position) changes.push("position");
    if (deptChanged) changes.push("department");
    if (roleChanged) changes.push(`role to ${patch.role}`);
    if (statusChanged) changes.push(`status to ${patch.status}`);

    setUsers((prev) => prev.map((u) => (u.id === id ? next : u)));
    if (changes.length > 0) {
      record(actor.name, `Updated ${target.name}: ${changes.join(", ")}`, id);
    }
    return null;
  };

  // Any signed-in user can edit their own name and position only.
  // Role, department, status, and email are not changed here.
  const updateOwnProfile = (patch: OwnProfilePatch): string | null => {
    const actor = currentUser;
    if (!actor) return "You are not signed in.";

    const name = patch.name.trim();
    const position = patch.position.trim();
    if (!name) return "Enter your full name.";
    if (!POSITIONS.includes(position)) return "Select a valid position.";

    const changes: string[] = [];
    if (name !== actor.name) changes.push("name");
    if (position !== actor.position) changes.push("position");
    if (changes.length === 0) return null;

    setUsers((prev) =>
      prev.map((u) => (u.id === actor.id ? { ...u, name, position } : u)),
    );
    record(name, `Updated own profile: ${changes.join(", ")}`, actor.id);
    return null;
  };

  // Returns an error message, or null on success.
  const resendInvitation = (id: string): string | null => {
    const actor = currentUser;
    if (!actor || !can("manageUsers"))
      return "You do not have permission to do this.";
    const target = users.find((u) => u.id === id);
    if (!target) return "User not found.";
    if (actor.id === target.id || !canManageUser(actor, target))
      return "Your role cannot change an account at this level.";
    if (target.status !== "Pending Verification")
      return "Invitations can only be resent to pending accounts.";

    record(
      actor.name,
      `Resent verification invitation to ${target.email} (demo)`,
      id,
    );
    return null;
  };

  return (
    <AuthContext.Provider
      value={{
        users,
        activity,
        currentUser,
        can,
        signIn,
        signOut,
        addUser,
        updateUser,
        updateOwnProfile,
        resendInvitation,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside UserProvider");
  return context;
}
