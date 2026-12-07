"use strict";

const catalog = window.QUE_COMEMOS;
const nutrients = {
  proteinas_g: ["Proteínas", "g"],
  azucares_totales_g: ["Azúcares totales", "g"],
  azucares_anadidos_g: ["Azúcares añadidos", "g"],
  sodio_mg: ["Sodio", "mg"],
  grasas_saturadas_g: ["Grasas saturadas", "g"],
  grasas_totales_g: ["Grasas totales", "g"],
  grasas_trans_g: ["Grasas trans", "g"],
  energia_kcal: ["Energía", "kcal"],
  carbohidratos_g: ["Carbohidratos", "g"],
  fibra_g: ["Fibra", "g"],
};
const presets = {
  sugars: { label: "Proteína y azúcares", x: "azucares_totales_g", y: "proteinas_g", yDirection: "more" },
  sodium: { label: "Proteína y sodio", x: "sodio_mg", y: "proteinas_g", yDirection: "more" },
  fat: { label: "Proteína y grasas saturadas", x: "grasas_saturadas_g", y: "proteinas_g", yDirection: "more" },
  "sodium-fat": { label: "Sodio y grasas saturadas", x: "sodio_mg", y: "grasas_saturadas_g", yDirection: "less" },
  "sugars-fat": { label: "Azúcares y grasas saturadas", x: "azucares_totales_g", y: "grasas_saturadas_g", yDirection: "less" },
  "sugars-fiber": { label: "Azúcares y fibra", x: "azucares_totales_g", y: "fibra_g", yDirection: "more" },
};
const bases = { "100g": "Por 100 g", porcion: "Por porción", envase: "Por envase" };
const format = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 2 });
const element = (id) => document.getElementById(id);
const xNutrient = element("x-nutrient");
const yNutrient = element("y-nutrient");
const xDirection = element("x-direction");
const yDirection = element("y-direction");
const colorNutrient = element("color-nutrient");
const sizeNutrient = element("size-nutrient");
const base = element("base");
const graph = element("graph");
const insight = element("insight");
const table = element("nutrition-table");
const list = element("products");
const status = element("chart-status");
const categorySelect = element("product-category");
const productSearch = element("product-search");
const brandOptions = element("product-brands");
const weightOptions = element("product-weights");
const productFilters = element("product-filters");
const clearFilters = element("clear-filters");
const selectAll = element("select-all");
const selectResults = element("select-results");
const clearSelection = element("clear-selection");
const categories = new Map(catalog.categorias.map((group) => [group.id, group]));
const selections = new Map();
const modes = [...document.querySelectorAll('input[name="mode"]')];
const linkControls = {
  base, x: xNutrient, y: yNutrient, px: xDirection, py: yDirection, color: colorNutrient, tam: sizeNutrient,
};
const linkKeys = ["grupo", "modo", "q", "marca", "peso", "sel", "omitir", ...Object.keys(linkControls)];
const maxPlotLabels = 20;
let category = catalog.categorias[0];
let matchingProducts = [];
let labels = new Map();
let plotObserver;
let tooltipOwner;
let tooltipPinned = false;
let tooltipTimer;
const tooltip = tag("div", undefined, "chart-tooltip");
tooltip.id = "point-tooltip";
tooltip.role = "tooltip";
tooltip.hidden = true;
document.body.append(tooltip);

function hideTooltip() {
  clearTimeout(tooltipTimer);
  tooltip.hidden = true;
  tooltipOwner?.removeAttribute("aria-describedby");
  tooltipOwner = null;
  tooltipPinned = false;
}

function showTooltip(button, product, keys) {
  clearTimeout(tooltipTimer);
  tooltipOwner?.removeAttribute("aria-describedby");
  tooltipOwner = button;
  tooltip.replaceChildren(tag("strong", product.marca), tag("p", product.variante + packLabel(product)), tag("p", bases[base.value]));
  const details = tag("dl");
  for (const key of keys) {
    const amount = value(product, key);
    details.append(tag("dt", nutrients[key][0]), tag("dd", amount === null ? "Sin dato" : `${display(amount)} ${nutrients[key][1]}`));
  }
  tooltip.append(details);
  tooltip.hidden = false;
  button.setAttribute("aria-describedby", tooltip.id);
  const anchor = button.getBoundingClientRect();
  const box = tooltip.getBoundingClientRect();
  tooltip.style.left = `${Math.max(8, Math.min(innerWidth - box.width - 8, anchor.left + anchor.width / 2 - box.width / 2))}px`;
  const top = anchor.top - box.height - 10;
  tooltip.style.top = `${Math.max(8, Math.min(innerHeight - box.height - 8, top >= 8 ? top : anchor.bottom + 10))}px`;
}

