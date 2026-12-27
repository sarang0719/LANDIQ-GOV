export const groups = [
  [
    "Workspace",
    "Overview",
    "Land Search",
    "Digital Land Identity",
    "3D Land Digital Twin",
  ],
  [
    "Document intelligence",
    "Smart Deed Studio",
    "AI Document Reader",
    "Document Verification",
    "Secure Document Vault",
  ],
  [
    "Property intelligence",
    "Ownership History",
    "Boundary Mapping",
    "Fraud Detection",
    "Risk Assessment",
    "AI Legal Assistant",
  ],
  [
    "Registration services",
    "Registration Calculator",
    "Approval Verification",
    "Registration Tracker",
    "Property Watch",
    "Final Reports",
  ],
  [
    "Administration",
    "User Management",
    "Security Operations",
    "Audit Logs",
    "Settings",
  ],
];
export const symbols = [
  "layout-dashboard",
  "search",
  "fingerprint",
  "box",
  "file-pen-line",
  "scan-text",
  "file-check-2",
  "folder-lock",
  "history",
  "map",
  "scan-eye",
  "shield-check",
  "messages-square",
  "calculator",
  "badge-check",
  "list-checks",
  "bookmark",
  "files",
  "users",
  "activity",
  "list",
  "settings",
];
export const icons = Object.fromEntries(
  groups.flatMap((g) => g.slice(1)).map((n, i) => [n, symbols[i]]),
);
export interface Parcel {
  survey: string;
  village: string;
  district: string;
  area: number;
  use: string;
  owner: string;
  review: boolean;
  terrain: string;
  geometry: string;
}
export const parcels: Parcel[] = [];
export const live = new Set([
 "AI Document Reader","Document Verification",
  "Overview",
  "Land Search",
  "Digital Land Identity",
  "3D Land Digital Twin",
  "Smart Deed Studio",
  "Boundary Mapping",
  "Risk Assessment",
  "Property Watch",
  "Final Reports",
  "Registration Calculator",
]);
