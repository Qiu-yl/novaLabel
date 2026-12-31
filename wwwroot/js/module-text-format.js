// Floating quick-format bar above the selected text object
// Buttons: Bold, Font size, Left/Center/Right/Justify/Distribute alignment
const TEXT_TYPES = ["text", "i-text", "textbox"];
const ALIGN_MAP = {
  left: "tfb-align-left",
  center: "tfb-align-center",
  right: "tfb-align-right",
  "justify-left": "tfb-align-justify",
  justify: "tfb-align-distribute",
};

let bar = null;
let sizeInput = null;
let rafId = 0;
let cachedW = 0;
let cachedH = 0;

function getTarget() {
  const c = editor.canvas;
  if (!c || c.destroyed) return null;
  if (editor.table && editor.table.isEditing) return null;
  const obj = c.getActiveObject();
  if (!obj || TEXT_TYPES.indexOf(obj.type) === -1) return null;
  if (obj.customType === "table" || obj.customType === "tableEdit") return null;
  return obj;
}

function hide() {
  if (bar) bar.classList.add("hidden");
}

function syncState() {
  if (!bar) return;
  const obj = getTarget();
  if (!obj) {
    hide();
    return;
  }
  const bold = document.getElementById("tfb-bold");
  if (bold) bold.classList.toggle("active", obj.fontWeight === "bold");

  const activeAlign = ALIGN_MAP[obj.textAlign || "left"] || "tfb-align-left";
  Object.keys(ALIGN_MAP).forEach((key) => {
    const el = document.getElementById(ALIGN_MAP[key]);
    if (el) el.classList.toggle("active", ALIGN_MAP[key] === activeAlign);
  });
  // 两端对齐 / 分散对齐只对段落文本有意义
  const isPara = obj.type === "textbox";
  ["tfb-align-justify", "tfb-align-distribute"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.classList.toggle("hidden", !isPara);
  });

  if (sizeInput && document.activeElement !== sizeInput) {
    sizeInput.value = Math.round((obj.fontSize || 14) * 10) / 10;
  }
}

function position() {
  if (!bar || bar.classList.contains("hidden")) return;
  const obj = getTarget();
  if (!obj) {
    hide();
    return;
  }
  const ws = editor.dom?.workspaceContainer || document.getElementById("workspace-container");
  const c = editor.canvas;
  const upper = c && c.upperCanvasEl;
  if (!ws || !upper) return;
  const wsRect = ws.getBoundingClientRect();
  const canvasRect = upper.getBoundingClientRect();
  const zoom = c.getZoom() || 1;
  const vpt = c.viewportTransform || [1, 0, 0, 1, 0, 0];
  // IMPORTANT: Fabric 5.3 getBoundingRect() with no args returns lineCoords,
  // which already include viewportTransform (zoom + pan). Passing (true, true)
  // returns pure canvas-space aCoords so we can apply the viewport transform once.
  const bound =
    typeof obj.getBoundingRect === "function"
      ? obj.getBoundingRect(true, true)
      : { left: obj.left || 0, top: obj.top || 0, width: obj.width || 0, height: obj.height || 0 };
  const originOffsetX = canvasRect.left - wsRect.left;
  const originOffsetY = canvasRect.top - wsRect.top;
  const objLeft = originOffsetX + vpt[4] + bound.left * zoom;
  const objTop = originOffsetY + vpt[5] + bound.top * zoom;
  const objW = bound.width * zoom;
  const objH = bound.height * zoom;
  const barW = cachedW || bar.offsetWidth || 220;
  const barH = cachedH || bar.offsetHeight || 34;
  let left = objLeft + (objW - barW) / 2;
  left = Math.max(8, Math.min(left, wsRect.width - barW - 8));
  let top = objTop - barH - 10;
  if (top < 34) top = objTop + objH + 10;
  top = Math.max(34, Math.min(top, wsRect.height - barH - 12));
  bar.style.left = `${Math.round(left)}px`;
  bar.style.top = `${Math.round(top)}px`;
}

function show() {
  if (!bar) return;
  bar.classList.remove("hidden");
  syncState();
  cachedW = bar.offsetWidth;
  cachedH = bar.offsetHeight;
  position();
}

function update() {
  if (rafId) return;
  rafId = requestAnimationFrame(() => {
    rafId = 0;
    if (getTarget()) show();
    else hide();
  });
}

function applyStyle(prop, val) {
  const obj = getTarget();
  if (!obj) return;
  obj.set(prop, val);
  obj.dirty = true;
  editor.canvas.requestRenderAll();
  if (editor.ui && editor.ui.renderElementProps) editor.ui.renderElementProps(obj);
  if (editor.history && !editor.history.isProcessing) editor.history.saveState();
  syncState();
  position();
}

export const textFormatModule = {
  init: function () {
    bar = document.getElementById("text-format-bar");
    sizeInput = document.getElementById("tfb-font-size");
    if (!bar) return;
    if (sizeInput) {
      sizeInput.addEventListener("input", () => {
        const v = parseFloat(sizeInput.value);
        if (!Number.isFinite(v) || v < 4 || v > 400) return;
        applyStyle("fontSize", Math.round(v * 10) / 10);
      });
    }
    if (!editor.canvas) return;
    ["selection:created", "selection:updated", "selection:cleared"].forEach((evt) => {
      editor.canvas.on(evt, update);
    });
    [
      "object:moving",
      "object:scaling",
      "object:resizing",
      "object:rotating",
      "object:modified",
      "after:render",
    ].forEach((evt) => {
      editor.canvas.on(evt, update);
    });
    window.addEventListener("resize", update);
  },
  toggleBold: function () {
    const obj = getTarget();
    if (!obj) return;
    applyStyle("fontWeight", obj.fontWeight === "bold" ? "normal" : "bold");
  },
  setAlign: function (val) {
    applyStyle("textAlign", val);
  },
  update: update,
  hide: hide,
};