tooltip.addEventListener("pointerenter", () => clearTimeout(tooltipTimer));
tooltip.addEventListener("pointerleave", () => { if (!tooltipPinned) hideTooltip(); });
document.addEventListener("keydown", (event) => { if (event.key === "Escape") hideTooltip(); });
document.addEventListener("pointerdown", (event) => {
  if (!tooltip.contains(event.target) && !event.target.closest(".plot-point")) hideTooltip();
});
window.addEventListener("scroll", hideTooltip, true);
window.addEventListener("resize", hideTooltip);

function tag(name, text, className) {
  const node = document.createElement(name);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function addLink(parent, label, url) {
  const link = tag("a", label);
  link.href = url;
  parent.append(" ", link, ".");
}

function value(product, nutrient) {
  if (product.por_100g) {
    const original = product.por_100g[nutrient];
    const grams = { "100g": 100, porcion: product.porcion_g, envase: product.envase_g }[base.value];
    return original == null || grams == null ? null : original * grams / 100;
  }
  const original = product.por_porcion[nutrient];
  if (original == null || product.porcion_g == null) return null;
  if (base.value === "envase" && product.envase_g == null) return null;
  const grams = base.value === "envase" ? product.envase_g : 100;
  const declared = Number(original.replace(",", "."));
  return base.value === "porcion" ? declared : declared * grams / product.porcion_g;
}

function display(number) {
  return number == null ? "—" : format.format(number);
}

function measure(key) {
  const [name, unit] = nutrients[key];
  return `${name} (${unit})`;
}

function selectedProducts() {
  return category.productos.filter((product) => selections.get(category.id).has(product.id));
}

function linkProductId(product) {
  return product.id.startsWith("off-") ? Number(product.gtin).toString(36).toUpperCase() : product.id;
}

function comparisonUrl() {
  const url = new URL(location.href);
  for (const key of linkKeys) url.searchParams.delete(key);
  const params = url.searchParams;
  params.set("grupo", category.id);
  params.set("modo", modes.find((mode) => mode.checked).value);
  for (const [key, control] of Object.entries(linkControls)) {
    if (control.value) params.set(key, control.value);
  }
  const query = productSearch.value.trim();
  if (query) params.set("q", query);
  for (const brand of checkedValues(brandOptions)) params.append("marca", brand);
  for (const weight of checkedValues(weightOptions)) params.append("peso", weight);

  const selected = selections.get(category.id);
  const exclude = selected.size > category.productos.length / 2;
  const ids = category.productos.filter(({ id }) => selected.has(id) !== exclude).map(linkProductId);
  params.set(exclude ? "omitir" : "sel", ids.join("."));
  return url;
}

function syncComparisonUrl() {
  const url = comparisonUrl();
  if (url.href !== location.href) history.replaceState(history.state, "", url);
}

function restoreComparison() {
  const params = new URLSearchParams(location.search);
  category = categories.get(params.get("grupo")) ?? catalog.categorias[0];
  categorySelect.value = category.id;
  const hasSelection = params.has("sel") || params.has("omitir");
  const omitted = !params.has("sel") && params.has("omitir");
  const ids = new Set((params.get(omitted ? "omitir" : "sel") ?? "").split("."));
  selections.set(category.id, new Set(category.productos.filter((product) =>
    hasSelection ? ids.has(linkProductId(product)) !== omitted : !product.por_100g).map(({ id }) => id)));

  renderCategory();
  productSearch.value = params.get("q") ?? "";
  for (const [container, key] of [[brandOptions, "marca"], [weightOptions, "peso"]]) {
    const values = new Set(params.getAll(key));
    for (const input of container.querySelectorAll("input")) input.checked = values.has(input.value);
  }
  if (params.has("marca") || params.has("peso")) productFilters.open = true;
  const mode = modes.find(({ value }) => value === params.get("modo")) ?? modes[0];
  mode.checked = true;
  base.selectedIndex = 0;
  colorNutrient.selectedIndex = sizeNutrient.selectedIndex = 0;
  for (const [key, control] of Object.entries(linkControls)) {
    const desired = params.get(key);
    if ([...control.options].some(({ value }) => value === desired)) control.value = desired;
  }
  ensureDistinctAxes();
  renderProductList();
  render(false);
}

function ensureDistinctAxes() {
  if (modes[0].checked && xNutrient.value === yNutrient.value) {
    yNutrient.value = xNutrient.value === "proteinas_g" ? "sodio_mg" : "proteinas_g";
  }
}

function packLabel(product) {
  return product.envase_g == null ? "" : ` · ${product.envase_g} g`;
}

function productLabel(product) {
  return labels.get(product.id);
}

function pointChoices(points, xPref, yPref) {
  const preference = (number, direction) => direction === "more" ? number : -number;
  return points.filter((point) => !points.some((other) => {
    const dx = preference(other.x, xPref) - preference(point.x, xPref);
    const dy = preference(other.y, yPref) - preference(point.y, yPref);
    return dx >= -1e-9 && dy >= -1e-9 && (dx > 1e-9 || dy > 1e-9);
  }));
}

function scale(values) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const extent = max - min || Math.max(max * 0.2, 1);
  const guess = extent / 3;
  const power = 10 ** Math.floor(Math.log10(guess));
  const step = ([1, 2, 2.5, 5, 10].find((multiplier) => multiplier >= guess / power) ?? 10) * power;
  const start = Math.max(0, Math.floor((min - extent * 0.12) / step) * step);
  const end = Math.ceil((max + extent * 0.12) / step) * step;
  const ticks = Array.from({ length: Math.round((end - start) / step) + 1 }, (_, i) => start + i * step);
  return { position: (number) => 100 * (number - start) / (end - start), ticks };
}

