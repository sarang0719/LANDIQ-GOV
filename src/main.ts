import "@angular/compiler";
import {
  Component,
  ElementRef,
  ViewChild,
  Input,
  OnChanges,
  SimpleChanges,
  AfterViewInit,
  OnDestroy,
  ChangeDetectorRef,
  inject,
} from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import { MatButtonModule } from "@angular/material/button";
import type { Editor } from "@tiptap/core";

import { gsap } from "gsap";
import { groups, icons, parcels, live } from "./data";
import type { mountTwin } from "./twin";
import template from "./workspace.html?raw";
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
    @if (controls && view) {
      <span class="elevation"
        >Terrain range · {{ view.heights[0] }}–{{ view.heights[1] }} m</span
      >
      <div class="zoom">
        <button aria-label="Zoom in" (click)="view?.zoom(1.18)">+</button
        ><button aria-label="Zoom out" (click)="view?.zoom(1 / 1.18)">−</button
        ><button aria-label="Reset camera" (click)="view?.reset()">
          <ui-icon name="locate-fixed" />
        </button>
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
      const { mountTwin, loadTerrain } = await import("./twin");
      if (revision !== this.revision) return;
      const data = await loadTerrain(parcels[this.index]);
      if (revision !== this.revision) {
        data.texture.dispose();
        return;
      }
      try {
        this.view = mountTwin(
          this.canvas.nativeElement,
          parcels[this.index],
          this.plan,
          this.boundary,
          data,
        );
      } catch (error) {
        data.texture.dispose();
        throw error;
      }
      this.failed = false;
    } catch {
      this.failed = true;
    }
    this.cd.markForCheck();
  }
  ngOnChanges(changes: SimpleChanges) {
    if (this.view && Object.keys(changes).every((k) => k === "boundary")) {
      this.view.setBoundary(this.boundary);
      return;
    }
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
interface Session {
  name: string;
  subject: string;
  officer: boolean;
  csrf: string;
}
let session: Session;
async function api<T>(path: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch("/api/" + path, {
    headers: { Accept: "application/json" },
    signal,
    cache: "no-store",
  });
  if (res.status === 401) {
    location.replace("http://127.0.0.1:4180/oauth2/authorization/keycloak");
    throw Error("Sign-in required");
  }
  if (!res.ok) throw Error("Workspace service unavailable");
  return res.json();
}
function read<T>(key: string, initial: T): T {
  try {
    return (
      JSON.parse(
        localStorage.getItem("landiq.v2." + session.subject + "." + key) ||
          "null",
      ) ?? initial
    );
  } catch {
    return initial;
  }
}
function save(key: string, value: unknown) {
  localStorage.setItem(
    "landiq.v2." + session.subject + "." + key,
    JSON.stringify(value),
  );
}
@Component({
  selector: "draft-editor",
  template: `<div class="editor-tools">
      <button (click)="editor?.chain().focus().toggleBold().run()">Bold</button>
      <button (click)="editor?.chain().focus().toggleItalic().run()">
        Italic
      </button>
      <button (click)="insertTemplate(false)">English template</button>
      <button (click)="insertTemplate(true)">Tamil template</button>
      <button (click)="persist()" [disabled]="busy">Save version</button>
      <button (click)="print()">Export PDF</button>
    </div>
    <p role="status">{{ status }}</p>
    <div #body class="deed-page"></div>
    <h2>Version history</h2>
    <button (click)="load()">Refresh versions</button>
    @for (v of versions; track v.version) {
      <button class="review-item" (click)="restore(v)">
        Version {{ v.version }} · {{ v.created_at }}
      </button>
    }`,
})
class Draft implements AfterViewInit, OnDestroy {
  @Input() index = 0;
  @ViewChild("body") body!: ElementRef;
  editor?: Editor;
  versions: any[] = [];
  version = 0;
  status = "Loading draft…";
  busy = false;
  closed = false;
  private cd = inject(ChangeDetectorRef);
  async ngAfterViewInit() {
    const [{ Editor }, { default: StarterKit }] = await Promise.all([
      import("@tiptap/core"),
      import("@tiptap/starter-kit"),
    ]);
    if (this.closed) return;
    this.editor = new Editor({
      element: this.body.nativeElement,
      extensions: [StarterKit],
      content: "",
      onUpdate: () => {
        this.status = "Unsaved changes";
        this.cd.markForCheck();
      },
    });
    await this.load();
    if (!this.versions.length) this.insertTemplate(false);
  }
  async load() {
    try {
      this.versions = await api<any[]>(
        "drafts?survey=" + encodeURIComponent(parcels[this.index].survey),
      );
      this.version = this.versions[0]?.version || 0;
      if (this.versions.length)
        this.editor?.commands.setContent(JSON.parse(this.versions[0].content));
      this.status = "Latest saved version " + this.version;
    } catch {
      this.status = "Unable to load draft. Retry.";
    }
    this.cd.markForCheck();
  }
  insertTemplate(tamil: boolean) {
    const p = parcels[this.index];
    this.editor?.commands.insertContent({
      type: "doc",
      content: [
        {
          type: "heading",
          attrs: { level: 2 },
          content: [
            {
              type: "text",
              text: tamil
                ? "விற்பனை ஆவணம் — வரைவு"
                : "Sale deed — preliminary draft",
            },
          ],
        },
        {
          type: "paragraph",
          content: [
            {
              type: "text",
              text: tamil
                ? "மாதிரி நிலப் பதிவு. சட்ட பரிசீலனை தேவை."
                : "Synthetic parcel draft. Legal review required.",
            },
          ],
        },
        ...[
          p.survey + " · " + p.village + ", " + p.district,
          p.owner + " · " + p.area + " acres",
          tamil ? "வாங்குபவர்: [பெயர்]" : "Buyer: [name]",
          tamil ? "தொகை: [ரூபாய்]" : "Consideration: [amount]",
          tamil ? "நிபந்தனைகள் மற்றும் சாட்சிகள்:" : "Terms and witnesses:",
        ].map((text) => ({
          type: "paragraph",
          content: [{ type: "text", text }],
        })),
      ],
    });
  }
  async persist() {
    if (this.busy || !this.editor) return;
    this.busy = true;
    try {
      const response = await fetch("/api/drafts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-TOKEN": session.csrf,
        },
        body: JSON.stringify({
          survey: parcels[this.index].survey,
          version: this.version,
          content: JSON.stringify(this.editor.getJSON()),
        }),
      });
      if (!response.ok)
        throw Error(
          response.status === 409
            ? "Another version was saved. Refresh versions before retrying."
            : "Save failed. Your edits remain here.",
        );
      this.version = (await response.json()).version;
      this.versions = await api<any[]>(
        "drafts?survey=" + encodeURIComponent(parcels[this.index].survey),
      );
      this.status = "Saved version " + this.version;
    } catch (e) {
      this.status = (e as Error).message;
    } finally {
      this.busy = false;
      this.cd.markForCheck();
    }
  }
  restore(v: any) {
    this.editor?.commands.setContent(JSON.parse(v.content));
    this.status =
      "Version " + v.version + " loaded. Save to create a new version.";
  }
  print() {
    window.print();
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
  session = session;
  groups = groups.filter(
    ([section]) => session.officer || section !== "Administration",
  );
  reviewRows: { survey: string; village: string; district: string }[] = [];
  private controller?: AbortController;
  rows = parcels;
  searching = false;
  async filter(query = this.query, district = this.district) {
    this.query = query;
    this.district = district;
    this.controller?.abort();
    const controller = (this.controller = new AbortController());
    this.searching = true;
    this.rows = [];
    this.status = "";
    try {
      const params = new URLSearchParams({
        q: query,
        district: district === "All districts" ? "" : district,
      });
      this.rows = await api<typeof parcels>(
        "parcels?" + params,
        controller.signal,
      );
    } catch {
      if (!controller.signal.aborted)
        this.status = "Search unavailable. Please retry.";
    } finally {
      if (!controller.signal.aborted) {
        this.searching = false;
        this.cd.markForCheck();
      }
    }
  }
  async openReviews() {
    try {
      this.reviewRows = await api("reviews");
    } catch {
      this.status = "Review queue unavailable.";
    }
    this.cd.markForCheck();
  }
  icons = icons;
  parcels = parcels;
  page = "Overview";
  idx = 0;
  query = "";
  district = "All districts";
  mobile = false;
  boundary = true;
  value = 100000;
  rate = 2;
  status = "";
  watched: string[] = read("watch", []);
  recordIndex(survey: string) {
    return parcels.findIndex((p) => p.survey === survey);
  }
  get p() {
    return parcels[this.idx];
  }
  get active() {
    return live.has(this.page);
  }
  private cd = inject(ChangeDetectorRef);
  private route = () => {
    const [name, survey] = new URLSearchParams(location.hash.slice(1)).getAll(
      "view",
    );
    const index = parcels.findIndex((p) => p.survey === survey);
    this.page =
      name === "Review queue" && session.officer
        ? name
        : this.groups.some((g) => g.slice(1).includes(name))
          ? name
          : "Overview";
    if (this.page === "Land Search") void this.filter();
    if (this.page === "Review queue") void this.openReviews();
    this.idx = index < 0 ? 0 : index;
    this.mobile = false;
    this.status = "";
    this.cd.markForCheck();
    window.scrollTo(0, 0);
  };
  constructor() {
    this.route();
    window.addEventListener("hashchange", this.route);
  }
  ngOnDestroy() {
    window.removeEventListener("hashchange", this.route);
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
    if (this.page === "Land Search") void this.filter();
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
async function start() {
  if (location.origin !== "http://127.0.0.1:4180") {
    location.replace("http://127.0.0.1:4180/" + location.hash);
    return;
  }
  session = await api<Session>("session");
  parcels.push(...(await api<typeof parcels>("parcels")));
  if (!parcels.length) throw Error("No parcels available");
  await bootstrapApplication(Workspace);
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) location.reload();
  });
  window.addEventListener("focus", () => {
    void api("session").catch(() => {});
  });
}
start().catch(() => {
  const host = document.querySelector("land-workspace");
  if (host)
    host.textContent =
      "Workspace unavailable. Open the local service at http://127.0.0.1:4180 and retry.";
});
