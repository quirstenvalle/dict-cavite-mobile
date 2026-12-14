import { Link } from "expo-router";
import { SymbolView } from "expo-symbols";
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
import { useAuth } from "@/lib/auth";
import { useMenu } from "@/components/menu-context";
import { projects } from "@/constants/projects";
import { HeaderActions } from "@/components/header-actions";
import { ProjectMapPreview } from "@/components/project-map-preview";

const colors = {
  blue: "#073B9A",
  blueDeep: "#062B70",
  red: "#E9233A",
  teal: "#0A9B9A",
  gold: "#F6C445",
  ink: "#15243B",
  muted: "#64748B",
  line: "#E3E9F1",
  paper: "#F4F7FB",
  white: "#FFFFFF",
  green: "#16845B",
  amber: "#B36B00",
};

const recentUpdates = [
  {
    title: "Fiber backbone inspection",
    place: "Trece Martires City",
    time: "Today, 9:42 AM",
    color: colors.teal,
  },
  {
    title: "Community Wi-Fi site activated",
    place: "Indang",
    time: "Yesterday",
    color: colors.green,
  },
  {
    title: "Equipment delivery delayed",
    place: "Naic",
    time: "Yesterday",
    color: colors.red,
  },
];

function SectionHeading({
  title,
  action,
}: {
  title: string;
  action?: React.ReactNode;
}) {
  return (
    <View style={styles.sectionHeading}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {action}
    </View>
  );
}