function tick(plot, position, text, axis) {
  const horizontal = axis === "x";
  const grid = tag("div", undefined, `grid-line ${horizontal ? "vertical" : "horizontal"}`);
  const label = tag("span", text, `ticks tick-${axis}`);
  const prop = horizontal ? "left" : "top";
  grid.style[prop] = label.style[prop] = `${position}%`;
  plot.append(grid, label);
}

function showMissing(missing) {
  if (missing.length) {
    insight.append(tag("p", `Datos incompletos para este gráfico: ${missing.map(productLabel).join(", ")}.`));
  }
}

function encoding(key, points, diameterScale = 1) {
  const amounts = key ? points.map(({ product }) => value(product, key)).filter((amount) => amount !== null) : [];
  const min = amounts.length ? Math.min(...amounts) : 0;
  const max = amounts.length ? Math.max(...amounts) : 0;
  return {
    min, max, available: amounts.length > 0,
    color: (amount) => amount === null ? "transparent" : `hsl(215 55% ${max === min ? 52 : 77 - 47 * (amount - min) / (max - min)}%)`,
    diameter: (amount) => diameterScale * (amount === null ? 22 : 2 * Math.sqrt(49 + (max ? amount / max : 0) * 312)),
  };
}

function placeLabels(plot, points) {
  const width = plot.clientWidth;
  const height = plot.clientHeight;
  if (!width) return;
  const occupied = [];
  const markers = points.map((point) => ({
    x: point.px * width / 100, y: point.py * height / 100, radius: point.diameter / 2 + 3,
  }));
  for (const [index, point] of points.entries()) {
    const { x, y, radius } = markers[index];
    const label = point.label;
    const w = label.offsetWidth;
    const h = label.offsetHeight;
    const gap = radius + 5;
    const offsets = [
      [gap, -h / 2], [-w / 2, -gap - h], [-w - gap, -h / 2], [-w / 2, gap],
      [gap, -gap - h], [-w - gap, gap], [gap, gap], [-w - gap, -gap - h],
      [-w / 2, -gap - h - 28], [-w / 2, gap + 28],
    ];
    // Expand the search when several products share the same coordinates.
    for (let row = 1; row <= points.length; row++) {
      offsets.push([gap, -gap - h - row * (h + 7)], [gap, gap + row * (h + 7)]);
      offsets.push([-w - gap, -gap - h - row * (h + 7)], [-w - gap, gap + row * (h + 7)]);
    }
    let best;
    for (const [dx, dy] of offsets) {
      const left = Math.max(3, Math.min(width - w - 3, x + dx));
      const top = Math.max(3, Math.min(height - h - 3, y + dy));
      const box = { left, top, right: left + w, bottom: top + h };
      let penalty = Math.hypot(left + w / 2 - x, top + h / 2 - y);
      for (const other of occupied) {
        penalty += 100 * Math.max(0, Math.min(box.right + 3, other.right) - Math.max(box.left - 3, other.left))
          * Math.max(0, Math.min(box.bottom + 3, other.bottom) - Math.max(box.top - 3, other.top));
      }
      for (const marker of markers) {
        const nearestX = Math.max(box.left, Math.min(box.right, marker.x));
        const nearestY = Math.max(box.top, Math.min(box.bottom, marker.y));
        if (Math.hypot(nearestX - marker.x, nearestY - marker.y) < marker.radius) penalty += 10000;
      }
      if (!best || penalty < best.penalty) best = { ...box, penalty };
    }
    occupied.push(best);
    label.style.left = `${best.left}px`;
    label.style.top = `${best.top}px`;
    const endX = Math.max(best.left, Math.min(best.right, x));
    const endY = Math.max(best.top, Math.min(best.bottom, y));
    point.line.style.left = `${x}px`;
    point.line.style.top = `${y}px`;
    point.line.style.width = `${Math.hypot(endX - x, endY - y)}px`;
    point.line.style.transform = `rotate(${Math.atan2(endY - y, endX - x)}rad)`;
  }
}

