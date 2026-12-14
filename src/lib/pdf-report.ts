import { Asset } from "expo-asset";
import * as FileSystem from "expo-file-system/legacy";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { Platform } from "react-native";

import { buildAnalyticsReport } from "@/lib/analytics-report";

async function getWebImageDataUri(uri: string): Promise<string> {
  const response = await fetch(uri);
  if (!response.ok) {
    throw new Error(`Could not load the PDF header image (${response.status}).`);
  }
  const blob = await response.blob();

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        reject(new Error("Could not encode the PDF header image."));
        return;
      }
      resolve(reader.result);
    };
    reader.onerror = () => {
      reject(reader.error ?? new Error("Could not encode the PDF header image."));
    };
    reader.readAsDataURL(blob);
  });
}

async function getHeaderImageSource() {
  const asset = Asset.fromModule(
    require("../../assets/images/dict-calabarzon-header.png"),
  );

  if (Platform.OS === "web") {
    return getWebImageDataUri(new URL(asset.uri, window.location.href).href);
  }

  const downloadedAsset = await asset.downloadAsync();
  if (!downloadedAsset.localUri) {
    throw new Error("Could not load the PDF header image.");
  }

  const base64 = await FileSystem.readAsStringAsync(downloadedAsset.localUri, {
    encoding: FileSystem.EncodingType.Base64,
  });
  return `data:image/png;base64,${base64}`;
}

function esc(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function printWebReport(html: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const frame = document.createElement("iframe");
    const toolbar = document.createElement("div");
    const printButton = document.createElement("button");
    const closeButton = document.createElement("button");
    const status = document.createElement("span");
    frame.title = "Report print preview";
    frame.style.cssText =
      "position:fixed;inset:0;width:100%;height:100%;border:0;z-index:2147483647;background:#fff;";
    toolbar.style.cssText =
      "position:fixed;top:12px;right:12px;z-index:2147483647;display:flex;align-items:center;gap:8px;padding:8px;background:#fff;border:1px solid #d9e1ec;border-radius:6px;box-shadow:0 2px 8px #0002;font:14px Arial,sans-serif;";
    printButton.type = "button";
    printButton.textContent = "Print report";
    closeButton.type = "button";
    closeButton.textContent = "Close preview";
    status.textContent = "If the print dialog does not open, use Ctrl+P.";
    status.style.cssText = "color:#555;font-size:12px;";
    const cleanup = () => {
      frame.remove();
      toolbar.remove();
    };
    const triggerPrint = () => {
      const printWindow = frame.contentWindow;
      if (!printWindow) {
        status.textContent = "The report preview is unavailable.";
        return;
      }
      try {
        printWindow.focus();
        printWindow.print();
      } catch {
        status.textContent = "Could not open print. Use Ctrl+P to print this report.";
      }
    };

    printButton.onclick = triggerPrint;
    closeButton.onclick = cleanup;
    toolbar.append(printButton, status, closeButton);

    frame.onload = () => {
      const printWindow = frame.contentWindow;
      if (!printWindow) {
        cleanup();
        reject(new Error("Could not open the report print view."));
        return;
      }
      printWindow.addEventListener("afterprint", cleanup, { once: true });
      window.setTimeout(triggerPrint, 0);
      resolve();
    };
    frame.onerror = () => {
      cleanup();
      reject(new Error("Could not load the report print view."));
    };
    frame.srcdoc = html;
    document.body.appendChild(frame);
    document.body.appendChild(toolbar);
  });
}

