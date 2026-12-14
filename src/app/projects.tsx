import { SymbolView } from "expo-symbols";
import { useState } from "react";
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

import { HeaderActions } from "@/components/header-actions";
import { useMenu } from "@/components/menu-context";
import {
  MonitoringProject,
  ProjectStatus,
  projects,
} from "@/constants/projects";

const palette = {
  blue: "#073B9A",
  ink: "#15243B",
  muted: "#64748B",
  paper: "#F4F7FB",
  white: "#FFFFFF",
  line: "#E3E9F1",
  red: "#E9233A",
  teal: "#0A9B9A",
  green: "#16845B",
  amber: "#B36B00",
};

type ProjectFilter = "All" | ProjectStatus;

const filters: ProjectFilter[] = ["All", "On track", "At risk", "Completed"];

function statusColor(status: ProjectStatus) {
  if (status === "At risk") return palette.red;
  if (status === "Completed") return palette.green;
  return palette.teal;
}

function ProjectCard({
  project,
  onPress,
}: {
  project: MonitoringProject;
  onPress: () => void;
}) {
  const accent = statusColor(project.status);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`View details for ${project.name}`}
      style={({ pressed }) => [styles.projectCard, pressed && styles.pressed]}
    >
      <View style={styles.cardTopline}>
        <View style={[styles.statusPill, { backgroundColor: `${accent}14` }]}>
          <View style={[styles.statusDot, { backgroundColor: accent }]} />
          <Text style={[styles.statusText, { color: accent }]}>
            {project.status}
          </Text>
        </View>
        <Text style={styles.projectCode}>{project.code}</Text>
      </View>
      <Text style={styles.projectName}>{project.name}</Text>
      <View style={styles.locationRow}>
        <SymbolView
          name={{
            ios: "mappin.and.ellipse",
            android: "location_on",
            web: "location_on",
          }}
          size={14}
          tintColor={palette.blue}
        />
        <Text style={styles.locationText}>{project.location}</Text>
        <Text style={styles.districtText}>{project.district}</Text>
      </View>
      <View style={styles.progressHeading}>
        <Text style={styles.progressLabel}>Implementation progress</Text>
        <Text style={styles.progressValue}>{project.progress}%</Text>
      </View>
      <View style={styles.progressTrack}>
        <View
          style={[
            styles.progressFill,
            { width: `${project.progress}%`, backgroundColor: accent },
          ]}
        />
      </View>
      <View style={styles.cardFooter}>
        <View>
          <Text style={styles.metaLabel}>ALLOCATED BUDGET</Text>
          <Text style={styles.metaValue}>{project.budget}</Text>
        </View>
        <View style={styles.footerRight}>
          <Text style={styles.metaLabel}>TARGET COMPLETION</Text>
          <Text style={styles.metaValue}>{project.due}</Text>
        </View>
      </View>
    </Pressable>
  );
}