function renderScatter(products) {
  const points = products.map((product) => ({
    product, x: value(product, xNutrient.value), y: value(product, yNutrient.value),
  }));
  const known = points.filter(({ x, y }) => x !== null && y !== null);
  const missing = points.filter((point) => !known.includes(point)).map(({ product }) => product);
  const xTitle = measure(xNutrient.value);
  const yTitle = measure(yNutrient.value);
  graph.append(tag("p", `↕ ${yTitle} · ↔ ${xTitle} · ${bases[base.value].toLowerCase()}`, "plot-title"));
  if (!known.length) {
    graph.append(tag("p", `Ninguno de los ${products.length} productos seleccionados tiene datos para ambos ejes. Podés consultar sus otros datos en la tabla.`, "empty"));
    showMissing(missing);
    return;
  }
  if (missing.length) {
    graph.append(tag("p", `${known.length} de ${products.length} productos seleccionados tienen datos para ambos ejes. La tabla incluye toda la selección.`, "chart-help"));
  }
  const frame = tag("div", undefined, "plot-frame");
  const xName = nutrients[xNutrient.value][0].toLocaleLowerCase("es-AR");
  const yName = nutrients[yNutrient.value][0].toLocaleLowerCase("es-AR");
  const cornerRow = (vertical) => {
    const row = tag("div", undefined, "plot-corners");
    for (const horizontal of ["Menos", "Más"]) {
      const corner = tag("p");
      corner.append(tag("span", `${horizontal} ${xName}`), tag("span", `${vertical} ${yName}`));
      row.append(corner);
    }
    return row;
  };
  const plot = tag("div", undefined, "plot");
  const dense = known.length > maxPlotLabels;
  plot.classList.toggle("plot-dense", dense);
  plot.setAttribute("role", "group");
  plot.setAttribute("aria-label", `Gráfico de dispersión. Eje horizontal ${xTitle}. Eje vertical ${yTitle}.`);
  const xScale = scale(known.map(({ x }) => x));
  const yScale = scale(known.map(({ y }) => y));
  xScale.ticks.forEach((number) => tick(plot, xScale.position(number), display(number), "x"));
  yScale.ticks.forEach((number) => tick(plot, 100 - yScale.position(number), display(number), "y"));
  const choices = known.length >= 2 ? pointChoices(known, xDirection.value, yDirection.value) : [];
  const colorScale = encoding(colorNutrient.value, known);
  const sizeScale = encoding(sizeNutrient.value, known, dense ? 0.55 : 1);
  const keys = [...new Set([xNutrient.value, yNutrient.value, colorNutrient.value, sizeNutrient.value].filter(Boolean))];
  for (const point of known) {
    const colorValue = colorNutrient.value ? value(point.product, colorNutrient.value) : null;
    const sizeValue = sizeNutrient.value ? value(point.product, sizeNutrient.value) : null;
    point.diameter = sizeNutrient.value ? sizeScale.diameter(sizeValue) : dense ? 10 : 22;
    point.px = xScale.position(point.x);
    point.py = 100 - yScale.position(point.y);
    const button = tag("button", undefined, choices.includes(point) ? "plot-point fit" : "plot-point");
    button.type = "button";
    button.style.left = `${point.px}%`;
    button.style.top = `${point.py}%`;
    const circle = tag("span", undefined, "point-circle");
    circle.style.width = circle.style.height = `${point.diameter}px`;
    if (colorNutrient.value) circle.style.background = colorScale.color(colorValue);
    if ((colorNutrient.value && colorValue === null) || (sizeNutrient.value && sizeValue === null)) circle.classList.add("missing");
    button.append(circle);
    button.setAttribute("aria-label", `${point.product.marca}. ${point.product.variante}${packLabel(point.product)}. ${keys.map((key) => `${nutrients[key][0]} ${display(value(point.product, key))} ${nutrients[key][1]}`).join(". ")}`);
    plot.append(button);
    const targets = [button];
    if (!dense) {
      point.label = tag("span", productLabel(point.product), "point-label");
      point.label.setAttribute("aria-hidden", "true");
      point.line = tag("span", undefined, "point-line");
      point.line.setAttribute("aria-hidden", "true");
      plot.append(point.line, point.label);
      targets.push(point.label);
    }
    for (const target of targets) {
      target.addEventListener("pointerenter", () => { if (!tooltipPinned) showTooltip(button, point.product, keys); });
      target.addEventListener("pointerleave", () => {
        if (!tooltipPinned) tooltipTimer = setTimeout(hideTooltip, 140);
      });
      target.addEventListener("click", () => {
        if (tooltipOwner === button && tooltipPinned) return hideTooltip();
        showTooltip(button, point.product, keys);
        tooltipPinned = true;
      });
    }
    button.addEventListener("focus", () => { tooltipPinned = false; showTooltip(button, point.product, keys); });
    button.addEventListener("blur", hideTooltip);
  }
  frame.append(cornerRow("Más"), plot, cornerRow("Menos"));
  graph.append(frame);
  const legends = tag("div", undefined, "encoding-legends");
  for (const [key, type, mapping] of [[colorNutrient.value, "Color", colorScale], [sizeNutrient.value, "Tamaño", sizeScale]]) {
    if (!key) continue;
    const legend = tag("div", undefined, "encoding-legend");
    legend.append(tag("strong", `${type} · ${measure(key)}`));
    if (mapping.available) {
      const samples = tag("div", undefined, "encoding-samples");
      for (const amount of [...new Set([mapping.min, mapping.max])]) {
        const sample = tag("span", undefined, "encoding-sample");
        const swatch = tag("i", undefined, "point-circle");
        swatch.style.width = swatch.style.height = `${type === "Tamaño" ? mapping.diameter(amount) : 18}px`;
        if (type === "Color") swatch.style.background = mapping.color(amount);
        sample.append(swatch, tag("span", display(amount)));
        samples.append(sample);
      }
      legend.append(samples);
      legend.append(tag("span", type === "Color" ? "Más oscuro = mayor valor" : "Mayor área = mayor valor"));
    } else {
      legend.append(tag("span", "Sin datos en los productos seleccionados."));
    }
    legends.append(legend);
  }
  const pointHelp = dense ? "Pasá el cursor, tocá un punto o usá Tab para ver su nombre y sus valores." :
    "Pasá el cursor, tocá un punto o usá Tab para ver sus valores.";
  graph.append(legends, tag("p", `${pointHelp} El contorno doble identifica los destacados por los dos ejes.`, "chart-help"));
  const encodingMissing = known.filter(({ product }) => [colorNutrient.value, sizeNutrient.value].some((key) => key && value(product, key) === null));
  if (encodingMissing.length) graph.append(tag("p", `Círculo punteado: falta un dato de color o tamaño en ${encodingMissing.map(({ product }) => productLabel(product)).join(", ")}.`, "chart-help"));
  if (!dense) {
    plotObserver = new ResizeObserver(() => placeLabels(plot, known));
    plotObserver.observe(plot);
  }
  if (choices.length) {
    const names = choices.map(({ product }) => productLabel(product)).join(", ");
    const line = tag("p");
    line.append(tag("strong", "Destacados para tus prioridades"), ` · ${names}.`);
    insight.append(line, tag("p", "Para cada destacado, las demás opciones con datos igualan ambos valores o ceden en al menos una de tus prioridades."));
  }
  showMissing(missing);
}