export default function HomeScreen() {
  const { toggle } = useMenu();

  const activeCount = projects.filter(
    (project) => project.status !== "Completed",
  ).length;
  const atRiskCount = projects.filter(
    (project) => project.status === "At risk",
  ).length;
  const completedCount = projects.filter(
    (project) => project.status === "Completed",
  ).length;
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const reportDate = new Date()
    .toLocaleDateString("en-PH", {
      weekday: "long",
      month: "long",
      day: "numeric",
    })
    .toUpperCase();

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
              <Text style={styles.brandTitle}>Monitoring System</Text>
            </View>
            <HeaderActions />
          </View>
          <View style={styles.headerBottom}>
            <View>
              <Text style={styles.greeting}>{greeting}</Text>
              <Text style={styles.headerSubtitle}>ICT project overview</Text>
            </View>
          </View>
        </View>
      </SafeAreaView>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.summaryHeader}>
          <View>
            <Text style={styles.dateLabel}>{reportDate}</Text>
            <Text style={styles.pageTitle}>Province at a glance</Text>
          </View>
          <Link href="/analytics" asChild>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open analytics"
              style={styles.summaryIcon}
            >
              <SymbolView
                name={{
                  ios: "chart.bar.xaxis",
                  android: "bar_chart",
                  web: "bar_chart",
                }}
                size={20}
                tintColor={colors.blue}
              />
            </Pressable>
          </Link>
        </View>

        <View style={styles.statsGrid}>
          <View style={styles.statRow}>
            <View style={[styles.statCard, styles.statCardBlue]}>
              <Text style={styles.statLabel}>ACTIVE PROJECTS</Text>
              <Text style={[styles.statValue, { color: colors.blue }]}>
                {activeCount.toString().padStart(2, "0")}
              </Text>
              <Text style={styles.statFoot}>Across Cavite</Text>
            </View>
            <View style={[styles.statCard, styles.statCardGreen]}>
              <Text style={styles.statLabel}>ON TRACK</Text>
              <Text style={[styles.statValue, { color: colors.green }]}>
                {(activeCount - atRiskCount).toString().padStart(2, "0")}
              </Text>
              <Text style={styles.statFoot}>Within schedule</Text>
            </View>
          </View>
          <View style={styles.statRow}>
            <View style={[styles.statCard, styles.statCardRed]}>
              <Text style={styles.statLabel}>NEEDS ATTENTION</Text>
              <Text style={[styles.statValue, { color: colors.red }]}>
                {atRiskCount.toString().padStart(2, "0")}
              </Text>
              <Text style={styles.statFoot}>Review required</Text>
            </View>
            <View style={[styles.statCard, styles.statCardGold]}>
              <Text style={styles.statLabel}>COMPLETED</Text>
              <Text style={[styles.statValue, { color: colors.amber }]}>
                {completedCount.toString().padStart(2, "0")}
              </Text>
              <Text style={styles.statFoot}>This reporting cycle</Text>
            </View>
          </View>
        </View>

        <View style={styles.coverageBand}>
          <View style={styles.coverageHeading}>
            <View>
              <Text style={styles.coverageEyebrow}>SERVICE COVERAGE</Text>
              <Text style={styles.coverageTitle}>Cavite Province</Text>
            </View>
            <Link href="/map" asChild>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="View project locations on the map"
                hitSlop={8}
                style={styles.coveragePin}
              >
                <SymbolView
                  name={{
                    ios: "location.fill",
                    android: "location_on",
                    web: "location_on",
                  }}
                  size={20}
                  tintColor={colors.gold}
                />
              </Pressable>
            </Link>
          </View>
          <View style={styles.coverageStats}>
            <View style={styles.coverageStat}>
              <Text style={styles.coverageNumber}>22</Text>
              <Text style={styles.coverageCaption}>
                Cities & municipalities
              </Text>
            </View>
            <View style={styles.coverageDivider} />
            <View style={styles.coverageStat}>
              <Text style={styles.coverageNumber}>829</Text>
              <Text style={styles.coverageCaption}>Barangays</Text>
            </View>
            <View style={styles.coverageDivider} />
            <View style={styles.coverageStat}>
              <Text style={styles.coverageNumber}>8</Text>
              <Text style={styles.coverageCaption}>
                Congressional districts
              </Text>
            </View>
          </View>
        </View>

        <SectionHeading
          title="Project locations"
          action={
            <Link href="/map" style={styles.seeAll}>
              Open full map ›
            </Link>
          }
        />
        <View style={styles.mapCard}>
          <ProjectMapPreview />
          <View style={styles.mapCaption}>
            <Text style={styles.mapCaptionText}>
              {projects.length} project sites across Cavite · Tap a pin for
              details
            </Text>
          </View>
        </View>

        <SectionHeading
          title="Priority projects"
          action={
            <Link href="/projects" style={styles.seeAll}>
              View all ›
            </Link>
          }
        />
        <View style={styles.projectList}>
          {projects.slice(0, 3).map((project) => (
            <View key={project.id} style={styles.projectCard}>
              <View style={styles.projectTopline}>
                <View
                  style={[
                    styles.statusDot,
                    {
                      backgroundColor:
                        project.status === "At risk"
                          ? colors.red
                          : project.status === "Completed"
                            ? colors.green
                            : colors.teal,
                    },
                  ]}
                />
                <Text
                  style={[
                    styles.projectStatus,
                    {
                      color:
                        project.status === "At risk"
                          ? colors.red
                          : project.status === "Completed"
                            ? colors.green
                            : colors.teal,
                    },
                  ]}
                >
                  {project.status}
                </Text>
                <Text style={styles.projectCode}>{project.code}</Text>
              </View>
              <Text style={styles.projectName}>{project.name}</Text>
              <View style={styles.projectMeta}>
                <SymbolView
                  name={{ ios: "mappin", android: "place", web: "place" }}
                  size={13}
                  tintColor={colors.muted}
                />
                <Text style={styles.projectLocation}>{project.location}</Text>
                <Text style={styles.metaDot}>·</Text>
                <Text style={styles.projectDue}>Due {project.due}</Text>
              </View>
              <View style={styles.progressRow}>
                <View style={styles.progressTrack}>
                  <View
                    style={[
                      styles.progressFill,
                      {
                        width: `${project.progress}%`,
                        backgroundColor:
                          project.status === "At risk"
                            ? colors.red
                            : colors.blue,
                      },
                    ]}
                  />
                </View>
                <Text style={styles.progressValue}>{project.progress}%</Text>
              </View>
            </View>
          ))}
        </View>

        <SectionHeading title="Latest field updates" />
        <View style={styles.updatesList}>
          {recentUpdates.map((update, index) => (
            <View
              key={update.title}
              style={[
                styles.updateRow,
                index === recentUpdates.length - 1 && styles.lastUpdateRow,
              ]}
            >
              <View
                style={[styles.updateMarker, { backgroundColor: update.color }]}
              />
              <View style={styles.updateCopy}>
                <Text style={styles.updateTitle}>{update.title}</Text>
                <Text style={styles.updatePlace}>{update.place}</Text>
              </View>
              <Text style={styles.updateTime}>{update.time}</Text>
            </View>
          ))}
        </View>
        <Text style={styles.disclaimer}>
          Illustrative sample records. Connect an authorized data source to
          display live project information.
        </Text>
      </ScrollView>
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
  brandLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginLeft: 0,
  },
  brandMark: {
    width: 56,
    height: 48,
    borderRadius: 4,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
    padding: 4,
  },
  brandLogo: {
    width: "100%",
    height: "100%",
  },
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
  headerBottom: {
    marginTop: 22,
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
  },
  greeting: { color: colors.white, fontWeight: "800", fontSize: 23 },
  headerSubtitle: { color: "#C4D8FC", fontSize: 13, marginTop: 3 },
  scroll: { flex: 1 },
  content: {
    paddingHorizontal: 18,
    paddingTop: 20,
    paddingBottom: 30,
    maxWidth: 720,
    alignSelf: "center",
    width: "100%",
  },
  summaryHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  dateLabel: {
    color: colors.muted,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1,
  },
  pageTitle: {
    color: colors.ink,
    fontSize: 20,
    fontWeight: "800",
    marginTop: 4,
  },
  summaryIcon: {
    width: 38,
    height: 38,
    borderRadius: 4,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#E5EDFA",
  },
  statsGrid: { gap: 10 },
  statRow: { flexDirection: "row", gap: 10 },
  statCard: {
    flex: 1,
    minHeight: 103,
    paddingHorizontal: 13,
    paddingVertical: 12,
    borderRadius: 4,
    borderLeftWidth: 3,
    backgroundColor: colors.white,
  },
  statCardBlue: { borderLeftColor: colors.blue },
  statCardGreen: { borderLeftColor: colors.green },
  statCardRed: { borderLeftColor: colors.red },
  statCardGold: { borderLeftColor: colors.gold },
  statLabel: {
    color: colors.muted,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 0.4,
  },
  statValue: { fontSize: 28, lineHeight: 34, fontWeight: "900", marginTop: 4 },
  statFoot: { color: colors.muted, fontSize: 10, marginTop: 2 },
  coverageBand: {
    backgroundColor: colors.blue,
    borderRadius: 4,
    marginTop: 18,
    padding: 16,
  },
  coverageHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  coveragePin: {
    width: 36,
    height: 36,
    borderRadius: 4,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(246, 196, 69, 0.14)",
  },
  coverageEyebrow: {
    color: "#BCD2F7",
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1,
  },
  coverageTitle: {
    color: colors.white,
    fontSize: 16,
    fontWeight: "800",
    marginTop: 3,
  },
  coverageStats: { flexDirection: "row", alignItems: "center", marginTop: 16 },
  coverageStat: { flex: 1 },
  coverageNumber: { color: colors.white, fontSize: 22, fontWeight: "900" },
  coverageCaption: { color: "#D5E3FC", fontSize: 9, marginTop: 2 },
  coverageDivider: {
    width: 1,
    height: 34,
    backgroundColor: "#4C72B4",
    marginHorizontal: 9,
  },
  mapCard: {
    overflow: "hidden",
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
  },
  mapCaption: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  mapCaptionText: { color: colors.muted, fontSize: 10 },
  sectionHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 24,
    marginBottom: 11,
  },
  sectionTitle: { color: colors.ink, fontSize: 16, fontWeight: "800" },
  seeAll: { color: colors.blue, fontSize: 12, fontWeight: "800" },
  projectList: { gap: 9 },
  projectCard: {
    backgroundColor: colors.white,
    padding: 13,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.line,
  },
  projectTopline: { flexDirection: "row", alignItems: "center", gap: 6 },
  statusDot: { width: 7, height: 7, borderRadius: 4 },
  projectStatus: { fontSize: 10, fontWeight: "800" },
  projectCode: {
    marginLeft: "auto",
    color: "#8290A4",
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  projectName: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: "800",
    marginTop: 7,
  },
  projectMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 6,
  },
  projectLocation: { color: colors.muted, fontSize: 10 },
  metaDot: { color: "#AAB3C0", fontSize: 11, marginHorizontal: 2 },
  projectDue: { color: colors.muted, fontSize: 10 },
  progressRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    marginTop: 12,
  },
  progressTrack: {
    flex: 1,
    height: 5,
    borderRadius: 3,
    backgroundColor: "#E9EEF5",
    overflow: "hidden",
  },
  progressFill: { height: "100%", borderRadius: 3 },
  progressValue: {
    width: 32,
    textAlign: "right",
    color: colors.ink,
    fontSize: 10,
    fontWeight: "800",
  },
  updatesList: {
    backgroundColor: colors.white,
    borderRadius: 4,
    paddingHorizontal: 13,
    borderWidth: 1,
    borderColor: colors.line,
  },
  updateRow: {
    minHeight: 59,
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#EDF1F6",
    gap: 10,
  },
  lastUpdateRow: { borderBottomWidth: 0 },
  updateMarker: { width: 8, height: 8, borderRadius: 4 },
  updateCopy: { flex: 1 },
  updateTitle: { color: colors.ink, fontSize: 11, fontWeight: "700" },
  updatePlace: { color: colors.muted, fontSize: 10, marginTop: 3 },
  updateTime: { color: colors.muted, fontSize: 9 },
  disclaimer: {
    color: "#8390A2",
    fontSize: 9,
    lineHeight: 14,
    marginTop: 17,
    textAlign: "center",
  },
});
