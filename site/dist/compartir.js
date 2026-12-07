"use strict";

const shareDialog = element("share-dialog");
const shareUrl = element("share-url");
const shareStatus = element("share-status");
const nativeShare = element("native-share");
const imageShare = element("image-share");
const imagePage = element("image-page");
const preview = element("image-preview");
const copyImage = element("copy-image");
const downloadImage = element("download-image");
const imageWidth = 1080;
const imageHeight = 1350;
const margin = 64;
const contentWidth = imageWidth - 2 * margin;
let exportView;
let previewUrl;
let png;

function textOnCard(ctx, text, x, y, width, font, color = "#202020", maxLines = 1) {
  ctx.font = font;
  ctx.fillStyle = color;
  const lineHeight = Number(font.match(/\d+px/)[0].slice(0, -2)) * 1.16;
  const words = text.trim().split(/\s+/);
  for (let index = 0; index < maxLines && words.length; index++) {
    let line = words.shift();
    while (words.length && ctx.measureText(`${line} ${words[0]}`).width <= width) line += ` ${words.shift()}`;
    if (ctx.measureText(line).width > width || (index + 1 === maxLines && words.length)) {
      while (line && ctx.measureText(`${line}…`).width > width) line = line.slice(0, -1);
      line += "…";
    }
    ctx.fillText(line, x, y + index * lineHeight);
  }
}

function cardFrame(ctx, title, subtitle, footnote, page, pages) {
  ctx.fillStyle = "#f7f7f7";
  ctx.fillRect(0, 0, imageWidth, imageHeight);
  ctx.fillStyle = "#fff";
  ctx.fillRect(34, 34, 1012, 1282);
  ctx.fillStyle = "#202020";
  ctx.fillRect(margin, 71, 34, 5);
  textOnCard(ctx, "Qué comemos", margin + 49, 83, 600, "bold 27px system-ui");
  textOnCard(ctx, title, margin, 165, contentWidth, "59px Georgia", "#202020", 2);
  textOnCard(ctx, subtitle, margin, 257, contentWidth, "26px system-ui", "#555", 2);
  ctx.fillStyle = "#ccc";
  ctx.fillRect(margin, 1199, contentWidth, 2);
  textOnCard(ctx, footnote, margin, 1231, contentWidth, "20px system-ui", "#444");
  const site = new URL(location.href);
  const address = site.protocol === "https:" ? `${site.host}${site.pathname}` : "visualizando.github.io/queComemo/";
  textOnCard(ctx, `${address}${pages > 1 ? ` · Tarjeta ${page + 1} de ${pages}` : ""}`,
    margin, 1276, contentWidth, "bold 23px system-ui");
}

