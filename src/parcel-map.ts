import {
  Component,
  ViewChild,
  ElementRef,
  AfterViewInit,
  OnDestroy,
} from "@angular/core";
import * as L from "leaflet";
import "leaflet/dist/leaflet.css";
import { parcels } from "./data";
@Component({
  selector: "parcel-map",
  template: `<p>Survey boundaries · synthetic registry</p>
    <div #map style="height:480px;border-radius:12px"></div>`,
})
export class ParcelMap implements AfterViewInit, OnDestroy {
  @ViewChild("map") host!: ElementRef;
  map?: L.Map;
  ngAfterViewInit() {
    this.map = L.map(this.host.nativeElement).setView([11.746, 78.034], 16);
    const streets = L.tileLayer(
      "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
      { maxZoom: 19, attribution: "© OpenStreetMap contributors" },
    ).addTo(this.map);
    const satellite = L.tileLayer(
      "https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2020_3857/default/g/{z}/{y}/{x}.jpg",
      {
        maxZoom: 18,
        maxNativeZoom: 14,
        attribution:
          "EOxCloudless © EOX · Copernicus Sentinel 2020 · CC BY-NC-SA",
      },
    );
    const bounds = L.featureGroup().addTo(this.map);
    for (const p of parcels) {
      const label = document.createElement("span");
      label.textContent = p.survey;
      L.geoJSON(JSON.parse(p.geometry), {
        style: { color: "#087a57", weight: 3 },
      })
        .bindTooltip(label, { permanent: true })
        .addTo(bounds);
    }
    L.control
      .layers(
        { Streets: streets, "Satellite 2020": satellite },
        { "Survey labels": bounds },
      )
      .addTo(this.map);
  }
  ngOnDestroy() {
    this.map?.remove();
  }
}
