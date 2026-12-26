import { readFileSync, writeFileSync } from "node:fs";
const names =
  "layout-dashboard search fingerprint box file-pen-line scan-text file-check-2 folder-lock history map scan-eye shield-check messages-square calculator badge-check list-checks bookmark files users activity list settings layers-3 map-pin panel-left-close chevron-right arrow-up-right arrow-right menu x plus minus rotate-3d file-text land-plot locate-fixed compass download check circle-help chevrons-up-down".split(
    " ",
  );
const sprite = names
  .map((name) => {
    const svg = readFileSync(
      "node_modules/lucide-static/icons/" + name + ".svg",
      "utf8",
    );
    return (
      '<symbol id="' +
      name +
      '" viewBox="0 0 24 24">' +
      svg.slice(
        svg.indexOf(">", svg.indexOf("<svg")) + 1,
        svg.lastIndexOf("</svg>"),
      ) +
      "</symbol>"
    );
  })
  .join("");
writeFileSync(
  "public/icons.svg",
  '<svg xmlns="http://www.w3.org/2000/svg">' + sprite + "</svg>",
);
