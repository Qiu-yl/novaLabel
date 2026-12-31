// Application ES Module entry point
import { editor } from "./editor-instance.js";
import { initFabricControls } from "./fabric-setup.js";
import { workspaceModule } from "./module-workspace.js";
import { uiToolsModule } from "./module-ui-tools.js";
import { filesDataModule } from "./module-files-data.js";
import { tableModule } from "./module-table.js";
import { printModule } from "./module-print.js";
import { printDataModule } from "./module-print-data.js";
import { ocrModule } from "./module-ocr.js";
import { imageSourceModule } from "./module-image-source.js";
import { shapesModule } from "./module-shapes.js";
import { helpModalUi } from "./module-help.js";
import { snapModule } from "./module-snap.js";
import { smartPasteModule } from "./module-smart-paste.js";
import { quickSizesModule } from "./module-quick-sizes.js";
import { textFormatModule } from "./module-text-format.js";

initFabricControls();

Object.assign(
  editor,
  workspaceModule,
  uiToolsModule,
  filesDataModule,
  tableModule,
  printModule,
  printDataModule,
  ocrModule,
  imageSourceModule,
  shapesModule,
  snapModule,
  smartPasteModule,
  { quickSizes: quickSizesModule, textFormat: textFormatModule }
);

Object.assign(editor.ui, helpModalUi);

// Expose editor globally for inline HTML event handlers
window.editor = editor;

function bootstrap() {
  if (bootstrap._done) return;
  bootstrap._done = true;
  editor.init();
  editor.snapUi.init();
  editor.smartPaste.init();
  editor.quickSizes.init();
  editor.textFormat.init();
  editor.window.initStateListener();
  editor.nativeFiles.init();
  editor.initHostUpdateListener();
  // 自动历史保存：每 60 秒把当前有未保存修改的标签静默归档到程序目录的「历史记录」文件夹
  setInterval(() => {
    try {
      if (!editor.nativeFiles.isAvailable() || typeof window.HostBridge.files.saveLocalHistory !== "function") return;
      const cur = editor.label.activeId;
      if (!cur || cur === "home") return;
      const tab = editor.label.list.find((t) => t.id === cur);
      if (tab && tab.isDirty && editor.actions.saveFile) {
        editor.label.syncActiveTab();
        editor.actions.saveFile(false).catch(() => {});
      }
    } catch (_) {}
  }, 60000);
}

if (document.readyState === "complete") {
  bootstrap();
} else {
  window.addEventListener("load", bootstrap, { once: true });
}
