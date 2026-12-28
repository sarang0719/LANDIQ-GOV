import "@angular/compiler";
import {
  Component,
  ElementRef,
  ViewChild,
  Input,
  OnChanges,
  AfterViewInit,
  OnDestroy,
  ChangeDetectorRef,
  inject,
} from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import { MatButtonModule } from "@angular/material/button";
import type { Editor } from "@tiptap/core";

import { gsap } from "gsap";
import {
  groups,
  icons,
  parcels,
  live,
  stages,
  applications,
  approvals,
  auditLog,
  historyFor,
  users,
  securityEvents,
  documents,
  ruleChecks,
} from "./data";
import type { mountTwin } from "./twin";
import template from "./workspace.html?raw";
const TN_STATE_LGD = "33";
import "./style.css";

@Component({
  selector: "ui-icon",
  template:
    '<svg aria-hidden="true" viewBox="0 0 24 24"><use [attr.href]="\'/icons.svg#\'+name"/></svg>',
})
class Icon {
  @Input() name = "";
}
@Component({
  selector: "land-twin",
  imports: [Icon],
  template: `<div
      class="scene"
      #canvas
      role="img"
      [attr.aria-label]="'Illustrative parcel terrain for survey ' + survey"
    ></div>
    @if (failed) {
      <p class="fallback">3D graphics unavailable on this device.</p>
    }
    @if (controls) {
      <div class="zoom">
        <button aria-label="Zoom in" (click)="view?.zoom(1.18)">+</button
        ><button aria-label="Zoom out" (click)="view?.zoom(1 / 1.18)">−</button>
      </div>
    }`,
})
class Twin implements AfterViewInit, OnChanges, OnDestroy {
  @ViewChild("canvas") canvas?: ElementRef<HTMLElement>;
  @Input() index = 0;
  @Input() plan = false;
  @Input() boundary = true;
  @Input() controls = false;
  get survey() {
    return parcels[this.index].survey;
  }
  view?: ReturnType<typeof mountTwin>;
  failed = false;
  private cd = inject(ChangeDetectorRef);
  private revision = 0;
  async draw() {
    const revision = ++this.revision;
    if (!this.canvas) return;
    this.view?.dispose();
    this.view = undefined;
    try {
      const { mountTwin } = await import("./twin");
      if (revision !== this.revision) return;
      this.view = mountTwin(
        this.canvas.nativeElement,
        this.index,
        this.plan,
        this.boundary,
      );
      this.failed = false;
    } catch {
      this.failed = true;
    }
    this.cd.markForCheck();
  }
  ngOnChanges() {
    this.draw();
  }
  ngAfterViewInit() {
    this.draw();
  }
  ngOnDestroy() {
    this.revision++;
    this.view?.dispose();
  }
}
function read<T>(key: string, initial: T): T {
  try {
    return (
      JSON.parse(localStorage.getItem("landiq.v1." + key) || "null") ?? initial
    );
  } catch {
    return initial;
  }
}
function save(key: string, value: unknown) {
  localStorage.setItem("landiq.v1." + key, JSON.stringify(value));
}
@Component({
  selector: "draft-editor",
  template: `<div class="editor-tools">
      <button
        (mousedown)="$event.preventDefault()"
        (click)="editor?.chain().toggleBold().focus().run()"
      >
        <b>Bold</b></button
      ><button
        (mousedown)="$event.preventDefault()"
        (click)="editor?.chain().toggleItalic().focus().run()"
      >
        <i>Italic</i></button
      ><span>{{ status }}</span>
    </div>
    <div #body></div>`,
})
class Draft implements AfterViewInit, OnDestroy {
  @Input() index = 0;
  @ViewChild("body") body!: ElementRef;
  editor?: Editor;
  status = "Local draft";
  private cd = inject(ChangeDetectorRef);
  private closed = false;
  async ngAfterViewInit() {
    const [{ Editor }, { default: StarterKit }] = await Promise.all([
      import("@tiptap/core"),
      import("@tiptap/starter-kit"),
    ]);
    if (this.closed) return;
    const p = parcels[this.index],
      key = "draft." + p.survey;
    this.editor = new Editor({
      element: this.body.nativeElement,
      extensions: [StarterKit],
      content: read(
        key,
        "<h2>Preliminary sale deed</h2><p>Synthetic parcel " +
          p.survey +
          " · " +
          p.village +
          ", " +
          p.district +
          "</p><p>Recorded owner: " +
          p.owner +
          "</p><p>Extent: " +
          p.area +
          " acres</p><p>Receiving party: [enter name]</p>",
      ),
      onUpdate: ({ editor }) => {
        try {
          save(key, editor.getJSON());
          this.status = "Saved on this device";
        } catch {
          this.status = "Save failed";
        }
        this.cd.markForCheck();
      },
    });
  }
  ngOnDestroy() {
    this.closed = true;
    this.editor?.destroy();
  }
}
@Component({
  selector: "land-workspace",
  imports: [Icon, Twin, Draft, MatButtonModule],
  template,
})
class Workspace implements OnDestroy {
  groups = groups;
  icons = icons;
  parcels = parcels;
  page = "Overview";
  idx = 0;
  query = "";
  district = "All districts";
  mobile = false;
  prefs = read<{ boundary: boolean }>("settings", { boundary: true });
  boundary = this.prefs.boundary;
  setDefaultBoundary(on: boolean) {
    try {
      this.prefs = { ...this.prefs, boundary: on };
      save("settings", this.prefs);
      this.status = "Preference saved on this device";
    } catch {
      this.status = "Unable to save on this device";
    }
  }
  value = 100000;
  rate = 2;
  status = "";
  watched: string[] = read("watch", []);
  stages = stages;
  applications = applications;
  approvals = approvals;
  auditLog = auditLog;
  users = users;
  securityEvents = securityEvents;
  documents = documents;
  ruleRows = ruleChecks();
  docRef = "";
  docChecked = false;
  docMatch: (typeof documents)[number] | null = null;
  verifyDocument() {
    const ref = this.docRef.trim().toUpperCase();
    this.docMatch = documents.find((d) => d.ref === ref) ?? null;
    this.docChecked = true;
  }
  historyOf = historyFor;
  approvalRef = "";
  approvalChecked = false;
  verified: (typeof approvals)[number] | null = null;
  get noPicker() {
    return [
      "Approval Verification",
      "Registration Tracker",
      "Audit Logs",
      "User Management",
      "Security Operations",
      "Settings",
      "Document Verification",
      "Secure Document Vault",
      "Fraud Detection",
    ].includes(this.page);
  }
  verifyApproval() {
    const ref = this.approvalRef.trim().toUpperCase();
    this.verified = approvals.find((a) => a.ref === ref) ?? null;
    this.approvalChecked = true;
  }
  get p() {
    return parcels[this.idx];
  }
  get active() {
    return live.has(this.page);
  }
  get rows() {
    let q = this.query.trim().toLowerCase();
    return parcels.filter(
      (p) =>
        (this.district === "All districts" || p.district === this.district) &&
        [p.survey, p.district, p.village].some((s) =>
          s.toLowerCase().includes(q),
        ),
    );
  }
  private cd = inject(ChangeDetectorRef);
  private route = () => {
    const [name, survey] = new URLSearchParams(location.hash.slice(1)).getAll(
      "view",
    );
    const index = parcels.findIndex((p) => p.survey === survey);
    this.page = icons[name] ? name : "Overview";
    this.idx = index < 0 ? 0 : index;
    this.mobile = false;
    this.status = "";
    this.cd.markForCheck();
    window.scrollTo(0, 0);
  };
  districtOptions: string[] = [...new Set(parcels.map((p) => p.district))];
  districtSource = "Sample records (official list unavailable)";
  constructor() {
    this.route();
    window.addEventListener("hashchange", this.route);
    window.addEventListener("keydown", this.onKey);
    this.loadDistricts();
  }
  private onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape" && this.mobile) {
      this.mobile = false;
      this.cd.markForCheck();
    }
  };
  // Tamil Nadu state code used as the filter_code for the TNGIS district list.
  private loadDistricts() {
    fetch("/api/districts?lgd_code=" + TN_STATE_LGD)
      .then((r) => r.json())
      .then((body: { ok?: boolean; districts?: { district_name: string }[] }) => {
        if (body.ok && body.districts?.length) {
          this.districtOptions = body.districts
            .map((d) => d.district_name)
            .sort((a, b) => a.localeCompare(b));
          this.districtSource = "Official district list";
        }
      })
      .catch(() => {})
      .finally(() => this.cd.markForCheck());
  }
  ngOnDestroy() {
    window.removeEventListener("hashchange", this.route);
    window.removeEventListener("keydown", this.onKey);
  }
  go(page: string, idx = this.idx) {
    if (page === "Land Search" && this.page !== "Land Search" && !this.query)
      this.district = "All districts";
    const hash = new URLSearchParams();
    hash.append("view", page);
    hash.append("view", parcels[idx].survey);
    location.hash = hash.toString();
    this.mobile = false;
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
      gsap.fromTo("main", { opacity: 0.76 }, { opacity: 1, duration: 0.24 });
  }
  search(q: string) {
    this.query = q;
    this.district = "All districts";
    this.go("Land Search");
  }
  toggle() {
    const next = this.watched.includes(this.p.survey)
      ? this.watched.filter((s) => s !== this.p.survey)
      : [...this.watched, this.p.survey];
    try {
      save("watch", next);
      this.watched = next;
    } catch {
      this.status = "Unable to save on this device";
    }
  }
  report() {
    const p = this.p;
    const url = URL.createObjectURL(
      new Blob(
        [
          [
            "LANDIQ GOV · Synthetic parcel report",
            p.survey,
            p.village + ", " + p.district,
            p.area + " acres · " + p.use,
            p.owner,
            p.review ? "Boundary review pending" : "Sample checks complete",
          ].join("\n"),
        ],
        { type: "text/plain;charset=utf-8" },
      ),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "landiq-" + p.survey.replace("/", "-") + ".txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
bootstrapApplication(Workspace).catch(console.error);
