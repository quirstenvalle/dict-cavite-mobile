import L from "leaflet";
import { createElement, useEffect, useRef } from "react";
import { StyleSheet, View } from "react-native";

import { ProjectStatus, projects } from "@/constants/projects";

const statusColors: Record<ProjectStatus, string> = {
  "On track": "#0A9B9A",
  "At risk": "#E9233A",
  Completed: "#16845B",
};

export function ProjectMapPreview() {
  const mapContainer = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const id = "leaflet-css";
    if (!document.getElementById(id)) {
      const link = document.createElement("link");
      link.id = id;
      link.rel = "stylesheet";
      link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      document.head.appendChild(link);
    }

    const container = mapContainer.current;
    if (!container) return;

    const map = L.map(container, {
      zoomControl: true,
      scrollWheelZoom: false,
      doubleClickZoom: true,
      boxZoom: false,
      keyboard: false,
      dragging: true,
      touchZoom: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "&copy; OpenStreetMap contributors",
    }).addTo(map);

    const bounds = L.latLngBounds([]);
    projects.forEach((project, index) => {
      const color = statusColors[project.status];
      const icon = L.divIcon({
        className: "dict-project-pin",
        iconSize: [32, 32],
        iconAnchor: [16, 16],
        html: `<div style="width:32px;height:32px;box-sizing:border-box;border-radius:50%;background:${color};border:2px solid #fff;color:#fff;font:900 11px sans-serif;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 5px rgba(0,0,0,.28)">${index + 1}</div>`,
      });
      const marker = L.marker(
        [project.coordinates.latitude, project.coordinates.longitude],
        { icon, title: project.name },
      ).addTo(map);
      const popup = document.createElement("div");
      const name = document.createElement("strong");
      name.textContent = project.name;
      const location = document.createElement("div");
      location.textContent = `${project.location} · ${project.status}`;
      popup.append(name, location);
      marker.bindPopup(popup);
      bounds.extend([
        project.coordinates.latitude,
        project.coordinates.longitude,
      ]);
    });
    map.fitBounds(bounds, { padding: [24, 24], maxZoom: 11 });

    const frame = requestAnimationFrame(() =>
      map.invalidateSize({ pan: false }),
    );
    return () => {
      cancelAnimationFrame(frame);
      map.remove();
    };
  }, []);

  const mapElement = createElement("div", {
    ref: mapContainer,
    className: "dict-project-map-preview",
    style: { position: "absolute", inset: 0 },
  });

  return <View style={styles.frame}>{mapElement}</View>;
}

const styles = StyleSheet.create({
  frame: {
    height: 220,
    overflow: "hidden",
    position: "relative",
    backgroundColor: "#E4EBE5",
  },
});
