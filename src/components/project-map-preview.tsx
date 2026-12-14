import MapView, { Marker } from "react-native-maps";

import { ProjectStatus, projects } from "@/constants/projects";

const colors = {
  red: "#E9233A",
  teal: "#0A9B9A",
  green: "#16845B",
};

const caviteRegion = {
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

export function ProjectMapPreview() {
  return (
    <MapView
      style={{ height: 220, width: "100%" }}
      initialRegion={caviteRegion}
      scrollEnabled
      zoomEnabled
      zoomControlEnabled
      rotateEnabled={false}
      pitchEnabled={false}
      moveOnMarkerPress={false}
    >
      {projects.map((project) => (
        <Marker
          key={project.id}
          coordinate={project.coordinates}
          pinColor={statusColor(project.status)}
          title={project.name}
          description={`${project.location} · ${project.status}`}
        />
      ))}
    </MapView>
  );
}
