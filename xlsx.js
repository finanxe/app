// Finanxe · Copyright (C) 2026 Marcos Bucarey · SPDX-License-Identifier: AGPL-3.0-or-later (see LICENSE)
"use strict";
// Minimal .xlsx writer, no dependencies (a smaller JavaScript twin of Finanxe+'s xlsx_writer.py):
//   const wb = new XlsxBook(STYLES, HIGHLIGHTS);     // {name: {bold, size, color, fill, num, align, border, font}}
//   const sh = wb.sheet("Summary");
//   sh.set(1, 1, "Title", "title");                  // row, column (from 1), value, style name
//   sh.set(5, 3, { f: "SUM(C2:C4)", v: 1234 });      // a formula with its computed value (for viewers that don't recalculate)
//   sh.table("Movements", 1, 1, 20, 6);              // an Excel table over A1:F20 (row 1 = headers)
//   sh.merge("B4:C4");                               // merged cells
//   sh.whenEquals("G2:G20", "Paid", "paid");         // conditional format from HIGHLIGHTS
//   sh.colorScale("C5:N20"); sh.choices("G2:G20", ["Paid", "Due"]);
//   sh.lineChart([6, 5], [24, 12], "Title", "'Months'!$A$2:$A$9", [["Income", "'Months'!$C$2:$C$9", "00B894"]]);
//   const blob = wb.blob();
// Text is always written as an inline string: never read as a formula, whatever it starts with.

const XLSX_MAIN = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const XLSX_RELS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const XLSX_PKG = "http://schemas.openxmlformats.org/package/2006/relationships";
const XLSX_CT = "application/vnd.openxmlformats-officedocument.spreadsheetml";
const xlEsc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]))
  // eslint-disable-next-line no-control-regex -- those are the characters to remove
  .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "");  // characters XML can't hold
const xlCol = c => { let s = ""; while (c) { const r = (c - 1) % 26; s = String.fromCharCode(65 + r) + s; c = (c - 1 - r) / 26; } return s; };
const xlRef = (r, c) => xlCol(c) + r;
// Excel's day number of the first day of a month "YYYY-MM"
const xlSerial = ym => Math.round((Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7) - 1, 1) - Date.UTC(1899, 11, 30)) / 86400000);

