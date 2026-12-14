import L from "leaflet";
import { createElement, useEffect, useRef, useState } from "react";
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
import { useAuth } from "@/lib/auth";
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

function statusColor(status: ProjectStatus) {
  if (status === "At risk") return colors.red;
  if (status === "Completed") return colors.green;
  return colors.teal;
}

export default function ProjectMapScreen() {
  const { toggle } = useMenu();
  const mapContainer = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const [detailsId, setDetailsId] = useState<string | null>(null);
  const selectedProject = projects.find((project) => project.id === detailsId);

  // Load Leaflet's stylesheet from a CDN. Importing it from node_modules
  // fails in Metro because its CSS references image files.
  useEffect(() => {
    const id = "leaflet-css";
    if (document.getElementById(id)) return;
    const link = document.createElement("link");
    link.id = id;
    link.rel = "stylesheet";
    link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
    document.head.appendChild(link);
  }, []);

  useEffect(() => {
    const container = mapContainer.current;
    if (!container || mapRef.current) return;

    const map = L.map(container, { zoomControl: true });
    mapRef.current = map;

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "&copy; OpenStreetMap contributors",
    }).addTo(map);

    const bounds = L.latLngBounds([]);

    projects.forEach((project, index) => {
      const { latitude, longitude } = project.coordinates;
      const color = statusColor(project.status);

      const icon = L.divIcon({
        className: "dict-project-pin",
        iconSize: [36, 36],
        iconAnchor: [18, 18],
        html: `<div style="width:36px;height:36px;box-sizing:border-box;border-radius:50%;background:${color};border:2px solid #fff;color:#fff;font:900 11px sans-serif;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 5px rgba(0,0,0,.28)">${index + 1}</div>`,
      });

      L.marker([latitude, longitude], { icon, title: project.name })
        .addTo(map)
        .on("click", () => {
          setDetailsId(project.id);
          map.flyTo([latitude, longitude], Math.max(map.getZoom(), 13));
        });

      bounds.extend([latitude, longitude]);
    });

    map.fitBounds(bounds, { padding: [36, 36], maxZoom: 11 });

    const resizeObserver =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(() => map.invalidateSize({ pan: false }));
    resizeObserver?.observe(container);

    const frame = requestAnimationFrame(() =>
      map.invalidateSize({ pan: false }),
    );

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver?.disconnect();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  const mapElement = createElement("div", {
    ref: mapContainer,
    className: "dict-leaflet-map",
    style: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 },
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
              <Text style={styles.brandTitle}>Project map</Text>
            </View>
            <View style={styles.countBadge}>
              <Text style={styles.countBadgeText}>{projects.length} SITES</Text>
            </View>
            <NotificationBell />
          </View>
        </View>
      </SafeAreaView>

      <View style={styles.mapFrame}>{mapElement}</View>

      <Modal
        visible={selectedProject !== undefined}
        transparent
        animationType="fade"
        onRequestClose={() => setDetailsId(null)}
      >
        {selectedProject && (
          <View style={styles.modalRoot}>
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
                      backgroundColor: `${statusColor(selectedProject.status)}18`,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.statusDot,
                      { backgroundColor: statusColor(selectedProject.status) },
                    ]}
                  />
                  <Text
                    style={[
                      styles.statusText,
                      { color: statusColor(selectedProject.status) },
                    ]}
                  >
                    {selectedProject.status}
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
                <Text style={styles.detailEyebrow}>{selectedProject.code}</Text>
                <Text style={styles.detailTitle}>{selectedProject.name}</Text>
                <Text style={styles.detailLocation}>
                  {selectedProject.location} · {selectedProject.district}
                </Text>

                <View style={styles.detailProgressHeading}>
                  <Text style={styles.detailLabel}>
                    IMPLEMENTATION PROGRESS
                  </Text>
                  <Text style={styles.detailPercent}>
                    {selectedProject.progress}%
                  </Text>
                </View>
                <View style={styles.detailProgressTrack}>
                  <View
                    style={[
                      styles.detailProgressFill,
                      {
                        width: `${selectedProject.progress}%`,
                        backgroundColor: statusColor(selectedProject.status),
                      },
                    ]}
                  />
                </View>

                <View style={styles.detailMetrics}>
                  <View style={styles.detailMetric}>
                    <Text style={styles.detailLabel}>ALLOCATED BUDGET</Text>
                    <Text style={styles.detailMetricValue}>
                      {selectedProject.budget}
                    </Text>
                  </View>
                  <View style={styles.detailMetric}>
                    <Text style={styles.detailLabel}>TARGET COMPLETION</Text>
                    <Text style={styles.detailMetricValue}>
                      {selectedProject.due}
                    </Text>
                  </View>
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
  mapFrame: {
    flex: 1,
    minHeight: 260,
    overflow: "hidden",
    position: "relative",
    backgroundColor: "#E4EBE5",
  },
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