export default function ProjectsScreen() {
  const { toggle } = useMenu();
  const [activeFilter, setActiveFilter] = useState<ProjectFilter>("All");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const selected = projects.find((p) => p.id === selectedId);
  const normalizedQuery = query.trim().toLowerCase();
  const filteredProjects = projects.filter((project) => {
    const matchesStatus =
      activeFilter === "All" || project.status === activeFilter;
    const searchableText =
      `${project.name} ${project.location} ${project.district} ${project.code}`.toLowerCase();
    return matchesStatus && searchableText.includes(normalizedQuery);
  });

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
              <Text style={styles.brandTitle}>Project register</Text>
            </View>
            <HeaderActions />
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
          <View>
            <Text style={styles.eyebrow}>PROJECT MONITORING</Text>
            <Text style={styles.title}>All projects</Text>
            <Text style={styles.subtitle}>
              Track progress, funding and delivery across Cavite.
            </Text>
          </View>
          <View style={styles.totalBadge}>
            <Text style={styles.totalNumber}>{projects.length}</Text>
            <Text style={styles.totalLabel}>TOTAL</Text>
          </View>
        </View>

        <View style={styles.searchBox}>
          <SymbolView
            name={{ ios: "magnifyingglass", android: "search", web: "search" }}
            size={17}
            tintColor={palette.muted}
          />
          <TextInput
            accessibilityLabel="Search projects or locations"
            value={query}
            onChangeText={setQuery}
            placeholder="Search projects or locations"
            placeholderTextColor="#8A97A9"
            style={styles.searchInput}
            returnKeyType="search"
          />
          {query.length > 0 && (
            <Pressable
              onPress={() => setQuery("")}
              accessibilityRole="button"
              accessibilityLabel="Clear search"
            >
              <Text style={styles.clearSearch}>×</Text>
            </Pressable>
          )}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterList}
        >
          {filters.map((filter) => {
            const selectedFilter = filter === activeFilter;
            const count =
              filter === "All"
                ? projects.length
                : projects.filter((project) => project.status === filter)
                    .length;
            return (
              <Pressable
                key={filter}
                onPress={() => setActiveFilter(filter)}
                accessibilityRole="button"
                accessibilityState={{ selected: selectedFilter }}
                style={[
                  styles.filterButton,
                  selectedFilter && styles.filterButtonSelected,
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    selectedFilter && styles.filterTextSelected,
                  ]}
                >
                  {filter}
                </Text>
                <Text
                  style={[
                    styles.filterCount,
                    selectedFilter && styles.filterCountSelected,
                  ]}
                >
                  {count}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.resultsRow}>
          <Text style={styles.resultsText}>
            {filteredProjects.length}{" "}
            {filteredProjects.length === 1 ? "project" : "projects"}
          </Text>
          <Text style={styles.sampleNotice}>SAMPLE RECORDS</Text>
        </View>

        {filteredProjects.length > 0 ? (
          <View style={styles.projectList}>
            {filteredProjects.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                onPress={() => setSelectedId(project.id)}
              />
            ))}
          </View>
        ) : (
          <View style={styles.emptyState}>
            <SymbolView
              name={{
                ios: "folder",
                android: "folder_open",
                web: "folder_open",
              }}
              size={25}
              tintColor="#8A97A9"
            />
            <Text style={styles.emptyTitle}>No matching projects</Text>
            <Text style={styles.emptyCopy}>
              Try another search or status filter.
            </Text>
          </View>
        )}
        <Text style={styles.disclaimer}>
          Sample records only. Project details are illustrative and are not
          connected to a live agency system.
        </Text>
      </ScrollView>

      <Modal
        visible={selected !== undefined}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedId(null)}
      >
        {selected && (
          <View style={styles.modalRoot}>
            <Pressable
              style={StyleSheet.absoluteFill}
              onPress={() => setSelectedId(null)}
              accessibilityLabel="Close project details"
            />
            <View style={styles.detailCard} accessibilityViewIsModal>
              <View style={styles.detailHeader}>
                <View
                  style={[
                    styles.statusPill,
                    { backgroundColor: `${statusColor(selected.status)}18` },
                  ]}
                >
                  <View
                    style={[
                      styles.statusDot,
                      { backgroundColor: statusColor(selected.status) },
                    ]}
                  />
                  <Text
                    style={[
                      styles.statusText,
                      { color: statusColor(selected.status) },
                    ]}
                  >
                    {selected.status}
                  </Text>
                </View>
                <Pressable
                  onPress={() => setSelectedId(null)}
                  accessibilityRole="button"
                  accessibilityLabel="Close project details"
                  style={styles.detailClose}
                >
                  <Text style={styles.detailCloseText}>×</Text>
                </Pressable>
              </View>

              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.detailContent}
              >
                <Text style={styles.detailEyebrow}>{selected.code}</Text>
                <Text style={styles.detailTitle}>{selected.name}</Text>
                <Text style={styles.detailLocation}>
                  {selected.location} · {selected.district}
                </Text>

                <View style={styles.detailProgressHeading}>
                  <Text style={styles.detailLabel}>
                    IMPLEMENTATION PROGRESS
                  </Text>
                  <Text style={styles.detailPercent}>{selected.progress}%</Text>
                </View>
                <View style={styles.detailProgressTrack}>
                  <View
                    style={[
                      styles.detailProgressFill,
                      {
                        width: `${selected.progress}%`,
                        backgroundColor: statusColor(selected.status),
                      },
                    ]}
                  />
                </View>

                <View style={styles.detailMetrics}>
                  <View style={styles.detailMetric}>
                    <Text style={styles.detailLabel}>ALLOCATED BUDGET</Text>
                    <Text style={styles.detailMetricValue}>
                      {selected.budget}
                    </Text>
                  </View>
                  <View style={styles.detailMetric}>
                    <Text style={styles.detailLabel}>TARGET COMPLETION</Text>
                    <Text style={styles.detailMetricValue}>{selected.due}</Text>
                  </View>
                </View>

                <View style={styles.handlerBox}>
                  <Text style={styles.detailLabel}>HANDLED BY</Text>
                  <Text style={styles.handlerName}>{selected.handledBy}</Text>
                  <Text style={styles.handlerRole}>
                    {selected.handledByPosition}
                  </Text>
                </View>
              </ScrollView>
            </View>
          </View>
        )}
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.paper },
  headerSafeArea: { backgroundColor: palette.blue },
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
    backgroundColor: palette.white,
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
    color: palette.white,
    fontWeight: "800",
    fontSize: 16,
    marginTop: 2,
  },
  scroll: { flex: 1 },
  content: {
    paddingHorizontal: 18,
    paddingTop: 21,
    paddingBottom: 30,
    maxWidth: 720,
    alignSelf: "center",
    width: "100%",
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 18,
  },
  eyebrow: {
    color: palette.blue,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1,
  },
  title: { color: palette.ink, fontSize: 23, fontWeight: "900", marginTop: 4 },
  subtitle: { color: palette.muted, fontSize: 11, marginTop: 5 },
  totalBadge: {
    width: 52,
    height: 52,
    borderRadius: 4,
    backgroundColor: palette.blue,
    alignItems: "center",
    justifyContent: "center",
  },
  totalNumber: {
    color: palette.white,
    fontSize: 18,
    lineHeight: 21,
    fontWeight: "900",
  },
  totalLabel: {
    color: "#C4D8FC",
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 0.6,
  },
  searchBox: {
    minHeight: 46,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    paddingHorizontal: 12,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: palette.line,
    backgroundColor: palette.white,
  },
  searchInput: {
    flex: 1,
    color: palette.ink,
    fontSize: 12,
    paddingVertical: 10,
  },
  clearSearch: {
    color: palette.muted,
    fontSize: 22,
    lineHeight: 24,
    paddingHorizontal: 3,
  },
  filterList: { gap: 7, paddingVertical: 14 },
  filterButton: {
    minHeight: 34,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    borderRadius: 3,
    borderWidth: 1,
    borderColor: palette.line,
    paddingHorizontal: 10,
    backgroundColor: palette.white,
  },
  filterButtonSelected: {
    backgroundColor: palette.blue,
    borderColor: palette.blue,
  },
  filterText: { color: palette.muted, fontSize: 10, fontWeight: "700" },
  filterTextSelected: { color: palette.white },
  filterCount: { color: "#65758B", fontSize: 9, fontWeight: "800" },
  filterCountSelected: { color: "#D5E3FC" },
  resultsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 9,
  },
  resultsText: { color: palette.ink, fontSize: 11, fontWeight: "800" },
  sampleNotice: {
    color: palette.amber,
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  projectList: { gap: 10 },
  projectCard: {
    backgroundColor: palette.white,
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: 4,
    padding: 14,
  },
  pressed: { opacity: 0.85 },
  cardTopline: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderRadius: 3,
    paddingHorizontal: 7,
    paddingVertical: 4,
  },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 9, fontWeight: "800" },
  projectCode: {
    color: "#8290A4",
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 0.7,
  },
  projectName: {
    color: palette.ink,
    fontSize: 14,
    lineHeight: 19,
    fontWeight: "800",
    marginTop: 10,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 7,
  },
  locationText: { color: palette.ink, fontSize: 10, fontWeight: "700" },
  districtText: { color: palette.muted, fontSize: 9, marginLeft: "auto" },
  progressHeading: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 15,
    marginBottom: 6,
  },
  progressLabel: { color: palette.muted, fontSize: 9 },
  progressValue: { color: palette.ink, fontSize: 9, fontWeight: "800" },
  progressTrack: {
    height: 5,
    backgroundColor: "#E9EEF5",
    borderRadius: 3,
    overflow: "hidden",
  },
  progressFill: { height: "100%", borderRadius: 3 },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingTop: 12,
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#EDF1F6",
  },
  footerRight: { alignItems: "flex-end" },
  metaLabel: {
    color: palette.muted,
    fontSize: 8,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  metaValue: {
    color: palette.ink,
    fontSize: 10,
    fontWeight: "800",
    marginTop: 4,
  },
  emptyState: {
    minHeight: 190,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: palette.white,
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: 4,
    gap: 8,
  },
  emptyTitle: { color: palette.ink, fontSize: 14, fontWeight: "800" },
  emptyCopy: { color: palette.muted, fontSize: 11 },
  disclaimer: {
    color: "#8390A2",
    fontSize: 9,
    lineHeight: 14,
    marginTop: 17,
    textAlign: "center",
  },

  // Details panel (centered)
  modalRoot: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
    paddingVertical: 24,
    backgroundColor: "rgba(7, 24, 53, 0.48)",
  },
  detailCard: {
    width: "94%",
    maxWidth: 460,
    maxHeight: "86%",
    borderRadius: 6,
    backgroundColor: palette.white,
    overflow: "hidden",
  },
  detailHeader: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: palette.line,
  },
  detailClose: {
    width: 34,
    height: 34,
    borderRadius: 4,
    backgroundColor: palette.paper,
    alignItems: "center",
    justifyContent: "center",
  },
  detailCloseText: { color: palette.ink, fontSize: 22, lineHeight: 24 },
  detailContent: { padding: 16 },
  detailEyebrow: {
    color: palette.muted,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  detailTitle: {
    color: palette.ink,
    fontSize: 19,
    lineHeight: 25,
    fontWeight: "900",
    marginTop: 7,
  },
  detailLocation: { color: palette.muted, fontSize: 12, marginTop: 6 },
  detailProgressHeading: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 20,
    marginBottom: 8,
  },
  detailLabel: {
    color: palette.muted,
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 0.4,
  },
  detailPercent: { color: palette.blue, fontSize: 14, fontWeight: "900" },
  detailProgressTrack: {
    height: 7,
    borderRadius: 4,
    backgroundColor: "#E9EEF5",
    overflow: "hidden",
  },
  detailProgressFill: { height: "100%", borderRadius: 4 },
  detailMetrics: { flexDirection: "row", gap: 8, marginTop: 18 },
  detailMetric: {
    flex: 1,
    minWidth: 0,
    padding: 10,
    borderRadius: 4,
    backgroundColor: palette.paper,
  },
  detailMetricValue: {
    color: palette.ink,
    fontSize: 11,
    fontWeight: "800",
    marginTop: 6,
  },
  handlerBox: {
    marginTop: 12,
    padding: 10,
    borderRadius: 4,
    borderLeftWidth: 3,
    borderLeftColor: palette.blue,
    backgroundColor: palette.paper,
  },
  handlerName: {
    color: palette.ink,
    fontSize: 12,
    fontWeight: "800",
    marginTop: 6,
  },
  handlerRole: { color: palette.muted, fontSize: 10, marginTop: 2 },
});