class XlsxSheet {
  constructor(name) {
    this.name = name.replace(/[[\]:*?/\\']/g, "").slice(0, 31) || "Sheet1";
    this.cells = new Map(); this.widths = {}; this.heights = {};
    this.freezeRow = 0; this.tab = ""; this.tables = []; this.conditions = []; this.merges = [];
    this.validations = []; this.charts = []; this.landscape = false;
  }
  set(r, c, value, style) { this.cells.set(r + "," + c, { r, c, value, style }); }
  merge(range) { this.merges.push(range); }  // e.g. "B4:C4": style every cell of it the same, so borders show
  table(name, r1, c1, r2, c2) { this.tables.push({ name, r1, c1, r2, c2 }); }
  whenEquals(sqref, text, dxf) { this.conditions.push({ sqref, dxf, rule: `<cfRule type="cellIs" dxfId="{dxf}" priority="{prio}" operator="equal"><formula>"${xlEsc(text)}"</formula></cfRule>` }); }
  whenFormula(sqref, formula, dxf) { this.conditions.push({ sqref, dxf, rule: `<cfRule type="expression" dxfId="{dxf}" priority="{prio}"><formula>${xlEsc(formula)}</formula></cfRule>` }); }
  colorScale(sqref, low = "FFFFFF", high = "FFD23F") { this.conditions.push({ sqref, rule: `<cfRule type="colorScale" priority="{prio}"><colorScale><cfvo type="min"/><cfvo type="max"/><color rgb="FF${low}"/><color rgb="FF${high}"/></colorScale></cfRule>` }); }
  choices(sqref, options, title = "", message = "") {
    const msg = message ? ` promptTitle="${xlEsc(title)}" prompt="${xlEsc(message)}" showInputMessage="1"` : "";
    this.validations.push(`<dataValidation type="list" allowBlank="1" showErrorMessage="1"${msg} sqref="${sqref}"><formula1>"${xlEsc(options.join(","))}"</formula1></dataValidation>`);
  }
  // a line chart over the cells topLeft..bottomRight ([row, col] from 1); categories and values are ranges, so it follows the cells
  lineChart(topLeft, bottomRight, title, categories, series, catNum = "mmm yy", valNum = "#,##0") { this.charts.push({ topLeft, bottomRight, title, categories, series, catNum, valNum }); }
  dataBar(sqref, color) { this.conditions.push({ sqref, rule: `<cfRule type="dataBar" priority="{prio}"><dataBar><cfvo type="num" val="0"/><cfvo type="max"/><color rgb="FF${color}"/></dataBar></cfRule>` }); }
}

class XlsxBook {
  constructor(styles, highlights = {}) { this.styles = styles; this.highlights = highlights; this.sheets = []; }
  sheet(name) { const s = new XlsxSheet(name); this.sheets.push(s); return s; }

  stylesXml(order) {
    const fonts = [], fills = ["none", "gray125"], borders = [""], numFmts = new Map(), xfs = [[0, 0, 0, 0, ""]];
    const idx = (list, key) => { let i = list.indexOf(key); if (i < 0) { list.push(key); i = list.length - 1; } return i; };
    idx(fonts, JSON.stringify([false, 11, "000000", "Arial"]));
    for (const name of order) {
      const s = this.styles[name];
      if (!s) throw new Error("unknown style: " + name);
      const f = idx(fonts, JSON.stringify([!!s.bold, s.size || 11, s.color || "000000", s.font || "Arial"]));
      const fi = s.fill ? idx(fills, s.fill) : 0, b = idx(borders, s.border || "");
      let n = 0;
      if (s.num) { if (!numFmts.has(s.num)) numFmts.set(s.num, 164 + numFmts.size); n = numFmts.get(s.num); }
      xfs.push([f, fi, b, n, s.align || ""]);
    }
    const font = k => { const [bold, size, color, name] = JSON.parse(k); return `<font>${bold ? "<b/>" : ""}<sz val="${size}"/><color rgb="FF${color}"/><name val="${xlEsc(name)}"/><family val="2"/></font>`; };
    const fill = k => k === "none" || k === "gray125" ? `<fill><patternFill patternType="${k}"/></fill>`
      : `<fill><patternFill patternType="solid"><fgColor rgb="FF${k}"/><bgColor indexed="64"/></patternFill></fill>`;
    // border: "" or sides with weight, "t3 b1 l1 r1" (t/b/l/r = top/bottom/left/right; 1 thin, 2 medium, 3 thick)
    const border = k => {
      const sides = { left: "", right: "", top: "", bottom: "" }, named = { l: "left", r: "right", t: "top", b: "bottom" }, weight = { 1: "thin", 2: "medium", 3: "thick" };
      for (const x of k.split(" ").filter(Boolean)) sides[named[x[0]]] = `<${named[x[0]]} style="${weight[x[1]]}"><color rgb="FF000000"/></${named[x[0]]}>`;
      return "<border>" + Object.entries(sides).map(([s, v]) => v || `<${s}/>`).join("") + "<diagonal/></border>";
    };
    const xf = ([f, fi, b, n, align]) => {
      const attrs = `numFmtId="${n}" fontId="${f}" fillId="${fi}" borderId="${b}" xfId="0"` + (n ? ' applyNumberFormat="1"' : "") + (f ? ' applyFont="1"' : "") + (fi ? ' applyFill="1"' : "") + (b ? ' applyBorder="1"' : "");
      return `<xf ${attrs} applyAlignment="1"><alignment${align ? ` horizontal="${align}"` : ""} vertical="center"/></xf>`;
    };
    const dxf = s => `<dxf><font>${s.bold ? "<b/>" : ""}<color rgb="FF${s.color || "000000"}"/></font>` + (s.fill ? `<fill><patternFill patternType="solid"><fgColor rgb="FF${s.fill}"/><bgColor rgb="FF${s.fill}"/></patternFill></fill>` : "") + "</dxf>";
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<styleSheet xmlns="${XLSX_MAIN}">`
      + (numFmts.size ? `<numFmts count="${numFmts.size}">${[...numFmts].map(([code, i]) => `<numFmt numFmtId="${i}" formatCode="${xlEsc(code)}"/>`).join("")}</numFmts>` : "")
      + `<fonts count="${fonts.length}">${fonts.map(font).join("")}</fonts><fills count="${fills.length}">${fills.map(fill).join("")}</fills>`
      + `<borders count="${borders.length}">${borders.map(border).join("")}</borders>`
      + '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
      + `<cellXfs count="${xfs.length}">${xfs.map(xf).join("")}</cellXfs>`
      + '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>'
      + `<dxfs count="${Object.keys(this.highlights).length}">${Object.values(this.highlights).map(dxf).join("")}</dxfs></styleSheet>`;
  }

  static cellXml(ref, value, s) {
    const st = s ? ` s="${s}"` : "";
    if (value == null || value === "") return `<c r="${ref}"${st}/>`;
    if (typeof value === "object") return `<c r="${ref}"${st}><f>${xlEsc(value.f)}</f>${value.v == null ? "" : `<v>${value.v}</v>`}</c>`;
    if (typeof value === "number") return `<c r="${ref}"${st}><v>${value}</v></c>`;
    return `<c r="${ref}"${st} t="inlineStr"><is><t xml:space="preserve">${xlEsc(value)}</t></is></c>`;
  }

  sheetXml(sh, sid, first) {
    const rows = new Map();
    for (const { r, c, value, style } of sh.cells.values()) { if (!rows.has(r)) rows.set(r, []); rows.get(r).push([c, value, style ? sid[style] : 0]); }
    const out = [`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="${XLSX_MAIN}" xmlns:r="${XLSX_RELS}">`,
      `<sheetPr>${sh.tab ? `<tabColor rgb="FF${sh.tab}"/>` : ""}<pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0" showGridLines="0"${first ? ' tabSelected="1"' : ""}>`];
    if (sh.freezeRow) out.push(`<pane ySplit="${sh.freezeRow}" topLeftCell="A${sh.freezeRow + 1}" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A${sh.freezeRow + 1}" sqref="A${sh.freezeRow + 1}"/>`);
    out.push('</sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/>');
    const widths = Object.entries(sh.widths).sort((a, b) => a[0] - b[0]);
    if (widths.length) out.push("<cols>" + widths.map(([c, w]) => `<col min="${c}" max="${c}" width="${w}" customWidth="1"/>`).join("") + "</cols>");
    out.push("<sheetData>");
    for (const r of [...rows.keys()].sort((a, b) => a - b)) {
      const ht = sh.heights[r] ? ` ht="${sh.heights[r]}" customHeight="1"` : "";
      out.push(`<row r="${r}"${ht}>` + rows.get(r).sort((a, b) => a[0] - b[0]).map(([c, v, s]) => XlsxBook.cellXml(xlRef(r, c), v, s)).join("") + "</row>");
    }
    out.push("</sheetData>");
    if (sh.merges.length) out.push(`<mergeCells count="${sh.merges.length}">${sh.merges.map(m => `<mergeCell ref="${m}"/>`).join("")}</mergeCells>`);
    const dxfIds = Object.fromEntries(Object.keys(this.highlights).map((k, i) => [k, i]));
    let prio = 0;
    const byRef = new Map();
    for (const c of sh.conditions) { if (!byRef.has(c.sqref)) byRef.set(c.sqref, []); byRef.get(c.sqref).push(c); }
    for (const [sqref, list] of byRef) out.push(`<conditionalFormatting sqref="${sqref}">${list.map(c => c.rule.replace("{prio}", ++prio).replace("{dxf}", dxfIds[c.dxf] ?? 0)).join("")}</conditionalFormatting>`);
    if (sh.validations.length) out.push(`<dataValidations count="${sh.validations.length}">${sh.validations.join("")}</dataValidations>`);
    out.push(`<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/><pageSetup orientation="${sh.landscape ? "landscape" : "portrait"}" fitToWidth="1" fitToHeight="0"/>`);
    if (sh.charts.length) out.push('<drawing r:id="rIdD1"/>');
    if (sh.tables.length) out.push(`<tableParts count="${sh.tables.length}">${sh.tables.map((_, i) => `<tablePart r:id="rIdT${i + 1}"/>`).join("")}</tableParts>`);
    out.push("</worksheet>");
    return out.join("");
  }

  tableXml(sh, id, t) {
    const area = `${xlRef(t.r1, t.c1)}:${xlRef(t.r2, t.c2)}`, cols = [];
    for (let c = t.c1, i = 1; c <= t.c2; c++, i++) cols.push(`<tableColumn id="${i}" name="${xlEsc(sh.cells.get(t.r1 + "," + c)?.value ?? "Column" + i)}"/>`);
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<table xmlns="${XLSX_MAIN}" id="${id}" name="${t.name}" displayName="${t.name}" ref="${area}" totalsRowShown="0">`
      + `<autoFilter ref="${area}"/><tableColumns count="${cols.length}">${cols.join("")}</tableColumns>`
      + '<tableStyleInfo name="TableStyleLight1" showFirstColumn="0" showLastColumn="0" showRowStripes="0" showColumnStripes="0"/></table>';
  }

  static chartXml(ch) {
    const C = "http://schemas.openxmlformats.org/drawingml/2006/chart", A = "http://schemas.openxmlformats.org/drawingml/2006/main";
    const sers = ch.series.map(([name, vals, color], i) => `<c:ser><c:idx val="${i}"/><c:order val="${i}"/><c:tx><c:v>${xlEsc(name)}</c:v></c:tx>`
      + `<c:spPr><a:ln w="44450" cap="sq"><a:solidFill><a:srgbClr val="${color}"/></a:solidFill><a:round/></a:ln></c:spPr>`
      + `<c:marker><c:symbol val="none"/></c:marker><c:cat><c:numRef><c:f>${xlEsc(ch.categories)}</c:f></c:numRef></c:cat>`
      + `<c:val><c:numRef><c:f>${xlEsc(vals)}</c:f></c:numRef></c:val><c:smooth val="0"/></c:ser>`).join("");
    const axisLine = '<c:spPr><a:ln w="28575"><a:solidFill><a:srgbClr val="000000"/></a:solidFill></a:ln></c:spPr>';
    const axisText = '<c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="900"><a:solidFill><a:srgbClr val="555555"/></a:solidFill></a:defRPr></a:pPr><a:endParaRPr lang="es-CL"/></a:p></c:txPr>';
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<c:chartSpace xmlns:c="${C}" xmlns:a="${A}" xmlns:r="${XLSX_RELS}"><c:roundedCorners val="0"/><c:chart>`
      + `<c:title><c:tx><c:rich><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="1300" b="1"/></a:pPr><a:r><a:rPr lang="es-CL" sz="1300" b="1"><a:latin typeface="Arial Black"/></a:rPr><a:t>${xlEsc(ch.title)}</a:t></a:r></a:p></c:rich></c:tx>`
      + '<c:overlay val="0"/></c:title><c:autoTitleDeleted val="0"/><c:plotArea><c:layout/><c:lineChart><c:grouping val="standard"/><c:varyColors val="0"/>'
      + `${sers}<c:marker val="1"/><c:axId val="500000001"/><c:axId val="500000002"/></c:lineChart>`
      + '<c:catAx><c:axId val="500000001"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="b"/>'
      + `<c:numFmt formatCode="${xlEsc(ch.catNum)}" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="low"/>`
      + `${axisLine}${axisText}<c:crossAx val="500000002"/><c:crosses val="autoZero"/><c:auto val="1"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/><c:noMultiLvlLbl val="0"/></c:catAx>`
      + '<c:valAx><c:axId val="500000002"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="l"/>'
      + '<c:majorGridlines><c:spPr><a:ln w="6350"><a:solidFill><a:srgbClr val="E3E3E3"/></a:solidFill></a:ln></c:spPr></c:majorGridlines>'
      + `<c:numFmt formatCode="${xlEsc(ch.valNum)}" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/>`
      + `${axisLine}${axisText}<c:crossAx val="500000001"/><c:crosses val="autoZero"/><c:crossBetween val="between"/></c:valAx>`
      + '</c:plotArea><c:legend><c:legendPos val="t"/><c:overlay val="0"/>'
      + '<c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="1000" b="1"/></a:pPr><a:endParaRPr lang="es-CL"/></a:p></c:txPr></c:legend>'
      + '<c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/></c:chart>'
      + '<c:spPr><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill><a:ln w="38100"><a:solidFill><a:srgbClr val="000000"/></a:solidFill></a:ln></c:spPr>'
      + '<c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr><a:latin typeface="Arial"/></a:defRPr></a:pPr><a:endParaRPr lang="es-CL"/></a:p></c:txPr></c:chartSpace>';
  }

  static drawingXml(charts, firstId) {
    const anchors = charts.map((ch, k) => {
      const [r1, c1] = ch.topLeft, [r2, c2] = ch.bottomRight;
      return `<xdr:twoCellAnchor editAs="oneCell"><xdr:from><xdr:col>${c1 - 1}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${r1 - 1}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from>`
        + `<xdr:to><xdr:col>${c2 - 1}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${r2 - 1}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:to>`
        + `<xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="${firstId + k + 1}" name="Chart ${firstId + k}"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr>`
        + '<xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/chart">'
        + `<c:chart xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" r:id="rIdC${k + 1}"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor>`;
    });
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" '
      + `xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="${XLSX_RELS}">${anchors.join("")}</xdr:wsDr>`;
  }

  blob() {
    const used = [...new Set(this.sheets.flatMap(sh => [...sh.cells.values()].map(x => x.style).filter(Boolean)))].sort();
    const sid = Object.fromEntries(used.map((n, i) => [n, i + 1]));
    const n = this.sheets.length, files = [];
    const nTables = this.sheets.reduce((s, sh) => s + sh.tables.length, 0);
    const nDrawings = this.sheets.filter(sh => sh.charts.length).length, nCharts = this.sheets.reduce((s, sh) => s + sh.charts.length, 0);
    files.push(["[Content_Types].xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">`
      + '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'
      + `<Override PartName="/xl/workbook.xml" ContentType="${XLSX_CT}.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${XLSX_CT}.styles+xml"/>`
      + this.sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${XLSX_CT}.worksheet+xml"/>`).join("")
      + Array.from({ length: nTables }, (_, i) => `<Override PartName="/xl/tables/table${i + 1}.xml" ContentType="${XLSX_CT}.table+xml"/>`).join("")
      + Array.from({ length: nDrawings }, (_, i) => `<Override PartName="/xl/drawings/drawing${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>`).join("")
      + Array.from({ length: nCharts }, (_, i) => `<Override PartName="/xl/charts/chart${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawingml.chart+xml"/>`).join("") + "</Types>"]);
    files.push(["_rels/.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="${XLSX_PKG}"><Relationship Id="rId1" Type="${XLSX_RELS}/officeDocument" Target="xl/workbook.xml"/></Relationships>`]);
    files.push(["xl/workbook.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<workbook xmlns="${XLSX_MAIN}" xmlns:r="${XLSX_RELS}"><bookViews><workbookView activeTab="0"/></bookViews><sheets>`
      + this.sheets.map((sh, i) => `<sheet name="${xlEsc(sh.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("") + '</sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>']);
    files.push(["xl/_rels/workbook.xml.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="${XLSX_PKG}">`
      + this.sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${XLSX_RELS}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")
      + `<Relationship Id="rId${n + 1}" Type="${XLSX_RELS}/styles" Target="styles.xml"/></Relationships>`]);
    files.push(["xl/styles.xml", this.stylesXml(used)]);
    let tid = 0, did = 0, cid = 0;
    this.sheets.forEach((sh, i) => {
      files.push([`xl/worksheets/sheet${i + 1}.xml`, this.sheetXml(sh, sid, i === 0)]);
      if (!sh.tables.length && !sh.charts.length) return;
      const rels = sh.tables.map((t, k) => { tid++; files.push([`xl/tables/table${tid}.xml`, this.tableXml(sh, tid, t)]); return `<Relationship Id="rIdT${k + 1}" Type="${XLSX_RELS}/table" Target="../tables/table${tid}.xml"/>`; });
      if (sh.charts.length) {
        did++;
        const first = cid;
        const crels = sh.charts.map((ch, k) => { cid++; files.push([`xl/charts/chart${cid}.xml`, XlsxBook.chartXml(ch)]); return `<Relationship Id="rIdC${k + 1}" Type="${XLSX_RELS}/chart" Target="../charts/chart${cid}.xml"/>`; });
        files.push([`xl/drawings/drawing${did}.xml`, XlsxBook.drawingXml(sh.charts, first + 1)]);
        files.push([`xl/drawings/_rels/drawing${did}.xml.rels`, `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="${XLSX_PKG}">${crels.join("")}</Relationships>`]);
        rels.push(`<Relationship Id="rIdD1" Type="${XLSX_RELS}/drawing" Target="../drawings/drawing${did}.xml"/>`);
      }
      files.push([`xl/worksheets/_rels/sheet${i + 1}.xml.rels`, `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="${XLSX_PKG}">${rels.join("")}</Relationships>`]);
    });
    return new Blob([zipStore(files)], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  }
}

// A zip with every file stored as is (no compression): a few hundred KB at most, and no library needed.
const CRC_TABLE = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = bytes => { let c = 0xFFFFFFFF; for (const b of bytes) c = CRC_TABLE[(c ^ b) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
function zipStore(files) {
  const enc = new TextEncoder(), parts = [], central = [];
  const d = new Date(), time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  let offset = 0;
  for (const [name, text] of files) {
    const nameB = enc.encode(name), data = enc.encode(text), crc = crc32(data);
    const head = new DataView(new ArrayBuffer(30));
    [[0, 0x04034b50, 4], [4, 20, 2], [6, 0x0800, 2], [8, 0, 2], [10, time, 2], [12, date, 2], [14, crc, 4], [18, data.length, 4], [22, data.length, 4], [26, nameB.length, 2], [28, 0, 2]]
      .forEach(([o, v, s]) => s === 4 ? head.setUint32(o, v, true) : head.setUint16(o, v, true));
    parts.push(new Uint8Array(head.buffer), nameB, data);
    const cen = new DataView(new ArrayBuffer(46));
    [[0, 0x02014b50, 4], [4, 20, 2], [6, 20, 2], [8, 0x0800, 2], [10, 0, 2], [12, time, 2], [14, date, 2], [16, crc, 4], [20, data.length, 4], [24, data.length, 4], [28, nameB.length, 2], [30, 0, 2], [32, 0, 2], [34, 0, 2], [36, 0, 2], [38, 0, 4], [42, offset, 4]]
      .forEach(([o, v, s]) => s === 4 ? cen.setUint32(o, v, true) : cen.setUint16(o, v, true));
    central.push(new Uint8Array(cen.buffer), nameB);
    offset += 30 + nameB.length + data.length;
  }
  const size = central.reduce((s, p) => s + p.length, 0), end = new DataView(new ArrayBuffer(22));
  [[0, 0x06054b50, 4], [4, 0, 2], [6, 0, 2], [8, files.length, 2], [10, files.length, 2], [12, size, 4], [16, offset, 4], [20, 0, 2]]
    .forEach(([o, v, s]) => s === 4 ? end.setUint32(o, v, true) : end.setUint16(o, v, true));
  return new Blob([...parts, ...central, new Uint8Array(end.buffer)]);
}
