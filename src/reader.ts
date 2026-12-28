import { Component, ChangeDetectorRef, inject, OnDestroy } from "@angular/core";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { parcels } from "./data";

@Component({
  selector: "document-reader",
  template: ` <section class="panel">
    <h2>Read a land document</h2>
    <p>PDF, PNG or JPEG · maximum 10 MB and 10 pages</p>
    <input
      aria-label="Upload document"
      type="file"
      accept=".pdf,.png,.jpg,.jpeg"
      [disabled]="busy"
      (change)="upload($event)"
    />
    <p role="status">{{ status }}</p>
    <label
      >Extracted text<textarea
        aria-label="Extracted text"
        [value]="text"
        (input)="text = $any($event.target).value; result = ''"
        rows="12"
      ></textarea>
    </label>
    <button
      class="primary"
      [disabled]="busy || !text.trim()"
      (click)="verify()"
    >
      Check against local registry
    </button>
    @if (result) {
      <h2>Record comparison</h2>
      <p>{{ result }}</p>
    }
    <p>
      Review extracted text before checking. Matches compare synthetic records
      and require human review.
    </p>
  </section>`,
})
export class DocumentReader implements OnDestroy {
  text = "";
  status = "Choose a document";
  busy = false;
  result = "";
  worker: any;
  closed = false;
  private cd = inject(ChangeDetectorRef);
  async upload(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    this.text = "";
    this.result = "";
    if (file.size > 10 * 1024 * 1024) {
      this.status = "File exceeds 10 MB";
      return;
    }
    if (!["application/pdf", "image/png", "image/jpeg"].includes(file.type)) {
      this.status = "Choose a PDF, PNG or JPEG";
      return;
    }
    this.busy = true;
    this.status = "Reading document…";
    let pdf: any;
    let loading: any;
    try {
      const { createWorker } = await import("tesseract.js");
      const ocr = async (source: any) => {
        this.worker ??= await createWorker(["eng", "tam"]);
        if(this.closed){await this.worker.terminate();throw Error("Reader closed")}
        return (await this.worker.recognize(source)).data.text;
      };
      if (file.type === "application/pdf") {
        const lib = await import("pdfjs-dist");
        lib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
        loading = lib.getDocument({ data: await file.arrayBuffer() });
        pdf = await loading.promise;
        if (pdf.numPages > 10) throw Error("Maximum 10 PDF pages");
        for (let n = 1; n <= pdf.numPages; n++) {
          if (this.closed) break;
          this.status = "Reading page " + n + " of " + pdf.numPages;
          this.cd.markForCheck();
          const page = await pdf.getPage(n),
            content = await page.getTextContent();
          let text = content.items
            .map((i: any) => i.str + (i.hasEOL ? "\n" : " "))
            .join("");
          if (text.trim().length < 30) {
            const viewport = page.getViewport({ scale: 1.7 });
            if (viewport.width * viewport.height > 20000000)
              throw Error("PDF page too large");
            const canvas = document.createElement("canvas");
            canvas.width = viewport.width;
            canvas.height = viewport.height;
            await page.render({ canvas, viewport }).promise;
            text = await ocr(canvas);
          }
          this.text += "\n" + text;
        }
      } else {
        const bitmap = await createImageBitmap(file);
        const pixels = bitmap.width * bitmap.height;
        bitmap.close();
        if (pixels > 20000000) throw Error("Image exceeds 20 megapixels");
        this.text = await ocr(file);
      }
      this.status = this.text.trim()
        ? "Text extracted. Review before comparison."
        : "No readable text found.";
    } catch (e) {
      this.status = "Unable to read document. " + (e as Error).message;
    } finally {
      await Promise.allSettled([loading?.destroy(), this.worker?.terminate()]);
      this.worker = undefined;
      this.busy = false;
      if(!this.closed)this.cd.markForCheck();
    }
  }
  verify() {
    const normalized = this.text.normalize("NFKC").replace(/[௦-௯]/g, c=>String(c.charCodeAt(0)-0x0be6));
    const surveys = [
      ...normalized.matchAll(
        /(?:survey\s*(?:number|no\.?)?|சர்வே\s*(?:எண்)?|புல\s*எண்)\s*[:.\-]?\s*(\d+(?:\s*\/\s*\d+[A-Za-z]?)?)/giu,
      ),
    ].map((m) => m[1].replace(/\s/g, "").toUpperCase());
    const owner = normalized
      .match(/(?:owner(?:\s*name)?|உரிமையாளர்)\s*[:\-]\s*([^\n]+)/iu)?.[1]
      ?.trim();
    if (!surveys.length) {
      this.result =
        "Survey number could not be identified. Add a clear Survey No or புல எண் label.";
      return;
    }
    this.result = surveys
      .map((s) => {
        const p = parcels.find((p) => p.survey.toUpperCase() === s);
        return !p
          ? "Survey " + s + " has no matching local record."
          : "Survey " +
              s +
              " · " +
              p.village +
              " · " +
              (!owner
                ? "Owner not identified."
                : owner.replace(/\s+/g," ").toLowerCase() === p.owner.toLowerCase()
                  ? "Owner text matches."
                  : "Owner differs from recorded " + p.owner + ".");
      })
      .join("\n");
  }
  ngOnDestroy() {
    this.closed = true;
    void this.worker?.terminate();
  }
}
