export type ProjectStatus = "On track" | "At risk" | "Completed";

export type MonitoringProject = {
  id: string;
  code: string;
  name: string;
  location: string;
  coordinates: { latitude: number; longitude: number };
  district: string;
  due: string;
  progress: number;
  budget: string;
  status: ProjectStatus;
  handledBy: string;
  handledByPosition: string;
};

export const projects: MonitoringProject[] = [
  {
    id: "connect-01",
    code: "CONNECTIVITY",
    name: "Cavite Provincial Fiber Backbone",
    location: "Trece Martires City",
    coordinates: { latitude: 14.279444, longitude: 120.867222 },
    district: "7th District",
    due: "Mar 2027",
    progress: 68,
    budget: "PHP 12.8M",
    status: "On track",
    handledBy: "Jose Reyes",
    handledByPosition: "Infrastructure Project Manager",
  },
  {
    id: "wifi-02",
    code: "PUBLIC ACCESS",
    name: "Free Wi-Fi for All: Community Sites",
    location: "Indang",
    coordinates: { latitude: 14.195278, longitude: 120.877222 },
    district: "7th District",
    due: "Feb 2027",
    progress: 42,
    budget: "PHP 4.2M",
    status: "At risk",
    handledBy: "Ana Cruz",
    handledByPosition: "Project Associate",
  },
  {
    id: "digital-03",
    code: "DIGITAL SERVICES",
    name: "LGU Digital Transformation Support",
    location: "Dasmariñas",
    coordinates: { latitude: 14.326944, longitude: 120.936944 },
    district: "4th District",
    due: "Jan 2027",
    progress: 84,
    budget: "PHP 6.5M",
    status: "On track",
    handledBy: "Ana Cruz",
    handledByPosition: "Project Associate",
  },
  {
    id: "skills-04",
    code: "CAPACITY BUILDING",
    name: "Digital Skills Training Hubs",
    location: "General Trias",
    coordinates: { latitude: 14.386111, longitude: 120.880556 },
    district: "6th District",
    due: "Dec 2026",
    progress: 100,
    budget: "PHP 1.8M",
    status: "Completed",
    handledBy: "Jose Reyes",
    handledByPosition: "Infrastructure Project Manager",
  },
  {
    id: "cyber-05",
    code: "CYBERSECURITY",
    name: "LGU Cybersecurity Readiness Program",
    location: "Bacoor",
    coordinates: { latitude: 14.459444, longitude: 120.94 },
    district: "2nd District",
    due: "Apr 2027",
    progress: 27,
    budget: "PHP 3.1M",
    status: "At risk",
    handledBy: "Rosario Dela Cruz",
    handledByPosition: "Administrative Officer",
  },
];