function drawScatterCard(ctx, data) {
  const { points, xTitle, yTitle, colorKey, sizeKey, choices } = data;
  const edge = 650;
  const left = 177;
  const top = 387;
  const bottom = top + edge;
  const xScale = scale(points.map(({ x }) => x));
  const yScale = scale(points.map(({ y }) => y));
  textOnCard(ctx, yTitle, left, top - 23, edge, "bold 25px system-ui");
  textOnCard(ctx, xTitle, left, bottom + 66, edge, "bold 25px system-ui");
  if (choices.size) textOnCard(ctx, "Doble contorno · Destacados", 722, bottom + 65, 294, "19px system-ui", "#555");
  for (const tick of xScale.ticks) {
    const x = left + xScale.position(tick) * edge / 100;
    ctx.fillStyle = "#e5e5e5";
    ctx.fillRect(x, top, 1, edge);
    ctx.textAlign = "center";
    textOnCard(ctx, display(tick), x, bottom + 29, 100, "20px system-ui", "#555");
  }
  for (const tick of yScale.ticks) {
    const y = bottom - yScale.position(tick) * edge / 100;
    ctx.fillStyle = "#e5e5e5";
    ctx.fillRect(left, y, edge, 1);
    ctx.textAlign = "right";
    textOnCard(ctx, display(tick), left - 12, y + 6, 95, "20px system-ui", "#555");
  }
  ctx.textAlign = "left";
  ctx.strokeStyle = "#999";
  ctx.strokeRect(left, top, edge, edge);
  const colorScale = encoding(colorKey, points);
  const sizeScale = encoding(sizeKey, points, points.length > 20 ? .75 : 1);
  const plotted = points.map((point) => ({ ...point,
    px: left + xScale.position(point.x) * edge / 100,
    py: bottom - yScale.position(point.y) * edge / 100,
    radius: sizeKey ? sizeScale.diameter(value(point.product, sizeKey)) / 2 : points.length > 20 ? 5 : 11,
    highlight: choices.has(point),
  }));
  for (const { product, px, py, radius, highlight } of plotted) {
    const color = colorKey ? value(product, colorKey) : null;
    const missing = (colorKey && color === null) || (sizeKey && value(product, sizeKey) === null);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "#202020";
    ctx.setLineDash(missing ? [3, 3] : []);
    ctx.fillStyle = colorKey && color !== null ? colorScale.color(color) : missing ? "#fff" : "#696969";
    ctx.beginPath();
    ctx.arc(px, py, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);
    if (highlight) {
      ctx.beginPath();
      ctx.arc(px, py, radius + 4, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  const occupied = [];
  for (const { product, px, py, radius, highlight } of plotted) {
    if (plotted.length > 12 && !highlight) continue;
    const [name, variant] = data.names.get(product.id);
    ctx.font = "bold 20px system-ui";
    const width = Math.min(226, Math.max(ctx.measureText(name).width, ctx.measureText(variant).width) + 14);
    const height = variant ? 51 : 30;
    const positions = [[px + radius + 8, py - height / 2], [px - radius - width - 8, py - height / 2],
      [px - width / 2, py - radius - height - 7], [px - width / 2, py + radius + 8]];
    const placement = positions.find(([x, y]) => x >= margin && x + width <= imageWidth - margin && y >= top - 4 && y + height <= bottom + 4
      && !occupied.some((box) => x < box.x + box.width && x + width > box.x && y < box.y + box.height && y + height > box.y)
      && !plotted.some((point) => point.px + point.radius > x && point.px - point.radius < x + width
        && point.py + point.radius > y && point.py - point.radius < y + height));
    if (!placement) continue;
    const [x, y] = placement;
    occupied.push({ x, y, width, height });
    ctx.fillStyle = "#fffffff2";
    ctx.fillRect(x, y, width, height);
    textOnCard(ctx, name, x + 7, y + 21, width - 14, "bold 20px system-ui");
    if (variant) textOnCard(ctx, variant, x + 7, y + 43, width - 14, "18px system-ui", "#555");
  }
  for (const [index, key] of [colorKey, sizeKey].entries()) {
    if (!key) continue;
    const mapping = index ? sizeScale : colorScale;
    const y = 1138 + index * 31;
    const label = `${index ? "Área" : "Color"} · ${measure(key)}`;
    textOnCard(ctx, mapping.available ? label : `${label} · Sin datos`, margin, y, 520, "20px system-ui", "#444");
    if (!mapping.available) continue;
    for (const [position, amount] of [...new Set([mapping.min, mapping.max])].entries()) {
      const x = 603 + position * 171;
      ctx.fillStyle = index ? "#696969" : mapping.color(amount);
      ctx.beginPath();
      ctx.arc(x, y - 7, index ? Math.min(13, mapping.diameter(amount) * .35) : 9, 0, Math.PI * 2);
      ctx.fill();
      textOnCard(ctx, display(amount), x + 19, y, 140, "20px system-ui", "#444");
    }
  }
}

function drawBarsCard(ctx, items, maximum, best, unit) {
  for (const [index, { name, amount }] of items.entries()) {
    const y = 339 + index * 67;
    textOnCard(ctx, name, margin, y + 4, 300, "bold 23px system-ui", "#202020", 2);
    ctx.fillStyle = "#ededed";
    ctx.fillRect(385, y - 15, 487, 23);
    if (amount !== null) {
      ctx.fillStyle = Math.abs(amount - best) < 1e-9 ? "#252525" : "#777";
      ctx.fillRect(385, y - 15, maximum ? 487 * amount / maximum : 0, 23);
    }
    ctx.textAlign = "right";
    textOnCard(ctx, amount === null ? "—" : `${display(amount)} ${unit}`, 1016, y + 6, 133, "bold 23px system-ui");
    ctx.textAlign = "left";
  }
}

function drawTableCard(ctx, headers, rows, page) {
  const start = page * 5 + 1;
  const width = (contentWidth - 248) / Math.min(5, headers.length - start);
  const colors = ["#f2f2f2", "#dedede", "#bdbdbd", "#656565", "#303030"];
  ctx.fillStyle = "#eee";
  ctx.fillRect(margin, 324, contentWidth, 104);
  for (const [index, name] of headers.slice(start, start + 5).entries()) {
    textOnCard(ctx, name, margin + 260 + index * width, 356, width - 22, "bold 22px system-ui", "#202020", 3);
  }
  for (const [index, columns] of rows.entries()) {
    const y = 429 + index * 69;
    textOnCard(ctx, columns[0].text, margin + 9, y + 29, 225, "bold 23px system-ui", "#202020", 2);
    for (const [column, cell] of columns.slice(start, start + 5).entries()) {
      const x = margin + 248 + column * width;
      ctx.fillStyle = colors[cell.heat] ?? "#fff";
      ctx.fillRect(x + 1, y, width - 3, 67);
      ctx.textAlign = "center";
      textOnCard(ctx, cell.text, x + width / 2, y + 41, width - 8, "24px system-ui", Number(cell.heat) >= 3 ? "#fff" : "#202020");
      ctx.textAlign = "left";
    }
    ctx.fillStyle = "#e5e5e5";
    ctx.fillRect(margin, y + 67, 245, 1);
  }
  textOnCard(ctx, "Más oscuro = mayor valor en la fila · — sin dato", margin, 1155, contentWidth, "21px system-ui", "#444");
}

function exportData(kind) {
  const products = selectedProducts();
  const subtitle = `${category.nombre} · ${bases[base.value]} · ${products.length} productos`;
  const sources = products.some((product) => product.por_100g) ? "Fuentes: Open Food Facts (ODbL) y fichas enlazadas" : "Fuentes: etiquetas y fichas enlazadas en el comparador";
  const brandNames = new Map();
  for (const product of products) {
    const key = brandKey(product.marca);
    const group = brandNames.get(key) ?? { name: product.marca, count: 0 };
    group.count++;
    brandNames.set(key, group);
  }
  const names = new Map(products.map((product) => {
    const group = brandNames.get(brandKey(product.marca));
    const variant = group.count > 1 ? product.variante + packLabel(product) : "";
    return [product.id, [group.name, variant]];
  }));
  const cardLabel = (product) => names.get(product.id).filter(Boolean).join(" · ");
  if (kind === "table") {
    const headers = ["Nutriente", ...products.map(cardLabel)];
    const rows = [...table.tBodies[0].rows].map((row) => [...row.cells].map((cell) => ({ text: cell.textContent, heat: cell.dataset.heat })));
    return { kind, title: "Tabla nutricional", subtitle, footnote: sources, pages: Math.ceil(products.length / 5),
      draw: (ctx, page) => drawTableCard(ctx, headers, rows, page) };
  }
  const x = xNutrient.value;
  const y = yNutrient.value;
  if (modes[0].checked) {
    const points = products.map((product) => ({ product, x: value(product, x), y: value(product, y) }))
      .filter((point) => point.x !== null && point.y !== null);
    const data = { points, names, xTitle: measure(x), yTitle: measure(y), colorKey: colorNutrient.value,
      sizeKey: sizeNutrient.value, choices: new Set(points.length > 1 ? pointChoices(points, xDirection.value, yDirection.value) : []) };
    const coverage = points.length === products.length ? "" : ` · ${points.length} con datos en ambos ejes`;
    return { kind, title: `${nutrients[x][0]} y ${nutrients[y][0].toLocaleLowerCase("es-AR")}`, subtitle: subtitle + coverage,
      footnote: sources, pages: 1, draw: (ctx) => drawScatterCard(ctx, data) };
  }
  const rows = products.map((product) => ({ name: cardLabel(product), amount: value(product, x) }));
  const known = rows.filter(({ amount }) => amount !== null).map(({ amount }) => amount);
  const maximum = Math.max(0, ...known);
  const best = xDirection.value === "more" ? maximum : Math.min(...known);
  return { kind, title: nutrients[x][0], subtitle, footnote: sources, pages: Math.ceil(rows.length / 12),
    draw: (ctx, page) => drawBarsCard(ctx, rows.slice(page * 12, (page + 1) * 12), maximum, best, nutrients[x][1]) };
}

function releasePreview() {
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = undefined;
  preview.removeAttribute("src");
}

function renderPreview() {
  releasePreview();
  const view = exportView;
  const page = Number(imagePage.value);
  const canvas = document.createElement("canvas");
  canvas.width = imageWidth;
  canvas.height = imageHeight;
  const ctx = canvas.getContext("2d");
  cardFrame(ctx, view.title, view.subtitle, view.footnote, page, view.pages);
  view.draw(ctx, page);
  shareStatus.textContent = "Generando imagen…";
  downloadImage.disabled = copyImage.disabled = true;
  const job = new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  png = job;
  job.then((blob) => {
    if (png !== job) return;
    if (!blob) {
      shareStatus.textContent = "No se pudo generar la imagen.";
      return;
    }
    previewUrl = URL.createObjectURL(blob);
    preview.src = previewUrl;
    preview.alt = `${view.title}. ${view.subtitle}. Tarjeta ${page + 1} de ${view.pages}.`;
    shareStatus.textContent = "";
    downloadImage.disabled = false;
    copyImage.disabled = !navigator.clipboard?.write || typeof ClipboardItem === "undefined";
  });
}

function openShare(kind) {
  const url = comparisonUrl();
  url.hash = kind === "table" ? "nutricion" : kind ? "comparacion" : "";
  shareUrl.value = url.href;
  shareStatus.textContent = "";
  nativeShare.hidden = !navigator.share;
  imageShare.hidden = !kind;
  element("share-title").textContent = kind === "table" ? "Imagen de la tabla" : kind ? "Imagen del gráfico" : "Compartir comparación";
  if (kind) {
    exportView = exportData(kind);
    imagePage.replaceChildren(...Array.from({ length: exportView.pages }, (_, index) =>
      new Option(`Tarjeta ${index + 1} de ${exportView.pages}`, index)));
    element("image-page-control").hidden = exportView.pages === 1;
    renderPreview();
  }
  shareDialog.showModal();
}

element("share-comparison").addEventListener("click", () => openShare());
element("export-graph").addEventListener("click", () => openShare("graph"));
element("export-table").addEventListener("click", () => openShare("table"));
imagePage.addEventListener("change", renderPreview);
shareDialog.addEventListener("close", () => {
  png = undefined;
  releasePreview();
});
element("copy-link").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(shareUrl.value);
    shareStatus.textContent = "Enlace copiado.";
  } catch {
    shareUrl.focus();
    shareUrl.select();
    shareStatus.textContent = "Copiá el enlace seleccionado.";
  }
});
nativeShare.addEventListener("click", async () => {
  try {
    await navigator.share({ title: `${category.nombre} · Qué comemos`, url: shareUrl.value });
  } catch (error) {
    if (error.name !== "AbortError") shareStatus.textContent = "Podés compartirlo con Copiar enlace.";
  }
});
copyImage.addEventListener("click", async () => {
  try {
    await navigator.clipboard.write([new ClipboardItem({ "image/png": png })]);
    shareStatus.textContent = "Imagen copiada.";
  } catch {
    shareStatus.textContent = "El navegador no pudo copiar la imagen. Podés descargar el PNG.";
  }
});
downloadImage.addEventListener("click", () => {
  const link = document.createElement("a");
  link.href = previewUrl;
  link.download = `que-comemos-${category.id}-${exportView.kind === "table" ? "tabla" : "grafico"}-${Number(imagePage.value) + 1}.png`;
  link.click();
});