export async function buildReportHtml(): Promise<string> {
  const report = buildAnalyticsReport(new Date());
  const headerImageSource = await getHeaderImageSource();

  const sections = report.sections
    .map(
      (section) => `
        <section>
          <h2>${esc(section.heading)}</h2>
          <ul>
            ${section.lines.map((line) => `<li>${esc(line)}</li>`).join("")}
          </ul>
        </section>`,
    )
    .join("");

  return `
    <html>
      <head>
        <meta charset="utf-8" />
        <style>
          @page { size: A4; margin: 112px 36px 86px; }
          * { box-sizing: border-box; }
          body { margin: 0; font-family: Arial, Helvetica, sans-serif; color: #15243B; font-size: 11px; }
          .header { position: fixed; top: -90px; left: 0; right: 0; height: 74px; border-bottom: 3px solid #F6C445; padding-bottom: 10px; }
          .brand-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
          .brand-image { width: 245px; height: 54px; object-fit: contain; }
          .office { color: #073B9A; font-size: 9px; font-weight: bold; text-align: right; }
          .office a { display: inline-block; margin-top: 3px; color: #64748B; font-size: 8px; font-weight: normal; text-decoration: none; }
          .report-title { margin-bottom: 18px; }
          h1 { font-size: 20px; margin: 4px 0; }
          .meta { color: #64748B; font-size: 10px; }
          h2 { font-size: 13px; color: #073B9A; border-bottom: 1px solid #E3E9F1; padding-bottom: 4px; margin-top: 18px; }
          ul { padding-left: 16px; }
          li { margin-bottom: 5px; line-height: 1.4; }
          footer { position: fixed; bottom: -68px; left: 0; right: 0; height: 58px; border-top: 1px solid #D9E1EC; padding-top: 7px; color: #555; font-size: 8px; line-height: 1.4; text-align: center; }
          footer strong { color: #073B9A; }
          footer a { color: #073B9A; text-decoration: none; }
          .disclaimer { color: #8390A2; font-size: 7px; }
        </style>
      </head>
      <body>
        <header class="header">
          <div class="brand-row">
            <img
              class="brand-image"
              src="${esc(headerImageSource)}"
              alt="Department of Information and Communications Technology"
            />
            <div class="office">
              DICT CALABARZON Regional Office
              <a href="https://www.dict.gov.ph">https://www.dict.gov.ph</a>
            </div>
          </div>
        </header>
        <main>
          <div class="report-title">
            <h1>${esc(report.title)}</h1>
            <div class="meta">Generated: ${esc(report.generatedAt)}</div>
          </div>
          ${sections}
        </main>
        <footer>
          <strong>DICT CALABARZON Regional Office</strong> ·
          <a href="https://www.dict.gov.ph">https://www.dict.gov.ph</a><br />
          Telecom Road, Capitol Site, Barangay Kumintang Ibaba · +6343 757 7632<br />
          Batangas City, Batangas 4200 Philippines<br />
          <span class="disclaimer">Sample records. Generated from the project register on this device.</span>
        </footer>
      </body>
    </html>`;
}

// Opens the print dialog. On web, choose "Save as PDF" there.
export async function printReport() {
  if (Platform.OS === "web") {
    return printWebReport(await buildReportHtml());
  }

  await Print.printAsync({ html: await buildReportHtml() });
}

