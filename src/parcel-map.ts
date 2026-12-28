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
  template: `<label>Focus survey <select (change)="focus($any($event.target).value)">@for(p of records;track p.survey){<option [value]="p.survey">{{p.survey}} · {{p.village}}</option>}</select></label><p>Survey boundaries · synthetic registry</p>
    <div #map style="height:480px;border-radius:12px"></div>`,
})
export class ParcelMap implements AfterViewInit, OnDestroy {
  @ViewChild("map") host!: ElementRef;
  map?: L.Map;
  records=parcels;
  focus(survey:string){const p=parcels.find(p=>p.survey===survey);if(p)this.map?.fitBounds(L.geoJSON(JSON.parse(p.geometry)).getBounds(),{padding:[70,70],maxZoom:18})}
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
        .bindTooltip(label, { permanent: true, direction:"center", className:"survey-label", opacity:1 })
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