function renderBars(products) {
  const values = products.map((product) => ({ product, amount: value(product, xNutrient.value) }));
  const known = values.filter(({ amount }) => amount !== null).map(({ amount }) => amount);
  const max = Math.max(0, ...known);
  const best = xDirection.value === "more" ? max : Math.min(...known);
  const [, unit] = nutrients[xNutrient.value];
  graph.append(tag("p", `${measure(xNutrient.value)} · ${bases[base.value].toLowerCase()}`, "plot-title"));
  const bars = tag("div", undefined, "bars");
  for (const { product, amount } of values) {
    const row = tag("div", undefined, "bar-row");
    const track = tag("span", undefined, "bar-track");
    track.setAttribute("aria-hidden", "true");
    if (amount !== null) {
      const fit = Math.abs(amount - best) < 1e-9;
      const fill = tag("span", undefined, fit ? "bar-fill fit" : "bar-fill");
      fill.style.width = `${max ? 100 * amount / max : 0}%`;
      track.append(fill);
    }
    row.append(tag("span", productLabel(product)), track, tag("span", amount === null ? "—" : `${display(amount)} ${unit}`, "bar-value"));
    bars.append(row);
  }
  graph.append(bars);
  if (known.length >= 2) {
    const names = values.filter(({ amount }) => amount !== null && Math.abs(amount - best) < 1e-9)
      .map(({ product }) => productLabel(product));
    const label = xDirection.value === "more" ? "Mayor valor" : "Menor valor";
    insight.append(tag("p", `${label} entre los productos con datos · ${names.join(", ")}.`));
  }
  showMissing(values.filter(({ amount }) => amount === null).map(({ product }) => product));
}

