import { useEffect } from "react";
import {
  TabList,
  TabListProps,
  TabSlot,
  TabTrigger,
  TabTriggerSlotProps,
  Tabs,
} from "expo-router/ui";
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { SymbolView } from "expo-symbols";

import { useMenu } from "@/components/menu-context";
import { canAccessAlerts, useAuth } from "@/lib/auth";

const colors = {
  blue: "#073B9A",
  ink: "#15243B",
  muted: "#64748B",
  paper: "#F4F7FB",
  white: "#FFFFFF",
  line: "#E3E9F1",
  red: "#E9233A",
};

type NavigationButtonProps = TabTriggerSlotProps & { onNavigate: () => void };

function NavigationButton({
  children,
  isFocused,
  onNavigate,
  ...props
}: NavigationButtonProps) {
  const { ref: slotRef, onPress, ...pressableProps } = props;
  const textColor = isFocused ? colors.blue : colors.ink;

  return (
    <Pressable
      {...pressableProps}
      onPress={(event) => {
        onPress?.(event);
        onNavigate();
      }}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.navigationButton,
        isFocused && styles.navigationButtonActive,
        pressed && styles.pressed,
      ]}
    >
      <View
        style={[styles.activeMark, isFocused && styles.activeMarkSelected]}
      />
      <Text style={[styles.navigationLabel, { color: textColor }]}>
        {children}
      </Text>
    </Pressable>
  );
}

type NavigationDrawerProps = TabListProps & {
  open: boolean;
  mobile: boolean;
  onClose: () => void;
  signedInName?: string;
  onSignOut: () => void;
};

function NavigationDrawer({
  children,
  open,
  mobile,
  onClose,
  signedInName,
  onSignOut,
  ...props
}: NavigationDrawerProps) {
  return (
    <View {...props} pointerEvents="box-none" style={styles.drawerRoot}>
      {mobile && open && (
        <Pressable
          onPress={onClose}
          style={styles.scrim}
          accessibilityLabel="Close navigation"
        />
      )}
      <SafeAreaView
        edges={["top", "bottom", "left"]}
        pointerEvents={open ? "auto" : "none"}
        style={[
          styles.sidebar,
          mobile ? styles.mobileSidebar : styles.desktopSidebar,
          !open &&
            (mobile ? styles.mobileSidebarHidden : styles.desktopSidebarHidden),
        ]}
      >
        <View style={styles.sidebarHeader}>
          <View style={styles.brandMark}>
            <Image
              source={require("../../assets/images/DICT.jpg")}
              style={styles.brandLogo}
              resizeMode="contain"
            />
          </View>
          <View style={styles.brandCopy}>
            <Text style={styles.brandEyebrow}>CAVITE PROVINCIAL OFFICE</Text>
            <Text style={styles.brandTitle}>Monitoring</Text>
          </View>
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Hide navigation"
            style={styles.closeButton}
          >
            <SymbolView
              name={{ ios: "xmark", android: "close", web: "close" }}
              size={16}
              tintColor={colors.ink}
            />
          </Pressable>
        </View>
        <Text style={styles.sectionLabel}>NAVIGATION</Text>
        <View style={styles.navigationList}>{children}</View>
        <View style={styles.sidebarFooter}>
          {signedInName && (
            <Pressable
              onPress={onSignOut}
              accessibilityRole="button"
              accessibilityLabel="Sign out"
              style={styles.signOutButton}
            >
              <Text style={styles.signOutText}>Sign out</Text>
              <Text style={styles.signOutName}>{signedInName}</Text>
            </Pressable>
          )}
          <Text style={styles.footerText}>DICT CAVITE</Text>
        </View>
      </SafeAreaView>
    </View>
  );
}

