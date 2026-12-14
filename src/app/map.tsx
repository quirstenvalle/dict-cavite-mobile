import { useState } from "react";
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import MapView, { Marker, type Region } from "react-native-maps";
import { NotificationBell } from "@/components/notification";
import { useMenu } from "@/components/menu-context";
import { ProjectStatus, projects } from "@/constants/projects";

const colors = {
  blue: "#073B9A",
  ink: "#15243B",
  muted: "#64748B",
  paper: "#F4F7FB",
  white: "#FFFFFF",
  line: "#E3E9F1",
  red: "#E9233A",
  teal: "#0A9B9A",
  green: "#16845B",
};

const caviteRegion: Region = {
  latitude: 14.31,
  longitude: 120.89,
  latitudeDelta: 0.62,
  longitudeDelta: 0.5,
};

function statusColor(status: ProjectStatus) {
  if (status === "At risk") return colors.red;
  if (status === "Completed") return colors.green;
  return colors.teal;
}

export default function ProjectMapScreen() {
  const { toggle } = useMenu();
  const [selectedId, setSelectedId] = useState(projects[0].id);
  const [detailsId, setDetailsId] = useState<string | null>(null);
  const [mapRegion, setMapRegion] = useState(caviteRegion);
  const selectProject = (project: (typeof projects)[number]) => {
    setSelectedId(project.id);
    setDetailsId(project.id);
    setMapRegion((region) => ({ ...region, ...project.coordinates }));
  };
  const adjustZoom = (factor: number) => {
    setMapRegion((region) => ({
      ...region,
      latitudeDelta: Math.max(
        0.015,
        Math.min(1.2, region.latitudeDelta * factor),
      ),
      longitudeDelta: Math.max(
        0.015,
        Math.min(1.2, region.longitudeDelta * factor),
      ),
    }));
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
              <Text style={styles.brandTitle}>Project map</Text>
            </View>
            <View style={styles.countBadge}>
              <Text style={styles.countBadgeText}>{projects.length} SITES</Text>
            </View>
          </View>
        </View>
      </SafeAreaView>

      <View style={styles.mapFrame}>
        <MapView
          style={styles.map}
          region={mapRegion}
          onRegionChangeComplete={(region) => setMapRegion(region)}
        >
          {projects.map((project, index) => {
            const color = statusColor(project.status);
            const selected = project.id === selectedId;
            return (
              <Marker
                key={project.id}
                coordinate={project.coordinates}
                pinColor={color}
                onPress={() => selectProject(project)}
              >
                <View
                  style={[
                    styles.marker,
                    { backgroundColor: color },
                    selected && styles.selectedMarker,
                  ]}
                >
                  <Text style={styles.markerNumber}>{index + 1}</Text>
                </View>
              </Marker>
            );
          })}
        </MapView>
        <View pointerEvents="none" style={styles.mapLegend}>
          <View style={styles.legendDot} />
          <Text style={styles.legendText}>Project site</Text>
          <Text style={styles.legendDivider}>·</Text>
          <Text style={styles.legendText}>Tap a pin for details</Text>
        </View>
        <View style={styles.zoomControls}>
          <Pressable
            onPress={() => adjustZoom(0.65)}
            accessibilityRole="button"
            accessibilityLabel="Zoom in map"
            style={styles.zoomButton}
          >
            <Text style={styles.zoomButtonText}>+</Text>
          </Pressable>
          <Pressable
            onPress={() => adjustZoom(1.5)}
            accessibilityRole="button"
            accessibilityLabel="Zoom out map"
            style={styles.zoomButton}
          >
            <Text style={styles.zoomButtonText}>-</Text>
          </Pressable>
        </View>
        <Modal
          visible={detailsId !== null}
          transparent
          animationType="fade"
          statusBarTranslucent
          onRequestClose={() => setDetailsId(null)}
        >
          {projects.map(
            (project) =>
              project.id === detailsId && (
                <View key={project.id} style={styles.modalRoot}>
                  <Pressable
                    style={StyleSheet.absoluteFill}
                    onPress={() => setDetailsId(null)}
                    accessibilityLabel="Close project details"
                  />
                  <View style={styles.detailCard} accessibilityViewIsModal>
                    <View style={styles.detailHeader}>
                      <View
                        style={[
                          styles.statusPill,
                          {
                            backgroundColor: `${statusColor(project.status)}18`,
                          },
                        ]}
                      >
                        <View
                          style={[
                            styles.statusDot,
                            { backgroundColor: statusColor(project.status) },
                          ]}
                        />
                        <Text
                          style={[
                            styles.statusText,
                            { color: statusColor(project.status) },
                          ]}
                        >
                          {project.status}
                        </Text>
                      </View>
                      <Pressable
                        onPress={() => setDetailsId(null)}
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
                      <Text style={styles.detailEyebrow}>{project.code}</Text>
                      <Text style={styles.detailTitle}>{project.name}</Text>
                      <Text style={styles.detailLocation}>
                        {project.location} · {project.district}
                      </Text>
                      <View style={styles.detailProgressHeading}>
                        <Text style={styles.detailLabel}>
                          IMPLEMENTATION PROGRESS
                        </Text>
                        <Text style={styles.detailPercent}>
                          {project.progress}%
                        </Text>
                      </View>
                      <View style={styles.detailProgressTrack}>
                        <View
                          style={[
                            styles.detailProgressFill,
                            {
                              width: `${project.progress}%`,
                              backgroundColor: statusColor(project.status),
                            },
                          ]}
                        />
                      </View>
                      <View style={styles.detailMetrics}>
                        <View style={styles.detailMetric}>
                          <Text style={styles.detailLabel}>
                            ALLOCATED BUDGET
                          </Text>
                          <Text style={styles.detailMetricValue}>
                            {project.budget}
                          </Text>
                        </View>
                        <View style={styles.detailMetric}>
                          <Text style={styles.detailLabel}>
                            TARGET COMPLETION
                          </Text>
                          <Text style={styles.detailMetricValue}>
                            {project.due}
                          </Text>
                        </View>
                      </View>
                    </ScrollView>
                  </View>
                </View>
              ),
          )}
        </Modal>
      </View>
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
  countBadge: {
    marginLeft: "auto",
    borderColor: "#93B8FF",
    borderWidth: 1,
    borderRadius: 3,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  countBadgeText: {
    color: colors.white,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 0.6,
  },
  mapFrame: { flex: 1, minHeight: 260, position: "relative" },
  map: StyleSheet.absoluteFill,
  mapLegend: {
    position: "absolute",
    top: 12,
    left: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.white,
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 8,
    zIndex: 2,
  },
  zoomControls: { position: "absolute", top: 12, right: 12, gap: 5, zIndex: 3 },
  zoomButton: {
    width: 40,
    height: 40,
    borderRadius: 4,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
  },
  zoomButtonText: {
    color: colors.ink,
    fontSize: 22,
    lineHeight: 25,
    fontWeight: "700",
  },
  legendDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.blue,
  },
  legendText: { color: colors.ink, fontSize: 9, fontWeight: "700" },
  legendDivider: { color: "#9AA6B5", fontSize: 12 },
  marker: {
    minWidth: 31,
    height: 31,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
    elevation: 3,
  },
  selectedMarker: {
    minWidth: 38,
    height: 38,
    borderRadius: 20,
    borderWidth: 3,
  },
  markerNumber: { color: colors.white, fontSize: 11, fontWeight: "900" },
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
    backgroundColor: colors.white,
    overflow: "hidden",
    elevation: 12,
  },
  detailHeader: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    borderRadius: 3,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 9, fontWeight: "800" },
  detailClose: {
    width: 34,
    height: 34,
    borderRadius: 4,
    backgroundColor: colors.paper,
    alignItems: "center",
    justifyContent: "center",
  },
  detailCloseText: { color: colors.ink, fontSize: 22, lineHeight: 24 },
  detailContent: { padding: 16 },
  detailEyebrow: {
    color: colors.muted,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  detailTitle: {
    color: colors.ink,
    fontSize: 19,
    lineHeight: 25,
    fontWeight: "900",
    marginTop: 7,
  },
  detailLocation: { color: colors.muted, fontSize: 12, marginTop: 6 },
  detailProgressHeading: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 20,
    marginBottom: 8,
  },
  detailLabel: {
    color: colors.muted,
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 0.4,
  },
  detailPercent: { color: colors.blue, fontSize: 14, fontWeight: "900" },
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
    backgroundColor: colors.paper,
  },
  detailMetricValue: {
    color: colors.ink,
    fontSize: 11,
    fontWeight: "800",
    marginTop: 6,
  },
});
