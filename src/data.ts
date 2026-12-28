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
export const parcels = [
  {
    survey: "125/2A",
    village: "Omalur",
    district: "Salem",
    area: 2.48,
    use: "Agricultural",
    owner: "Sample owner A",
    review: false,
  },
  {
    survey: "84/1B",
    village: "Thondamuthur",
    district: "Coimbatore",
    area: 1.32,
    use: "Residential",
    owner: "Sample owner B",
    review: false,
  },
  {
    survey: "216/3",
    village: "Melur",
    district: "Madurai",
    area: 3.75,
    use: "Agricultural",
    owner: "Sample owner C",
    review: true,
  },
  {
    survey: "72/4C",
    village: "Lalgudi",
    district: "Tiruchirappalli",
    area: 1.86,
    use: "Agricultural",
    owner: "Sample owner D",
    review: false,
  },
  {
    survey: "109/1",
    village: "Perundurai",
    district: "Erode",
    area: 0.94,
    use: "Residential",
    owner: "Sample owner E",
    review: true,
  },
  {
    survey: "43/2B",
    village: "Orathanadu",
    district: "Thanjavur",
    area: 4.16,
    use: "Agricultural",
    owner: "Sample owner F",
    review: false,
  },
];
export const live = new Set([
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
  "Ownership History",
  "Approval Verification",
  "Registration Tracker",
  "Audit Logs",
  "User Management",
  "Security Operations",
  "Settings",
  "Document Verification",
  "Secure Document Vault",
  "Fraud Detection",
]);
export const stages = ["Submitted", "Verified", "Fee paid", "Registered"];
export const applications = [
  { token: "REG-TN-2026-0113", survey: "125/2A", stage: 2, updated: "2026-12-18" },
  { token: "REG-TN-2026-0127", survey: "84/1B", stage: 3, updated: "2026-12-20" },
  { token: "REG-TN-2026-0139", survey: "216/3", stage: 1, updated: "2026-12-22" },
  { token: "REG-TN-2026-0144", survey: "109/1", stage: 0, updated: "2026-12-24" },
];
export const approvals = [
  { ref: "APR-TN-2026-041", survey: "125/2A", status: "Approved", issued: "2026-11-30" },
  { ref: "APR-TN-2026-058", survey: "216/3", status: "Pending review", issued: "Not issued" },
  { ref: "APR-TN-2026-063", survey: "43/2B", status: "Approved", issued: "2026-12-05" },
  { ref: "APR-TN-2026-071", survey: "109/1", status: "Returned for correction", issued: "Not issued" },
];
export const auditLog = [
  { time: "2026-12-24 10:12", actor: "Sample user LW", action: "Viewed land identity", target: "216/3" },
  { time: "2026-12-24 10:14", actor: "Sample user LW", action: "Exported report", target: "216/3" },
  { time: "2026-12-24 10:20", actor: "Sample user LW", action: "Watched parcel", target: "216/3" },
  { time: "2026-12-23 16:02", actor: "System", action: "Boundary review flagged", target: "109/1" },
];
export function historyFor(survey: string) {
  const p = parcels.find((x) => x.survey === survey) ?? parcels[0];
  return [
    { date: "1998-04-10", event: "Parcel created by subdivision", party: "Sample prior holder" },
    { date: "2011-09-02", event: "Sale registered", party: "Sample prior holder to " + p.owner },
    { date: "2019-01-15", event: "Survey record updated", party: "Sample surveyor" },
  ];
}
export const users = [
  { name: "Sample user LW", role: "Citizen (local)", status: "Active", last: "2026-12-24" },
  { name: "Sample reviewer A", role: "Reviewer", status: "Invited", last: "Never" },
  { name: "Sample registrar B", role: "Registrar", status: "Suspended", last: "2026-11-02" },
];
export const securityEvents = [
  { time: "2026-12-24 09:40", type: "Session", detail: "Local workspace opened", level: "Info" },
  { time: "2026-12-23 16:02", type: "Data check", detail: "Boundary review flagged for 109/1", level: "Warning" },
  { time: "2026-12-22 11:15", type: "Configuration", detail: "Official district lookup not configured", level: "Notice" },
];
export const documents = [
  { ref: "DOC-TN-2026-1107", type: "Sale deed", survey: "125/2A", status: "Verified", added: "2026-12-10" },
  { ref: "DOC-TN-2026-1112", type: "Patta copy", survey: "216/3", status: "Under review", added: "2026-12-14" },
  { ref: "DOC-TN-2026-1119", type: "Encumbrance certificate", survey: "84/1B", status: "Not verified", added: "2026-12-19" },
];
// Fixed, visible rules over the sample records. These are not fraud detection
// and make no finding about any person or transaction.
export function ruleChecks() {
  return parcels.map((p) => {
    const approval = approvals.find((a) => a.survey === p.survey);
    const docs = documents.filter((d) => d.survey === p.survey);
    const app = applications.find((a) => a.survey === p.survey);
    return {
      survey: p.survey,
      boundary: p.review ? "Flag" : "OK",
      approval: !approval
        ? "None on record"
        : approval.status === "Approved"
          ? "OK"
          : "Flag",
      document: !docs.length
        ? "None on record"
        : docs.every((d) => d.status === "Verified")
          ? "OK"
          : "Flag",
      application: !app
        ? "None on record"
        : app.stage >= stages.length - 1
          ? "Registered"
          : "In progress",
    };
  });
}