function renderManufacturers(products) {
  const container = element("manufacturers");
  if (!products.length) {
    container.replaceChildren(tag("p", "Seleccioná un producto para ver su fabricante.", "muted"));
    return;
  }

  const groups = new Map();
  for (const product of products) {
    const evidence = product.vinculos_industriales ?? [];
    const manufacturer = evidence.find(({ rol }) => rol === "elaborador");
    const id = manufacturer?.empresa_id ?? null;
    if (!groups.has(id)) {
      groups.set(id, { name: manufacturer?.empresa ?? "Fabricante sin confirmar", brands: new Map() });
    }
    const { brands } = groups.get(id);
    const brandId = brandKey(product.marca);
    if (!brands.has(brandId)) brands.set(brandId, { brand: product.marca, entries: [] });
    brands.get(brandId).entries.push({ product, evidence });
  }

  const tree = tag("ul", undefined, "manufacturer-tree");
  const roles = { elaborador: "Elaborador", titular_registro: "Titular del registro", elaborado_para: "Elaborado para", empresa_en_rotulo: "Empresa en el rótulo" };
  for (const [id, { name, brands }] of [...groups].sort(([a], [b]) => Number(a === null) - Number(b === null))) {
    const branch = tag("li");
    const brandList = tag("ul");
    branch.append(tag("h3", name), brandList);
    for (const { brand, entries } of brands.values()) {
      const brandBranch = tag("li");
      const productList = tag("ul");
      brandBranch.append(tag("strong", brand), productList);
      for (const { product, evidence } of entries) {
        const item = tag("li");
        item.append(tag("span", product.variante + packLabel(product)));
        if (product.gtin) item.append(tag("p", `GTIN ${product.gtin}`, "muted"));
        for (const link of evidence) {
          const detail = tag("details");
          const source = tag("p", link.evidencia);
          addLink(source, "Ver fuente", link.url);
          if (link.registro_url) addLink(source, "Consultar RNPA en ASSAl", link.registro_url);
          detail.append(tag("summary", `${roles[link.rol]} · ${link.empresa}`));
          const ids = [link.rnpa && `RNPA ${link.rnpa}`, link.rne && `RNE ${link.rne}`].filter(Boolean);
          if (ids.length) detail.append(tag("p", ids.join(" · "), "muted"));
          detail.append(source);
          item.append(detail);
        }
        productList.append(item);
      }
      brandList.append(brandBranch);
    }
    tree.append(branch);
  }
  container.replaceChildren(tree);
}

function renderTable(products, axes) {
  element("table-base").textContent = bases[base.value];
  const head = tag("thead");
  const headers = tag("tr");
  for (const name of ["Nutriente", ...products.map(productLabel)]) {
    const header = tag("th", name);
    header.scope = "col";
    headers.append(header);
  }
  head.append(headers);
  const body = tag("tbody");
  for (const key of Object.keys(nutrients)) {
    const row = tag("tr", undefined, axes.includes(key) ? "axis-row" : undefined);
    const header = tag("th", measure(key));
    header.scope = "row";
    row.append(header);
    const amounts = products.map((product) => value(product, key));
    const known = amounts.filter((amount) => amount !== null);
    const min = Math.min(...known);
    const max = Math.max(...known);
    for (const amount of amounts) {
      const cell = tag("td", display(amount));
      if (amount === null) {
        cell.classList.add("heatmap-missing");
      } else {
        // Each nutrient uses its own range within the current comparison.
        cell.dataset.heat = min === max ? "0" : Math.round(4 * (amount - min) / (max - min));
      }
      row.append(cell);
    }
    body.append(row);
  }
  table.replaceChildren(head, body);
}

function render(updateUrl = true) {
  hideTooltip();
  plotObserver?.disconnect();
  const products = selectedProducts();
  const brandCounts = new Map();
  for (const { marca } of products) brandCounts.set(searchable(marca), (brandCounts.get(searchable(marca)) ?? 0) + 1);
  labels = new Map(products.map((product) => [product.id, brandCounts.get(searchable(product.marca)) === 1
    ? product.marca : product.variante + packLabel(product)]));
  const repeated = [...labels.values()];
  for (const { id, gtin } of products) {
    const label = labels.get(id);
    if (gtin && repeated.indexOf(label) !== repeated.lastIndexOf(label)) labels.set(id, `${label} · ${gtin}`);
  }
  const scatter = document.querySelector('input[name="mode"]:checked').value === "scatter";
  element("selection-count").textContent = `${products.length} de ${category.productos.length} seleccionados`;
  selectAll.disabled = products.length === category.productos.length;
  clearSelection.disabled = products.length === 0;
  const selected = selections.get(category.id);
  updateSelectResults(selected);
  for (const input of list.querySelectorAll("input")) {
    input.checked = selected.has(input.value);
  }
  element("presets").hidden = !scatter;
  element("y-axis").hidden = !scatter;
  element("encoding-controls").hidden = !scatter;
  element("x-label").textContent = scatter ? "Eje horizontal" : "Nutriente";
  for (const option of xNutrient.options) option.disabled = scatter && option.value === yNutrient.value;
  for (const option of yNutrient.options) option.disabled = option.value === xNutrient.value;
  for (const button of element("presets").querySelectorAll("button")) {
    const preset = presets[button.dataset.preset];
    const active = xNutrient.value === preset.x && yNutrient.value === preset.y
      && xDirection.value === "less" && yDirection.value === preset.yDirection;
    button.setAttribute("aria-pressed", String(active));
  }

  graph.replaceChildren();
  insight.replaceChildren();
  if (products.length < 2) {
    graph.append(tag("p", "Elegí al menos dos productos para comparar.", "empty"));
  } else if (scatter) {
    renderScatter(products);
  } else {
    renderBars(products);
  }
  table.closest(".data-panel").hidden = products.length < 2;
  element("export-table").disabled = products.length < 2;
  element("export-graph").disabled = !graph.querySelector(".plot-point, .bar-fill");
  renderManufacturers(products);
  renderTable(products, scatter ? [xNutrient.value, yNutrient.value] : [xNutrient.value]);
  renderSources(products);
  const notes = Array.from(insight.querySelectorAll("p"), (note) => note.textContent).join(" ");
  const selection = products.length < 2 ? "Elegí al menos dos productos." :
    `${products.length} productos. ${bases[base.value]}. ${notes}`;
  status.textContent = `${category.nombre}. ${selection}`;
  if (updateUrl) syncComparisonUrl();
}