async function exportBrowserPdf() {
  const report = buildAnalyticsReport(new Date());
  const headerImageSource = await getHeaderImageSource();
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 36;
  const contentWidth = pageWidth - margin * 2;
  const footerTop = pageHeight - 66;
  const contentBottom = footerTop - 18;
  const lineHeight = 13;
  let y = 110;

  const drawHeader = () => {
    pdf.addImage(headerImageSource, "PNG", margin, 18, 245, 52);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(9);
    pdf.setTextColor(7, 59, 154);
    pdf.text("DICT CALABARZON Regional Office", pageWidth - margin, 38, {
      align: "right",
    });
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);
    pdf.setTextColor(100, 116, 139);
    pdf.text("https://www.dict.gov.ph", pageWidth - margin, 51, {
      align: "right",
    });
    pdf.setDrawColor(246, 196, 69);
    pdf.setLineWidth(2);
    pdf.line(margin, 82, pageWidth - margin, 82);
  };

  const drawFooter = () => {
    pdf.setDrawColor(217, 225, 236);
    pdf.setLineWidth(0.75);
    pdf.line(margin, footerTop, pageWidth - margin, footerTop);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(8);
    pdf.setTextColor(7, 59, 154);
    pdf.text("DICT CALABARZON Regional Office · https://www.dict.gov.ph", pageWidth / 2, footerTop + 12, {
      align: "center",
    });
    pdf.setFont("helvetica", "normal");
    pdf.setTextColor(85, 85, 85);
    pdf.text(
      "Telecom Road, Capitol Site, Barangay Kumintang Ibaba · +6343 757 7632",
      pageWidth / 2,
      footerTop + 23,
      { align: "center" },
    );
    pdf.text(
      "Batangas City, Batangas 4200 Philippines",
      pageWidth / 2,
      footerTop + 34,
      { align: "center" },
    );
    pdf.setFontSize(7);
    pdf.setTextColor(131, 144, 162);
    pdf.text(
      "Sample records. Generated from the project register on this device.",
      pageWidth / 2,
      footerTop + 45,
      { align: "center" },
    );
  };

  const addPage = () => {
    pdf.addPage();
    drawHeader();
    y = 110;
  };

  drawHeader();
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(20);
  pdf.setTextColor(21, 36, 59);
  const titleLines = pdf.splitTextToSize(report.title, contentWidth);
  pdf.text(titleLines, margin, y);
  y += titleLines.length * 24 + 6;

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);
  pdf.setTextColor(100, 116, 139);
  pdf.text(`Generated: ${report.generatedAt}`, margin, y);
  y += 24;

  for (const section of report.sections) {
    const headingLines = pdf.splitTextToSize(section.heading, contentWidth);
    if (y + headingLines.length * 16 + lineHeight > contentBottom) {
      addPage();
    }

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(13);
    pdf.setTextColor(7, 59, 154);
    pdf.text(headingLines, margin, y);
    y += headingLines.length * 16 + 5;

    for (const line of section.lines) {
      const wrappedLines = pdf.splitTextToSize(`- ${line}`, contentWidth - 10);
      if (y + wrappedLines.length * lineHeight > contentBottom) {
        addPage();
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(11);
        pdf.setTextColor(7, 59, 154);
        pdf.text(`${section.heading} (continued)`, margin, y);
        y += 16;
      }

      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(10);
      pdf.setTextColor(21, 36, 59);
      pdf.text(wrappedLines, margin + 10, y);
      y += wrappedLines.length * lineHeight + 4;
    }
    y += 8;
  }

  const pageCount = pdf.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    pdf.setPage(page);
    drawFooter();
  }

  const objectUrl = URL.createObjectURL(pdf.output("blob"));
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = "DICT-Analytics-Report.pdf";
  document.body.appendChild(link);
  try {
    link.click();
  } finally {
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  }
  return objectUrl;
}

// Creates a PDF file and opens the share sheet.
export async function exportReportPdf() {
  if (Platform.OS === "web") {
    return exportBrowserPdf();
  }

  const { uri } = await Print.printToFileAsync({
    html: await buildReportHtml(),
    base64: false,
  });
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error("File sharing is not available on this device.");
  }
  await Sharing.shareAsync(uri, {
    mimeType: "application/pdf",
    UTI: "com.adobe.pdf",
    dialogTitle: "Share analytics report",
  });
  return uri;
}

// Kept as an alias for the print fallback.
export const exportReportPrint = printReport;

// Creates a Word-compatible file (.doc) and opens the share sheet.
export async function exportReportWord() {
  const html = await buildReportHtml();

  if (Platform.OS === "web") {
    const blob = new Blob([html], { type: "application/msword;charset=utf-8" });
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = "DICT-Analytics-Report.doc";
    document.body.appendChild(link);
    try {
      link.click();
    } finally {
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    }
    return objectUrl;
  }

  const cacheDirectory = FileSystem.cacheDirectory;
  if (!cacheDirectory) {
    throw new Error("The device file cache is unavailable.");
  }
  const fileUri = `${cacheDirectory}DICT-Analytics-Report.doc`;
  await FileSystem.writeAsStringAsync(fileUri, html);
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error("File sharing is not available on this device.");
  }
  await Sharing.shareAsync(fileUri, {
    mimeType: "application/msword",
    UTI: "com.microsoft.word.doc",
    dialogTitle: "Share Word report",
  });
  return fileUri;
}
