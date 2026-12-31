// 首页「快速新建常规尺寸」：预设尺寸卡片 + 增删改（localStorage 持久化）
const STORAGE_KEY = "novalabel_quick_sizes_v1";
const DEFAULT_SIZES = [
  { name: "40×30", w: 40, h: 30 },
  { name: "50×20", w: 50, h: 20 },
  { name: "100×100", w: 100, h: 100 },
];

export const quickSizesModule = {
  _items: [],
  _editingIndex: -1,

  init: function () {
    this._items = this._load();
    this.render();
  },

  _load: function () {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr) && arr.length) {
          return arr
            .filter((x) => x && Number(x.w) > 0 && Number(x.h) > 0)
            .map((x) => ({
              name: String(x.name || `${x.w}×${x.h}`),
              w: Number(x.w),
              h: Number(x.h),
            }));
        }
      }
    } catch (e) {}
    return DEFAULT_SIZES.map((x) => Object.assign({}, x));
  },

  _save: function () {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this._items));
    } catch (e) {}
  },

  render: function () {
    const host = document.getElementById("quick-sizes-list");
    if (!host) return;
    host.innerHTML = "";
    this._items.forEach((item, idx) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className =
        "group flex flex-col items-start justify-center gap-1 w-[132px] h-[68px] px-3.5 rounded-xl bg-white border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-blue-400 hover:bg-blue-50/40 hover:shadow-sm transition-all cursor-pointer text-left";
      card.title = `点击新建 ${item.w} × ${item.h} mm 标签`;
      card.innerHTML =
        '<div class="flex items-center gap-1.5 w-full">' +
        '<i class="ri-price-tag-3-line text-blue-500 text-sm"></i>' +
        '<span class="text-[13px] font-semibold text-slate-700 group-hover:text-blue-600 truncate">' +
        this._esc(item.name) +
        "</span></div>" +
        '<div class="text-[11px] text-slate-400">' +
        item.w +
        " × " +
        item.h +
        " mm</div>";
      card.onclick = () => this.createFromItem(idx);
      host.appendChild(card);
    });

    const addBtn = document.createElement("button");
    addBtn.type = "button";
    addBtn.className =
      "flex items-center justify-center gap-1.5 w-[112px] h-[68px] rounded-xl border border-dashed border-slate-300 text-slate-400 hover:border-blue-400 hover:text-blue-600 hover:bg-blue-50/40 transition-all cursor-pointer text-xs";
    addBtn.innerHTML = '<i class="ri-add-line text-base"></i><span>添加尺寸</span>';
    addBtn.onclick = () => this.openManager(-1);
    host.appendChild(addBtn);
  },

  _esc: function (s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  },

  createFromItem: function (idx) {
    const item = this._items[idx];
    if (!item) return;
    if (typeof editor.label.createQuickSize === "function") {
      editor.label.createQuickSize(item.w, item.h, item.name);
    } else if (typeof editor.label.openNewModal === "function") {
      editor.label.openNewModal();
      const wEl = document.getElementById("new-label-width");
      const hEl = document.getElementById("new-label-height");
      if (wEl) wEl.value = item.w;
      if (hEl) hEl.value = item.h;
      toast.info(`已填入 ${item.w} × ${item.h} mm，请点击「创建」`);
    }
  },

  openManager: function (editingIndex = -1) {
    const modal = document.getElementById("quick-sizes-modal");
    if (!modal) return;
    modal.classList.remove("hidden");
    modal.classList.add("flex");
    this._editingIndex = editingIndex;
    this.renderManagerList();
    this._fillForm(editingIndex);
  },

  closeManager: function () {
    const modal = document.getElementById("quick-sizes-modal");
    if (!modal) return;
    modal.classList.add("hidden");
    modal.classList.remove("flex");
    this._editingIndex = -1;
  },

  renderManagerList: function () {
    const list = document.getElementById("quick-sizes-manage-list");
    if (!list) return;
    list.innerHTML = "";
    if (!this._items.length) {
      list.innerHTML = '<div class="text-xs text-slate-400 py-4 text-center">暂无预设尺寸，请在下方添加</div>';
      return;
    }
    this._items.forEach((item, idx) => {
      const row = document.createElement("div");
      row.className = "flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-slate-200 bg-white";
      row.innerHTML =
        '<div class="min-w-0"><div class="text-xs font-medium text-slate-700 truncate">' +
        this._esc(item.name) +
        '</div><div class="text-[11px] text-slate-400">' +
        item.w +
        " × " +
        item.h +
        " mm</div></div>" +
        '<div class="flex items-center gap-1 shrink-0">' +
        '<button type="button" class="px-2 py-1 text-[11px] rounded-md text-blue-600 hover:bg-blue-50 cursor-pointer bg-transparent border-0" data-act="edit" data-idx="' +
        idx +
        '">修改</button>' +
        '<button type="button" class="px-2 py-1 text-[11px] rounded-md text-red-500 hover:bg-red-50 cursor-pointer bg-transparent border-0" data-act="del" data-idx="' +
        idx +
        '">删除</button></div>';
      row.querySelectorAll("button[data-act]").forEach((btn) => {
        btn.onclick = () => {
          const i = parseInt(btn.getAttribute("data-idx"), 10);
          if (btn.getAttribute("data-act") === "edit") {
            this.openManager(i);
          } else {
            this._items.splice(i, 1);
            this._save();
            this.render();
            this.renderManagerList();
            if (this._editingIndex === i) this._fillForm(-1);
            else if (this._editingIndex > i) this._editingIndex--;
          }
        };
      });
      list.appendChild(row);
    });
  },

  _fillForm: function (idx) {
    const nameEl = document.getElementById("qs-name");
    const wEl = document.getElementById("qs-width");
    const hEl = document.getElementById("qs-height");
    const titleEl = document.getElementById("qs-form-title");
    const submitEl = document.getElementById("qs-submit");
    const item = idx >= 0 ? this._items[idx] : null;
    if (nameEl) nameEl.value = item ? item.name : "";
    if (wEl) wEl.value = item ? item.w : "";
    if (hEl) hEl.value = item ? item.h : "";
    if (titleEl) titleEl.textContent = item ? "修改尺寸" : "添加尺寸";
    if (submitEl) submitEl.textContent = item ? "保存修改" : "添加";
    this._editingIndex = idx;
  },

  submitForm: function () {
    const nameEl = document.getElementById("qs-name");
    const wEl = document.getElementById("qs-width");
    const hEl = document.getElementById("qs-height");
    const w = parseFloat(wEl && wEl.value);
    const h = parseFloat(hEl && hEl.value);
    if (!(w > 0 && w <= 500) || !(h > 0 && h <= 500)) {
      toast.warning("宽度和高度需为 0–500 mm 之间的数值");
      return;
    }
    const name = ((nameEl && nameEl.value) || "").trim() || `${w}×${h}`;
    if (this._editingIndex >= 0 && this._editingIndex < this._items.length) {
      this._items[this._editingIndex] = { name, w, h };
      toast.success("已修改尺寸");
    } else {
      this._items.push({ name, w, h });
      toast.success("已添加尺寸");
    }
    this._save();
    this.render();
    this.renderManagerList();
    this._fillForm(-1);
  },
};