function applyPreset(id) {
  const preset = presets[id];
  xNutrient.value = preset.x;
  yNutrient.value = preset.y;
  xDirection.value = "less";
  yDirection.value = preset.yDirection;
}

function searchable(value) {
  return value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase("es-AR");
}

function brandKey(brand) {
  return searchable(brand).replace(/[^\p{L}\p{N}]+/gu, "");
}

function updateSelectResults(selected) {
  selectResults.disabled = matchingProducts.every(({ id }) => selected.has(id));
}

function checkedValues(container) {
  return new Set(Array.from(container.querySelectorAll("input:checked"), ({ value }) => value));
}

function setFilterOptions(container, options) {
  container.replaceChildren(...options.map(([value, name]) => {
    const label = tag("label");
    const input = tag("input");
    input.type = "checkbox";
    input.value = value;
    label.append(input, tag("span", name));
    return label;
  }));
  container.scrollTop = 0;
}

function renderProductList() {
  const selected = selections.get(category.id);
  const terms = searchable(productSearch.value).trim().split(/\s+/).filter(Boolean);
  const brands = checkedValues(brandOptions);
  const weights = checkedValues(weightOptions);
  const filtered = Boolean(terms.length || brands.size || weights.size);
  matchingProducts = category.productos.filter((product) => {
    if (brands.size && !brands.has(brandKey(product.marca))) return false;
    if (weights.size && !weights.has(String(product.envase_g ?? ""))) return false;
    const text = searchable(`${product.marca} ${product.variante}${packLabel(product)} ${product.gtin ?? ""}`);
    return terms.every((term) => text.includes(term));
  });
  const cards = matchingProducts.map((product) => {
    const card = tag("label", undefined, "product");
    const input = tag("input");
    input.type = "checkbox";
    input.value = product.id;
    input.checked = selected.has(product.id);
    const details = tag("span");
    details.append(tag("b", product.marca), tag("small", product.variante + packLabel(product)));
    card.append(input, details);
    return card;
  });
  list.replaceChildren(...cards);
  list.scrollTop = 0;
  list.hidden = !cards.length;
  selectResults.hidden = !filtered;
  clearFilters.disabled = !filtered;
  updateSelectResults(selected);
  element("search-status").textContent = !cards.length ? "Sin resultados con estos filtros." :
    `${cards.length} ${cards.length === 1 ? "producto" : "productos"}${filtered ? " con estos filtros" : " en esta categoría"}.`;
}

function renderSources(products) {
  const sources = element("source-list");
  sources.replaceChildren();
  element("off-credit").hidden = !category.productos.some((product) => product.por_100g);
  if (!products.length) sources.append(tag("p", "Seleccioná un producto para ver su fuente."));
  for (const product of products) {
    const source = tag("div");
    const body = tag("p", product.nota);
    if (product.por_100g) {
      addLink(body, "Ficha colaborativa y foto de etiqueta", `https://ar.openfoodfacts.org/producto/${product.gtin}`);
    } else {
      addLink(body, product.fuente.tipo, product.fuente.url);
    }
    if (product.identidad_url) addLink(body, "Ficha comercial", product.identidad_url);
    const conflict = product.observacion_en_conflicto;
    if (conflict) {
      body.append(" ", conflict.nota);
      addLink(body, conflict.fuente, conflict.url);
    }
    source.append(tag("strong", `${product.marca} · ${product.variante}${packLabel(product)}`), body);
    sources.append(source);
  }
  if (products.some((product) => product.por_100g)) {
    sources.append(tag("p", `Importación de Open Food Facts del ${catalog.off_consultado_el}. Los valores por porción o por envase requieren su peso en gramos.`));
  }
  if (products.some((product) => product.por_porcion)) {
    sources.append(tag("p", `Fuentes del piloto consultadas el ${category.piloto_consultado_el}.`));
  }
}