export default function AppNavigation() {
  const { width } = useWindowDimensions();
  const isMobile = width < 760;
  const { open, setOpen } = useMenu();
  const { can, currentUser, signOut } = useAuth();
  const canManage = can("manageUsers");
  const canViewAlerts = canAccessAlerts(currentUser);

  // Desktop starts with the drawer open, mobile starts closed.
  // Re-applies when the screen crosses the breakpoint.
  useEffect(() => {
    setOpen(!isMobile);
  }, [isMobile, setOpen]);

  const closeOnMobile = () => {
    if (isMobile) setOpen(false);
  };

  return (
    <Tabs style={styles.tabs}>
      <TabSlot
        style={[styles.content, !isMobile && open && styles.contentWithSidebar]}
      />
      <TabList asChild>
        <NavigationDrawer
          open={open}
          mobile={isMobile}
          onClose={() => setOpen(false)}
          signedInName={currentUser?.name}
          onSignOut={() => {
            signOut();
            closeOnMobile();
          }}
        >
          <TabTrigger name="home" href="/" asChild>
            <NavigationButton onNavigate={closeOnMobile}>
              Dashboard
            </NavigationButton>
          </TabTrigger>
          <TabTrigger name="projects" href="/projects" asChild>
            <NavigationButton onNavigate={closeOnMobile}>
              Projects
            </NavigationButton>
          </TabTrigger>
          <TabTrigger name="map" href="/map" asChild>
            <NavigationButton onNavigate={closeOnMobile}>Map</NavigationButton>
          </TabTrigger>
          {canViewAlerts ? (
            <TabTrigger name="alerts" href="/alerts" asChild>
              <NavigationButton onNavigate={closeOnMobile}>
                Alerts
              </NavigationButton>
            </TabTrigger>
          ) : (
            <TabTrigger name="alerts" href="/alerts" asChild>
              <View style={{ display: "none" }} />
            </TabTrigger>
          )}
          <TabTrigger name="reports" href="/reports" asChild>
            <NavigationButton onNavigate={closeOnMobile}>
              Reports
            </NavigationButton>
          </TabTrigger>

          {canManage ? (
            <TabTrigger name="users" href="/users" asChild>
              <NavigationButton onNavigate={closeOnMobile}>
                Users
              </NavigationButton>
            </TabTrigger>
          ) : (
            <TabTrigger name="users" href="/users" asChild>
              <View style={{ display: "none" }} />
            </TabTrigger>
          )}

          {/* Hidden: registers routes that open from other screens */}
          <TabTrigger name="profile" href="/profile" asChild>
            <View style={{ display: "none" }} />
          </TabTrigger>
          <TabTrigger name="analytics" href="/analytics" asChild>
            <View style={{ display: "none" }} />
          </TabTrigger>
        </NavigationDrawer>
      </TabList>
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabs: { flex: 1 },
  content: { flex: 1 },
  contentWithSidebar: { marginLeft: 264 },
  drawerRoot: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  sidebar: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    backgroundColor: colors.white,
    borderRightWidth: 1,
    borderRightColor: colors.line,
    paddingHorizontal: 13,
  },
  desktopSidebar: { width: 264 },
  mobileSidebar: { width: "84%", maxWidth: 320, zIndex: 2 },
  desktopSidebarHidden: { left: -264 },
  mobileSidebarHidden: { left: "-84%" },
  sidebarHeader: {
    minHeight: 65,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  brandMark: {
    width: 44,
    height: 40,
    borderRadius: 4,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
    padding: 3,
  },
  brandLogo: { width: "100%", height: "100%" },
  brandCopy: { flex: 1 },
  brandEyebrow: {
    color: colors.muted,
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  brandTitle: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: "900",
    marginTop: 2,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 4,
    backgroundColor: colors.paper,
    alignItems: "center",
    justifyContent: "center",
  },
  sectionLabel: {
    color: colors.muted,
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 1,
    marginTop: 22,
    marginBottom: 8,
    paddingHorizontal: 10,
  },
  navigationList: { gap: 4 },
  navigationButton: {
    minHeight: 42,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 4,
    paddingRight: 10,
  },
  navigationButtonActive: { backgroundColor: "#EDF3FF" },
  activeMark: {
    width: 3,
    height: 22,
    borderTopRightRadius: 2,
    borderBottomRightRadius: 2,
  },
  activeMarkSelected: { backgroundColor: colors.blue },
  navigationLabel: { fontSize: 12, fontWeight: "700" },
  pressed: { opacity: 0.7 },
  sidebarFooter: {
    marginTop: "auto",
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingVertical: 13,
  },
  signOutButton: {
    marginBottom: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: "#F5C2C8",
    backgroundColor: "#FDECEE",
  },
  signOutText: { color: colors.red, fontSize: 11, fontWeight: "800" },
  signOutName: { color: colors.muted, fontSize: 9, marginTop: 2 },
  footerText: {
    color: colors.muted,
    fontSize: 8,
    fontWeight: "700",
    letterSpacing: 0.6,
  },
  scrim: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "rgba(12, 28, 54, 0.35)",
    zIndex: 1,
  },
});