function renderCategory() {
  if (!selections.has(category.id)) {
    const initial = category.productos.filter((product) => !product.por_100g);
    selections.set(category.id, new Set(initial.map(({ id }) => id)));
  }
  productSearch.value = "";
  const brands = new Map();
  for (const { marca } of category.productos) {
    const key = brandKey(marca);
    if (!brands.has(key)) brands.set(key, marca);
  }
  setFilterOptions(brandOptions, [...brands].sort(([, a], [, b]) => a.localeCompare(b, "es-AR")));
  const weights = new Set(category.productos.map((product) => product.envase_g));
  const sizes = [...weights].filter((weight) => weight != null).sort((a, b) => a - b)
    .map((weight) => [weight, `${display(weight)} g`]);
  if (weights.has(null) || weights.has(undefined)) sizes.push(["", "Sin dato de peso"]);
  setFilterOptions(weightOptions, sizes);
  renderProductList();
  const buttons = category.comparaciones.map((id) => {
    const button = tag("button", presets[id].label);
    button.type = "button";
    button.dataset.preset = id;
    return button;
  });
  element("presets").replaceChildren(...buttons);
  applyPreset(category.comparaciones[0]);
}

for (const select of [xNutrient, yNutrient, colorNutrient, sizeNutrient]) {
  for (const key of Object.keys(nutrients)) select.add(new Option(measure(key), key));
}
for (const group of categories.values()) categorySelect.add(new Option(group.nombre, group.id));

selectAll.addEventListener("click", () => {
  selections.set(category.id, new Set(category.productos.map(({ id }) => id)));
  render();
  clearSelection.focus();
});
selectResults.addEventListener("click", () => {
  const selected = selections.get(category.id);
  for (const { id } of matchingProducts) selected.add(id);
  render();
  list.querySelector("input")?.focus({ preventScroll: true });
});
clearSelection.addEventListener("click", () => {
  selections.get(category.id).clear();
  render();
  selectAll.focus();
});
function updateFilters() {
  renderProductList();
  syncComparisonUrl();
}
productSearch.addEventListener("input", updateFilters);
productFilters.addEventListener("change", updateFilters);
clearFilters.addEventListener("click", () => {
  productSearch.value = "";
  for (const input of productFilters.querySelectorAll("input:checked")) input.checked = false;
  updateFilters();
  productSearch.focus();
});
element("presets").addEventListener("click", (event) => {
  const button = event.target.closest("button[data-preset]");
  if (!button) return;
  applyPreset(button.dataset.preset);
  render();
});
const topbar = document.querySelector(".topbar");
const intro = document.querySelector(".intro");
const sectionLinks = Array.from(topbar.querySelectorAll(".section-nav a"), (link) => ({
  link, section: element(link.hash.slice(1)),
}));

function updateSectionMenu() {
  topbar.classList.toggle("is-compact", intro.getBoundingClientRect().bottom <= 96);
  const headerBottom = topbar.getBoundingClientRect().bottom;
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  for (const { link, section } of sectionLinks) link.hidden = section.hidden;
  const visible = sectionLinks.filter(({ link, section }) => !section.hidden && link.getClientRects().length);
  const atEnd = window.scrollY > 0 && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
  const current = atEnd ? visible.at(-1) :
    visible.filter(({ section }) => section.getBoundingClientRect().top <= headerBottom + rem + 2).at(-1) ?? visible[0];
  for (const { link } of sectionLinks) {
    if (link === current?.link) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
  if (current) {
    const { link } = current;
    const menu = link.parentElement;
    const bounds = menu.getBoundingClientRect();
    const item = link.getBoundingClientRect();
    if (item.left < bounds.left) menu.scrollLeft += item.left - bounds.left;
    else if (item.right > bounds.right) menu.scrollLeft += item.right - bounds.right;
  }
}

for (const { link, section } of sectionLinks) {
  link.addEventListener("click", () => {
    if (section.tagName === "DETAILS") section.open = true;
  });
}
const navigationObserver = new ResizeObserver(() => {
  document.documentElement.style.setProperty("--topbar-height", `${topbar.offsetHeight}px`);
  updateSectionMenu();
});
navigationObserver.observe(topbar);
navigationObserver.observe(document.querySelector(".results"));
window.addEventListener("scroll", updateSectionMenu, { passive: true });
window.addEventListener("popstate", restoreComparison);
document.addEventListener("change", (event) => {
  if (!event.target.matches("select, input")) return;
  if (event.target === productSearch || productFilters.contains(event.target)) return;
  if (event.target === categorySelect) {
    category = categories.get(categorySelect.value);
    renderCategory();
  }
  if (list.contains(event.target)) {
    const selected = selections.get(category.id);
    if (event.target.checked) selected.add(event.target.value);
    else selected.delete(event.target.value);
  }
  ensureDistinctAxes();
  render();
});
restoreComparison();
