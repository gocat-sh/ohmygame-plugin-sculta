import samples from './samples.js';
import {createViewer} from './viewer.js';

const zh = (document.documentElement.lang || '').toLowerCase().startsWith('zh');
const t = zh ? {
  solid: '材质', wire: '线框', quad: '四视图',
  gridTip: '切换地面网格', homeTip: '重置视角',
  hintOrbit: '拖动旋转 · 滚轮缩放', hintQuad: '前视 · 右视 · 顶视 · 等轴测',
  hintStill: '静态预览（WebGL 不可用）',
  hintNoGlb: '尚未生成 GLB，点击「构建候选版本」生成 3D 预览',
  checking: '检测 Sculta…', native: '本地 Sculta', wasm: '内置 Sculta',
  nativeTip: v => `当前使用本机安装的 Sculta 原生引擎${v ? ' (v' + v + ')' : ''}`,
  wasmTip: v => `当前使用插件内置离线 Sculta WASM 引擎${v ? ' (v' + v + ')' : ''}`,
  sampleEyebrow: '内置示例', candidateEyebrow: '候选版本',
  importedEyebrow: '已导入项目', olderEyebrow: '历史版本',
  filePairEyebrow: '项目模型', fileGlbEyebrow: '项目 GLB', fileSourceEyebrow: 'Sculta 源稿',
  tris: '三角面', parts: '部件', mats: '材质', weight: '体积',
  clean: '几何封闭', notes: n => `${n} 条提醒`, overBudget: '超出面数预算',
  editableFile: '可编辑源稿', externalGlb: '已有 GLB',
  chat: '发到聊天修改', applySample: '导入项目', applyImport: '导入项目',
  applyUpdate: '更新原路径', applyRestore: '恢复此版本', applyReimport: '重新导入',
  applyExport: '构建候选版本', applyRemix: '用 Sculta 重建',
  library: '资产库', mine: n => `项目 (${n})`, demos: n => `示例 (${n})`,
  emptyMine: '项目暂无 3D 模型，复制这条提示词到聊天试试。',
  starterPrompts: [
    '用 Sculta 做一台珊瑚红配奶油白的复古自动售货机，带商品窗和取货口，先给我看预览。',
    '用 Sculta 做一座等距视角的浮岛，带岩石底座、草地和一棵风吹歪的树，先给我看预览。',
    '用 Sculta 做一套科幻走廊模块，包含直段、转角和门框，统一接口尺寸，给我看拼接效果。',
    '用 Sculta 做一个手摇吊桥机关，把桥面、绞盘和曲柄分成部件，设置各自的旋转轴心，先给我看预览。',
    '用 Sculta 做一辆卡通小型赛车，给同一个车身做薄荷绿和奶油黄两套涂装，给我看对比预览。',
    '用 Sculta 做一块俯视角战棋地图的沼泽地块，边缘保留可拼接的方形轮廓，用芦苇和浅滩区分地形。',
    '用 Sculta 做一个圆滚滚的卡通史莱姆，眼睛和身体分组，方便游戏里做眨眼和挤压动画，先给我看预览。',
    '用 Sculta 做一座手游远景用的风车，优先保留轮廓和叶片，尽量控制在 500 个三角面以内，给我看预览和实际面数。',
  ],
  copyPrompt: '复制提示词', shufflePrompt: '随机换一条',
  promptCopied: '已复制', promptCopyFailed: '请选中文字手动复制',
  attached: name => `已发送到聊天：${name}`,
  attachFail: '无法附加到聊天',
  importedMsg: (m, s) => `已导入 ${m} 与 ${s}`,
  exportedMsg: name => `已构建 ${name} 的新候选版本，可切换四视图检查后更新原路径。`,
  generating: '正在用 Sculta 构建候选版本…',
  importing: '正在写入项目文件…',
  loadError: '加载模型失败',
  latestTag: '最新', liveTag: '当前线上',
  dialogImport: '导入到游戏项目', dialogUpdate: '更新项目资产', dialogRestore: '恢复历史版本',
  dialogDescNew: '将同时写入可编辑的 .sculta 源稿与运行时 .glb 模型。',
  dialogDescReplace: '确认后将更新原路径文件，游戏中的 GLB 引用无需修改。',
  folderLabel: '目标目录（相对于项目根目录）', folderHint: '例如 assets/models 或 models',
  overwriteLabel: '确认覆盖已有路径的 .sculta 与 .glb 文件',
  cancel: '取消', commitImport: '确认导入', commitUpdate: '确认更新', commitRestore: '确认恢复',
  watertightOk: '✓ 严格封闭流形校验通过',
  grounding: y => `底面基准：Y = ${y.toFixed(2)} m`,
  meshSummary: (m, p) => `网格与实例：${m} 份网格 · ${p} 个场景部件`,
  budgetLine: (cur, max) => `三角面预算：${cur.toLocaleString()} / ${max.toLocaleString()}${cur > max ? '（已超出）' : '（符合）'}`,
  runtimeLine: (rt, ver) => `构建引擎：${rt === 'native' ? '原生' : '内置 WASM'}${ver ? ' · ' + ver : ''}`,
  linkedLine: base => `已绑定路径：${base}.glb`,
  fileModelLine: p => `模型文件：${p}`,
  fileSourceLine: p => `源稿文件：${p}`,
  filePairTip: '检测到项目中的 .sculta 源稿，点击「构建候选版本」可生成四视图、执行严格几何校验并纳入版本管理。',
  fileExternalTip: '这是项目现有的外部 .glb 模型（暂无 .sculta 源稿）。可发到聊天参考尺寸，或点击「用 Sculta 重建」生成可编辑版本。',
  decorHeader: '装饰件相交与检查提醒（非破面错误）：',
  notesHeader: '引擎附注：',
  sampleNote: '示例模型随插件内置，导入后会在项目中生成可编辑源稿与 GLB。',
  dragPrompt: (name, path) => `请帮我修改 Sculta 3D 资产「${name}」${path ? `（${path}）` : ''}：`,
  remixPrompt: (name, path, dims) => `请参考项目现有的 3D 模型「${name}」（${path}，尺寸约 ${dims}），用 Sculta 重建一个可编辑的低多边形版本：`,
  sampleNames: {
    chest: '潮汐宝箱', robot: '遗迹机器人', lamp: '古铜路灯',
    barrel: '橡木酒桶', arch: '遗迹石拱', crystal: '青岚水晶', wall: '青苔矮墙',
  },
  sampleShort: {
    chest: '宝箱', robot: '机器人', lamp: '路灯',
    barrel: '酒桶', arch: '石拱', crystal: '水晶', wall: '矮墙',
  },
} : {
  solid: 'Shaded', wire: 'Wire', quad: 'Quad',
  gridTip: 'Toggle ground grid', homeTip: 'Reset camera',
  hintOrbit: 'Drag to orbit · Scroll to zoom', hintQuad: 'Front · Right · Top · Isometric',
  hintStill: 'Still preview (WebGL unavailable)',
  hintNoGlb: 'No GLB yet — click Build Revision to render a 3D preview',
  checking: 'Checking Sculta…', native: 'Local Sculta', wasm: 'Bundled Sculta',
  nativeTip: v => `Using locally installed native Sculta engine${v ? ' (v' + v + ')' : ''}`,
  wasmTip: v => `Using bundled offline Sculta WASM engine${v ? ' (v' + v + ')' : ''}`,
  sampleEyebrow: 'Built-in sample', candidateEyebrow: 'Candidate',
  importedEyebrow: 'Imported', olderEyebrow: 'Revision',
  filePairEyebrow: 'Project model', fileGlbEyebrow: 'Project GLB', fileSourceEyebrow: 'Sculta source',
  tris: 'Triangles', parts: 'Parts', mats: 'Materials', weight: 'Size',
  clean: 'Watertight', notes: n => `${n} notes`, overBudget: 'Over budget',
  editableFile: 'Editable source', externalGlb: 'Project GLB',
  chat: 'Edit in Chat', applySample: 'Import to Game', applyImport: 'Import to Game',
  applyUpdate: 'Update Path', applyRestore: 'Restore Version', applyReimport: 'Re-import',
  applyExport: 'Build Revision', applyRemix: 'Remix in Sculta',
  library: 'Assets', mine: n => `Project (${n})`, demos: n => `Samples (${n})`,
  emptyMine: 'No project models yet. Try this prompt in chat.',
  starterPrompts: [
    'Use Sculta to make a retro vending machine in coral and cream with a display window and pickup slot. Show me a preview first.',
    'Use Sculta to make an isometric floating island with a rocky base, grass, and one wind-bent tree. Show me a preview first.',
    'Use Sculta to make a sci-fi corridor kit with a straight, a corner, and a doorway. Match their connections and preview an assembly.',
    'Use Sculta to model a hand-cranked drawbridge with separate deck, winch, and crank parts and proper rotation pivots. Show me a preview.',
    'Use Sculta to make a cartoon race car with mint and cream-yellow paint variants on the same body. Show both versions side by side.',
    'Use Sculta to make a top-down swamp tile for a tactics game. Keep the square edges tileable and use reeds and shallows to distinguish the terrain.',
    'Use Sculta to make a round cartoon slime with separate eye and body groups for blink and squash animations. Show me a preview first.',
    'Use Sculta to make a distant windmill for a mobile game. Keep the silhouette and blades clear, aim for 500 triangles, and report the actual count with a preview.',
  ],
  copyPrompt: 'Copy prompt', shufflePrompt: 'Shuffle prompt',
  promptCopied: 'Copied', promptCopyFailed: 'Select the prompt to copy it manually',
  attached: name => `Sent ${name} to chat`,
  attachFail: 'Could not attach to chat',
  importedMsg: (m, s) => `Imported ${m} and ${s}`,
  exportedMsg: name => `Built a new candidate for ${name}. Review in four views before updating.`,
  generating: 'Building revision with Sculta…',
  importing: 'Writing project files…',
  loadError: 'Could not load model',
  latestTag: 'Latest', liveTag: 'Live',
  dialogImport: 'Import into game', dialogUpdate: 'Update game asset', dialogRestore: 'Restore version',
  dialogDescNew: 'Writes both the editable .sculta source and the runtime .glb model.',
  dialogDescReplace: 'Updates the existing path in place so game references stay unchanged.',
  folderLabel: 'Target folder (project-relative)', folderHint: 'e.g. assets/models or models',
  overwriteLabel: 'Confirm replacing existing .sculta and .glb files',
  cancel: 'Cancel', commitImport: 'Import', commitUpdate: 'Update', commitRestore: 'Restore',
  watertightOk: '✓ Strict watertight manifold check passed',
  grounding: y => `Grounding: base Y = ${y.toFixed(2)} m`,
  meshSummary: (m, p) => `Meshes & instances: ${m} meshes · ${p} scene parts`,
  budgetLine: (cur, max) => `Triangle budget: ${cur.toLocaleString()} / ${max.toLocaleString()}${cur > max ? ' (over)' : ' (within)'}`,
  runtimeLine: (rt, ver) => `Built with: ${rt === 'native' ? 'Native' : 'Bundled WASM'}${ver ? ' · ' + ver : ''}`,
  linkedLine: base => `Linked path: ${base}.glb`,
  fileModelLine: p => `Model file: ${p}`,
  fileSourceLine: p => `Source file: ${p}`,
  filePairTip: 'Editable .sculta source found in project. Click Build Revision for four-view render, strict lint, and version history.',
  fileExternalTip: 'Existing project .glb without a .sculta source yet. Send to chat as reference or click Remix in Sculta to recreate an editable version.',
  decorHeader: 'Lint & decorative overlap notes (geometry is watertight):',
  notesHeader: 'Engine notes:',
  sampleNote: 'Bundled preview sample. Importing writes editable .sculta source and .glb into your game.',
  dragPrompt: (name, path) => `Edit Sculta 3D asset "${name}"${path ? ` (${path})` : ''}: `,
  remixPrompt: (name, path, dims) => `Reference existing 3D model "${name}" (${path}, size ~${dims}) and recreate an editable low-poly version with Sculta: `,
  sampleNames: {
    chest: 'Tidekeeper Chest', robot: 'Ruins Robot', lamp: 'Harbor Lamp',
    barrel: 'Oak Barrel', arch: 'Stone Arch', crystal: 'Lagoon Crystal', wall: 'Moss Wall',
  },
  sampleShort: {
    chest: 'Chest', robot: 'Robot', lamp: 'Lamp',
    barrel: 'Barrel', arch: 'Arch', crystal: 'Crystal', wall: 'Wall',
  },
};

function makePlaceholderThumb(badgeText, accent) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
    <rect width="120" height="120" fill="#eef3f6"/>
    <path d="M60 22 92 39V75L60 92 28 75V39Z" fill="${accent}" opacity=".16"/>
    <path d="M60 22 92 39 60 56 28 39Z" fill="${accent}" opacity=".85"/>
    <path d="M28 42 58 58V90L28 74Z" fill="${accent}" opacity=".45"/>
    <path d="M62 58 92 42V74L62 90Z" fill="${accent}" opacity=".68"/>
    <rect x="34" y="96" width="52" height="16" rx="8" fill="#173834" opacity=".12"/>
    <text x="60" y="108" text-anchor="middle" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="10" font-weight="700" fill="#173834">${badgeText}</text>
  </svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

const THUMB_GLB = makePlaceholderThumb('GLB', '#0d9488');
const THUMB_SCULTA = makePlaceholderThumb('SCULTA', '#08755e');

const $ = id => document.getElementById(id);
const viewport = document.querySelector('.viewport');
const sceneEl = $('scene');
const stillEl = $('still');
const modesEl = $('modes');
const gridBtn = $('grid');
const homeBtn = $('home');
const hintEl = $('hint');
const engineEl = $('engine');
const kindEl = $('kind');
const titleEl = $('title');
const assetPathEl = $('asset-path');
const versionsEl = $('versions');
const formatEl = $('format');
const trisEl = $('tris');
const partsEl = $('parts');
const matsEl = $('mats');
const weightEl = $('weight');
const dimsEl = $('dims');
const qualityBtn = $('quality');
const detailsEl = $('details');
const chatBtn = $('chat');
const applyBtn = $('apply');
const messageEl = $('message');
const libraryEl = $('library');
const mineBtn = $('mine');
const demosBtn = $('demos');
const tilesEl = $('tiles');
const emptyShelfEl = $('empty-shelf');
const starterPromptEl = $('starter-prompt');
const copyPromptBtn = $('copy-prompt');
const shufflePromptBtn = $('shuffle-prompt');
const copyStatusEl = $('copy-status');
const dialogEl = $('confirm');
const folderEl = $('folder');
const pathsEl = $('paths');
const overwriteEl = $('overwrite');
const problemEl = $('problem');
const cancelBtn = $('cancel');
const commitBtn = $('commit');

// Static localized labels
for (const btn of modesEl.querySelectorAll('button')) {
  btn.textContent = t[btn.dataset.mode];
}
gridBtn.title = gridBtn.ariaLabel = t.gridTip;
homeBtn.title = homeBtn.ariaLabel = t.homeTip;
$('triLabel').textContent = t.tris;
$('partLabel').textContent = t.parts;
$('matLabel').textContent = t.mats;
$('sizeLabel').textContent = t.weight;
chatBtn.querySelector('span').textContent = t.chat;
libraryEl.textContent = t.library;
$('empty-label').textContent = t.emptyMine;
starterPromptEl.textContent = t.starterPrompts[0];
copyPromptBtn.textContent = t.copyPrompt;
shufflePromptBtn.querySelector('span').textContent = t.shufflePrompt;
cancelBtn.textContent = t.cancel;
folderEl.label = t.folderLabel;
folderEl.placeholder = t.folderHint;
overwriteEl.textContent = t.overwriteLabel;
engineEl.textContent = t.checking;

let viewer = null;
try {
  viewer = createViewer(sceneEl);
} catch {
  viewer = null;
}

const state = {
  tab: 'mine',         // 'mine' | 'demos'
  mode: 'solid',       // 'solid' | 'wire' | 'quad'
  grid: true,
  projectKey: 'default',
  items: [],           // raw project revisions from ohmygame_plugin_sculta_list
  files: [],           // scanned existing project .glb / .sculta files
  groups: new Map(),   // name -> revisions[] (newest first)
  current: null,       // { kind: 'sample'|'project'|'file', ... }
  detailsOpen: false,
  busy: false,
  defaultFolder: 'assets/models',
  pendingSampleGen: null,
};

const blobUrls = new Map();       // project file path -> blob: URL
const dataUrlCache = new Map();   // key -> data:image/png;base64,...
const fileThumbCache = new Map(); // fileThumbKey -> data:image/png;base64,...
const fileThumbInflight = new Map(); // fileThumbKey -> Promise<string|null>
const fileThumbFailed = new Set();
const tileImgs = new Map();       // tileKey -> HTMLImageElement
const dragCleanups = [];
let loadSerial = 0;
let thumbPumpActive = false;
let thumbPumpNeeded = false;
const MAX_THUMB_BYTES = 30 * 1024 * 1024;

function fileThumbKey(item) {
  return `${item.id}:${item.stats?.bytes ?? 0}`;
}

function storeFileThumb(item, snap) {
  if (!snap || snap.length > 9_500_000) return null;
  const fKey = fileThumbKey(item);
  fileThumbCache.set(fKey, snap);
  dataUrlCache.set(`file:${item.id}`, snap);
  const img = tileImgs.get(tileKeyOf(item));
  if (img) img.src = snap;
  return snap;
}

function ensureFileThumb(item, existingBytes = null) {
  if (!item?.model || !viewer) return Promise.resolve(null);
  const fKey = fileThumbKey(item);
  if (fileThumbCache.has(fKey)) return Promise.resolve(fileThumbCache.get(fKey));
  if (fileThumbFailed.has(fKey)) return Promise.resolve(null);
  if (fileThumbInflight.has(fKey)) return fileThumbInflight.get(fKey);
  if (!existingBytes && (item.stats?.bytes || 0) > MAX_THUMB_BYTES) {
    fileThumbFailed.add(fKey);
    return Promise.resolve(null);
  }
  const job = (async () => {
    try {
      const bytes = existingBytes || (await omg.file(item.model)).bytes;
      const snap = await viewer.renderThumb(bytes);
      if (snap) return storeFileThumb(item, snap);
    } catch {
      fileThumbFailed.add(fKey);
    } finally {
      fileThumbInflight.delete(fKey);
    }
    return null;
  })();
  fileThumbInflight.set(fKey, job);
  return job;
}

function queueFileThumbs() {
  if (!viewer || !window.omg?.file) return;
  thumbPumpNeeded = true;
  if (thumbPumpActive) return;
  thumbPumpActive = true;
  void (async () => {
    try {
      while (thumbPumpNeeded) {
        thumbPumpNeeded = false;
        const snapshot = state.files.filter(f => f.model);
        for (const f of snapshot) {
          const entry = { kind: 'file', ...f };
          const fKey = fileThumbKey(entry);
          if (fileThumbCache.has(fKey) || fileThumbFailed.has(fKey)) continue;
          await new Promise(r => requestAnimationFrame(r));
          if (!state.files.some(x => x.id === f.id)) continue;
          await ensureFileThumb(entry);
        }
      }
    } finally {
      thumbPumpActive = false;
    }
  })();
}

function formatBytes(bytes) {
  if (!Number.isFinite(bytes)) return '—';
  if (bytes >= 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  if (bytes >= 1024) return (bytes >= 10240 ? Math.round(bytes / 1024) : (bytes / 1024).toFixed(1)) + ' KB';
  return bytes + ' B';
}

function formatDims(size) {
  if (!Array.isArray(size) || size.length < 3 || size.every(v => !v)) return '';
  return size.map(v => (+v).toFixed(2)).join(' × ') + ' m';
}

function formatRevTime(rev) {
  const ms = Number(rev.split('-')[0]);
  if (!Number.isFinite(ms)) return rev.slice(0, 8);
  const d = new Date(ms);
  const pad = n => String(n).padStart(2, '0');
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function dirOf(base) {
  const i = base.lastIndexOf('/');
  return i > 0 ? base.slice(0, i) : '';
}

function cleanFolder(raw) {
  return String(raw || '').trim().replace(/^\/+|\/+$/g, '').replace(/\/{2,}/g, '/');
}

function displayTitle(item) {
  if (item.kind === 'sample') return t.sampleNames[item.name] || item.name;
  return item.name;
}

function tileTitle(item) {
  if (item.kind === 'sample') return t.sampleShort[item.name] || item.name;
  return item.name;
}

function tileKeyOf(item) {
  if (item.kind === 'sample') return `sample:${item.sample}`;
  if (item.kind === 'file') return `file:${item.id}`;
  return `project:${item.name}`;
}

function hasQuadPreview(item) {
  return !!item && item.kind !== 'file';
}

function setMessage(text, bad = false) {
  if (!text) {
    messageEl.hidden = true;
    messageEl.textContent = '';
    messageEl.classList.remove('bad');
    return;
  }
  messageEl.textContent = text;
  messageEl.classList.toggle('bad', bad);
  messageEl.hidden = false;
}

function storeKey(suffix) {
  return `ohmygame-plugin-sculta:${state.projectKey}:${suffix}`;
}

function savePrefs() {
  if (!window.omg?.store) return;
  const sel = state.current
    ? {
        kind: state.current.kind,
        name: state.current.name,
        id: state.current.id || null,
        revision: state.current.revision || null,
      }
    : null;
  void omg.store.set(storeKey('prefs'), {
    tab: state.tab,
    mode: state.mode,
    grid: state.grid,
    selected: sel,
    folder: state.defaultFolder,
  }).catch(() => {});
}

function publishState() {
  if (!window.omg?.state || !state.current) return;
  const cur = state.current;
  const s = cur.stats || {};
  const dims = formatDims(s.size);
  let summary;
  if (cur.kind === 'sample') {
    summary = `Sample ${cur.name} (${s.triangles} tris${dims ? ', ' + dims : ''})`;
  } else if (cur.kind === 'file') {
    const fileLabel = cur.model || cur.source;
    summary = `Project file ${fileLabel}${s.triangles ? ` (${s.triangles} tris${dims ? ', ' + dims : ''})` : ''}${cur.source && cur.model ? `, source ${cur.source}` : ''}`;
  } else {
    summary = `${cur.name} @ ${cur.revision} (${s.triangles} tris${dims ? ', ' + dims : ''}${cur.linked ? `, linked ${cur.linked.base}.glb` : ''})`;
  }
  omg.state(summary.slice(0, 500), {
    kind: cur.kind,
    name: cur.name,
    revision: cur.revision || null,
    dir: cur.dir || null,
    model: cur.kind === 'file' ? cur.model : (cur.linked ? `${cur.linked.base}.glb` : null),
    source: cur.kind === 'project'
      ? `${cur.dir}/model.sculta`
      : (cur.kind === 'file' ? cur.source : `sample:${cur.sample}`),
    external: cur.kind === 'file' ? !!cur.external : false,
    linked: cur.linked || null,
    exportBase: cur.detail?.exportBase || (cur.kind === 'file' && cur.source ? cur.base : null),
    stats: s,
    mode: state.mode,
  });
}

function bufferToDataUrl(buf, mime = 'image/png') {
  const bytes = new Uint8Array(buf);
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return `data:${mime};base64,${btoa(bin)}`;
}

async function getPreviewDataUrl(item) {
  const key = item.kind === 'sample'
    ? `sample:${item.sample}`
    : (item.kind === 'file' ? `file:${item.id}` : `proj:${item.dir}`);
  if (dataUrlCache.has(key)) return dataUrlCache.get(key);
  if (item.kind === 'file') {
    const cached = fileThumbCache.get(fileThumbKey(item));
    if (cached) return cached;
    const rendered = await ensureFileThumb(item);
    if (rendered) return rendered;
    if (viewer && state.current?.kind === 'file' && state.current.id === item.id && item.model) {
      try {
        return storeFileThumb(item, viewer.snapshot());
      } catch {}
    }
    return null;
  }
  try {
    let url;
    if (item.kind === 'sample') {
      const res = await fetch(`../assets/samples/${item.sample}.png`);
      if (!res.ok) return null;
      url = bufferToDataUrl(await res.arrayBuffer(), 'image/png');
    } else {
      const file = await omg.file(`${item.dir}/preview.png`);
      url = bufferToDataUrl(file.bytes, file.type || 'image/png');
    }
    if (url.length <= 9_500_000) dataUrlCache.set(key, url);
    return url;
  } catch {
    return null;
  }
}

async function getProjectBlobUrl(filePath) {
  if (blobUrls.has(filePath)) return blobUrls.get(filePath);
  try {
    const url = await omg.fileUrl(filePath);
    blobUrls.set(filePath, url);
    return url;
  } catch {
    return '';
  }
}

function pruneBlobUrls(validPaths) {
  for (const [k, url] of blobUrls.entries()) {
    if (!validPaths.has(k)) {
      URL.revokeObjectURL(url);
      blobUrls.delete(k);
    }
  }
}

function updateModesUI() {
  const cur = state.current;
  const quadAvailable = hasQuadPreview(cur);
  const can3d = !!viewer && !(cur?.kind === 'file' && !cur.model);
  let effectiveMode = state.mode;
  if (!can3d && quadAvailable) effectiveMode = 'quad';
  else if (effectiveMode === 'quad' && !quadAvailable) effectiveMode = 'solid';

  for (const btn of modesEl.querySelectorAll('button')) {
    const m = btn.dataset.mode;
    btn.classList.toggle('chosen', m === effectiveMode);
    if (m === 'quad') btn.disabled = !quadAvailable;
    else btn.disabled = !can3d;
  }
  const isQuad = effectiveMode === 'quad' && quadAvailable;
  viewport.classList.toggle('quad', isQuad);
  sceneEl.hidden = isQuad;
  stillEl.hidden = !isQuad;
  gridBtn.disabled = isQuad || !can3d;
  homeBtn.disabled = isQuad || !can3d;
  if (cur?.kind === 'file' && !cur.model) {
    hintEl.textContent = t.hintNoGlb;
  } else if (!viewer) {
    hintEl.textContent = t.hintStill;
  } else {
    hintEl.textContent = isQuad ? t.hintQuad : t.hintOrbit;
  }
  if (viewer && can3d && !isQuad) viewer.setWire(effectiveMode === 'wire');
}

function renderDetails() {
  const cur = state.current;
  if (!cur) { detailsEl.hidden = true; return; }
  const s = cur.stats || {};
  const detail = cur.detail;
  const lines = [];

  if (cur.kind === 'file') {
    if (cur.model) lines.push(t.fileModelLine(cur.model));
    if (cur.source) lines.push(t.fileSourceLine(cur.source));
    if (cur.model && Number.isFinite(s.base)) lines.push(t.grounding(s.base));
    if (cur.model && s.meshes != null && s.parts != null) lines.push(t.meshSummary(s.meshes, s.parts));
    lines.push('');
    lines.push(cur.source ? t.filePairTip : t.fileExternalTip);
  } else {
    lines.push(t.watertightOk);
    if (Number.isFinite(s.base)) lines.push(t.grounding(s.base));
    if (s.meshes != null && s.parts != null) lines.push(t.meshSummary(s.meshes, s.parts));
    const budget = detail?.budget ?? cur.budget;
    if (budget) lines.push(t.budgetLine(s.triangles, budget));
    if (detail?.runtime || s.runtime) lines.push(t.runtimeLine(detail?.runtime || s.runtime, detail?.version || s.version));
    if (cur.linked?.base) lines.push(t.linkedLine(cur.linked.base));
    if (cur.kind === 'sample') {
      lines.push(t.sampleNote);
    } else {
      const findings = detail?.findings || [];
      const notes = (detail?.notes || []).filter(Boolean);
      if (findings.length) {
        lines.push('');
        lines.push(t.decorHeader);
        for (const f of findings.slice(0, 12)) {
          const tag = f.part ? `${f.part}` : (f.code || f.severity || 'note');
          const msg = f.code === 'PART_INTERSECTION'
            ? (zh ? '装饰件叠合/相交' : 'part overlap / intersection')
            : (f.message || f.code || '');
          lines.push(`• ${tag}: ${msg}`);
        }
        if (findings.length > 12) lines.push(`• … +${findings.length - 12}`);
      }
      if (notes.length) {
        lines.push('');
        lines.push(t.notesHeader);
        for (const n of notes.slice(0, 6)) lines.push(`• ${n}`);
      }
    }
  }
  detailsEl.textContent = lines.join('\n');
  detailsEl.hidden = !state.detailsOpen;
}

function renderInspector() {
  const cur = state.current;
  if (!cur) return;
  const s = cur.stats || {};
  const group = cur.kind === 'project' ? (state.groups.get(cur.name) || []) : [];
  const isLatest = cur.kind === 'project' && group[0]?.revision === cur.revision;
  const isLive = cur.kind === 'project' && cur.linked?.revision === cur.revision;

  if (cur.kind === 'sample') {
    kindEl.textContent = t.sampleEyebrow;
    formatEl.textContent = 'GLB';
  } else if (cur.kind === 'file') {
    if (cur.model && cur.source) {
      kindEl.textContent = t.filePairEyebrow;
      formatEl.textContent = 'SCULTA';
    } else if (cur.model) {
      kindEl.textContent = t.fileGlbEyebrow;
      formatEl.textContent = 'GLB';
    } else {
      kindEl.textContent = t.fileSourceEyebrow;
      formatEl.textContent = 'SCULTA';
    }
  } else if (isLive) {
    kindEl.textContent = t.importedEyebrow;
    formatEl.textContent = 'GLB';
  } else if (!isLatest) {
    kindEl.textContent = t.olderEyebrow;
    formatEl.textContent = 'GLB';
  } else {
    kindEl.textContent = t.candidateEyebrow;
    formatEl.textContent = 'GLB';
  }

  titleEl.textContent = displayTitle(cur);
  const assetPath = cur.kind === 'file' ? cur.model || cur.source : isLive ? `${cur.linked.base}.glb` : '';
  assetPathEl.textContent = assetPathEl.title = assetPath;
  assetPathEl.hidden = !assetPath;
  const hasMeshStats = !(cur.kind === 'file' && !cur.model);
  trisEl.textContent = hasMeshStats && Number.isFinite(s.triangles) ? s.triangles.toLocaleString() : '—';
  partsEl.textContent = hasMeshStats && s.parts != null ? s.parts : '—';
  matsEl.textContent = hasMeshStats && s.materials != null ? s.materials : '—';
  weightEl.textContent = formatBytes(s.bytes);
  dimsEl.textContent = hasMeshStats ? formatDims(s.size) : '';

  if (cur.kind === 'file') {
    qualityBtn.textContent = cur.source ? t.editableFile : t.externalGlb;
    qualityBtn.classList.remove('warn');
  } else {
    const budget = cur.detail?.budget ?? cur.budget;
    const overBudget = !!(budget && s.triangles > budget);
    const issueCount = cur.detail
      ? (cur.detail.findings?.length || 0) + (cur.detail.notes?.length || 0)
      : (cur.issues || 0);

    if (overBudget) {
      qualityBtn.textContent = t.overBudget;
      qualityBtn.classList.add('warn');
    } else if (issueCount > 0) {
      qualityBtn.textContent = t.notes(issueCount);
      qualityBtn.classList.add('warn');
    } else {
      qualityBtn.textContent = t.clean;
      qualityBtn.classList.remove('warn');
    }
  }

  // Primary CTA copy
  const applyLabel = applyBtn.querySelector('span');
  if (cur.kind === 'sample') {
    applyLabel.textContent = t.applySample;
  } else if (cur.kind === 'file') {
    applyLabel.textContent = cur.source ? t.applyExport : t.applyRemix;
  } else if (!cur.linked) {
    applyLabel.textContent = t.applyImport;
  } else if (isLive) {
    applyLabel.textContent = t.applyReimport;
  } else if (cur.revision < cur.linked.revision) {
    applyLabel.textContent = t.applyRestore;
  } else {
    applyLabel.textContent = t.applyUpdate;
  }

  renderDetails();
}

async function syncVersionsSelect() {
  const cur = state.current;
  if (!cur || cur.kind !== 'project') {
    versionsEl.hidden = true;
    formatEl.hidden = false;
    return;
  }
  const revs = state.groups.get(cur.name) || [];
  if (revs.length <= 1) {
    versionsEl.hidden = true;
    formatEl.hidden = false;
    return;
  }
  const opts = revs.map((item, idx) => {
    const opt = document.createElement('option');
    opt.value = item.revision;
    const verNum = `v${revs.length - idx}`;
    const tag = item.linked?.revision === item.revision
      ? t.liveTag
      : (idx === 0 ? t.latestTag : formatRevTime(item.revision));
    opt.textContent = `${verNum} · ${tag}`;
    return opt;
  });
  versionsEl.replaceChildren(...opts);
  versionsEl.hidden = false;
  formatEl.hidden = true;
  await Promise.resolve();
  versionsEl.value = cur.revision;
}

function buildChatText(item, { remix = false } = {}) {
  const s = item.stats || {};
  const dims = formatDims(s.size);
  if (item.kind === 'sample') {
    return [
      t.dragPrompt(displayTitle(item), `sample:${item.sample}`),
      `Sample: ${item.sample} · ${s.triangles} tris · ${s.parts} parts · ${s.materials} materials · ${dims}`,
    ].join('\n');
  }
  if (item.kind === 'file') {
    const primaryPath = item.source || item.model;
    const prompt = remix
      ? t.remixPrompt(item.name, item.model || item.source, dims || 'unknown')
      : t.dragPrompt(item.name, primaryPath);
    const meta = [
      item.model ? `Model: ${item.model}` : null,
      item.source ? `Source: ${item.source}` : 'Source: none (external GLB)',
      item.model ? `Stats: ${s.triangles} tris · ${s.parts} parts · ${s.materials} materials${dims ? ' · ' + dims : ''}` : null,
    ].filter(Boolean).join('\n');
    return `${prompt}\n${meta}`;
  }
  const linked = item.linked ? `\nImported path: ${item.linked.base}.glb (${item.linked.base}.sculta)` : '';
  return [
    t.dragPrompt(item.name, `${item.dir}/model.sculta`),
    `Asset: ${item.name} · Revision: ${item.revision} · Source: ${item.dir}/model.sculta`,
    `Stats: ${s.triangles} tris · ${s.parts} parts · ${s.materials} materials · ${dims}${linked}`,
  ].join('\n');
}

function clearDragHandlers() {
  while (dragCleanups.length) {
    const off = dragCleanups.pop();
    try { off(); } catch {}
  }
}

async function renderShelf() {
  clearDragHandlers();
  tileImgs.clear();
  const projectCount = state.groups.size + state.files.length;
  mineBtn.textContent = t.mine(projectCount);
  demosBtn.textContent = t.demos(samples.length);
  mineBtn.classList.toggle('chosen', state.tab === 'mine');
  demosBtn.classList.toggle('chosen', state.tab === 'demos');

  const list = state.tab === 'mine'
    ? [
        ...[...state.groups.values()].map(revs => ({ kind: 'project', ...revs[0], revCount: revs.length })),
        ...state.files.map(f => ({ kind: 'file', ...f })),
      ]
    : samples.map(s => ({ kind: 'sample', ...s }));

  const isEmpty = list.length === 0;
  emptyShelfEl.hidden = !isEmpty;
  tilesEl.hidden = isEmpty;
  if (isEmpty) {
    tilesEl.replaceChildren();
    return;
  }
  copyStatusEl.textContent = '';

  const curKey = state.current ? tileKeyOf(state.current) : '';
  const frag = document.createDocumentFragment();
  for (const entry of list) {
    const key = tileKeyOf(entry);
    const btn = document.createElement('button');
    btn.className = 'tile';
    if (key === curKey) btn.classList.add('chosen');
    if (entry.kind === 'file') btn.title = entry.model || entry.source || entry.name;
    const img = document.createElement('img');
    img.alt = displayTitle(entry);
    if (entry.kind === 'sample') {
      img.src = `../assets/samples/${entry.sample}.png`;
    } else if (entry.kind === 'file') {
      img.src = fileThumbCache.get(fileThumbKey(entry)) || (entry.source ? THUMB_SCULTA : THUMB_GLB);
    } else {
      const thumbPath = `${entry.dir}/preview.png`;
      void getProjectBlobUrl(thumbPath).then(url => { if (url) img.src = url; });
    }
    tileImgs.set(key, img);
    const label = document.createElement('span');
    label.textContent = tileTitle(entry);
    btn.append(img, label);
    btn.addEventListener('click', () => { void selectItem(entry); });
    btn.addEventListener('pointerenter', () => { void getPreviewDataUrl(entry); }, { once: true });
    if (window.omg?.drag) {
      const off = omg.drag(btn, () => {
        const cacheKey = entry.kind === 'sample'
          ? `sample:${entry.sample}`
          : (entry.kind === 'file' ? `file:${entry.id}` : `proj:${entry.dir}`);
        const imageUrl = dataUrlCache.get(cacheKey) || (entry.kind === 'file' ? fileThumbCache.get(fileThumbKey(entry)) : null);
        return {
          name: `${entry.name}.png`,
          ...(imageUrl ? { imageUrl } : {}),
          text: buildChatText(entry),
        };
      });
      dragCleanups.push(off);
    }
    frag.append(btn);
  }
  tilesEl.replaceChildren(frag);
  if (state.tab === 'mine' && state.files.some(f => f.model)) {
    queueFileThumbs();
  }
}

async function selectItem(item, { silent = false } = {}) {
  const token = ++loadSerial;
  if (!silent) setMessage('');
  state.current = { ...item };
  renderInspector();
  await syncVersionsSelect();
  await renderShelf();
  updateModesUI();
  publishState();
  savePrefs();

  // Warm preview image cache for chat/drag
  if (item.kind !== 'file') void getPreviewDataUrl(item);

  // Set quad still image
  if (item.kind === 'sample') {
    stillEl.src = `../assets/samples/${item.sample}-quad.png`;
    stillEl.alt = displayTitle(item);
  } else if (item.kind === 'project') {
    const stillUrl = await getProjectBlobUrl(`${item.dir}/preview.png`);
    if (token === loadSerial) {
      stillEl.src = stillUrl;
      stillEl.alt = displayTitle(item);
    }
  } else {
    stillEl.removeAttribute('src');
    stillEl.alt = '';
  }

  // Load GLB into 3D viewer
  if (viewer) {
    if (item.kind === 'file' && !item.model) {
      viewer.clear();
    } else {
      try {
        let bytes;
        if (item.kind === 'sample') {
          const res = await fetch(`../templates/three/models/${item.sample}.glb`);
          if (!res.ok) throw Error(`HTTP ${res.status}`);
          bytes = await res.arrayBuffer();
        } else if (item.kind === 'file') {
          const file = await omg.file(item.model);
          bytes = file.bytes;
        } else {
          const file = await omg.file(`${item.dir}/model.glb`);
          bytes = file.bytes;
        }
        if (token !== loadSerial) return;
        await viewer.show(bytes);
        if (token !== loadSerial) return;
        if (item.kind === 'file' && !fileThumbCache.has(fileThumbKey(item))) {
          const snap = await ensureFileThumb(item, bytes);
          if (!snap) {
            try { storeFileThumb(item, viewer.snapshot()); } catch {}
          }
        }
      } catch (err) {
        if (token === loadSerial) setMessage(`${t.loadError}: ${err.message || err}`, true);
      }
    }
  }

  // Fetch detailed inspection metadata for project revisions
  if (item.kind === 'project' && window.omg?.call) {
    try {
      const res = await omg.call('ohmygame_plugin_sculta_inspect', { name: item.name, revision: item.revision });
      if (token === loadSerial && state.current?.revision === item.revision) {
        state.current.detail = res.data || null;
        renderInspector();
        publishState();
      }
    } catch {
      // Non-fatal: basic stats from ohmygame_plugin_sculta_list are already shown.
    }
  }
}

async function refreshList({ preferSelect = null, preserveSelection = true } = {}) {
  if (!window.omg?.call) return;
  try {
    const res = await omg.call('ohmygame_plugin_sculta_list', {});
    const items = res.data?.items || [];
    const files = res.data?.files || [];
    if (res.data?.project) state.projectKey = res.data.project;
    state.items = items;
    state.files = files;
    const groups = new Map();
    for (const item of items) {
      if (!groups.has(item.name)) groups.set(item.name, []);
      groups.get(item.name).push(item);
    }
    state.groups = groups;

    // Prune unused blob URLs
    const valid = new Set(items.map(i => `${i.dir}/preview.png`));
    pruneBlobUrls(valid);

    // Pre-render thumbnails for scanned project .glb files in the background
    if (files.some(f => f.model)) queueFileThumbs();

    if (preferSelect) {
      const target = items.find(i => i.name === preferSelect.name && (!preferSelect.revision || i.revision === preferSelect.revision));
      if (target) {
        state.tab = 'mine';
        await selectItem({ kind: 'project', ...target }, { silent: true });
        return;
      }
    }

    if (preserveSelection && state.current?.kind === 'project') {
      const exact = items.find(i => i.name === state.current.name && i.revision === state.current.revision);
      const latest = groups.get(state.current.name)?.[0];
      const match = exact || latest;
      if (match) {
        await selectItem({ kind: 'project', ...match }, { silent: true });
        return;
      }
    } else if (preserveSelection && state.current?.kind === 'file') {
      const match = files.find(f => f.id === state.current.id);
      if (match) {
        await selectItem({ kind: 'file', ...match }, { silent: true });
        return;
      }
    }

    await renderShelf();
  } catch {
    await renderShelf();
  }
}

async function loadStatus() {
  if (!window.omg?.call) {
    engineEl.textContent = t.wasm;
    engineEl.title = t.wasmTip('');
    return;
  }
  try {
    const res = await omg.call('ohmygame_plugin_sculta_status', {});
    const d = res.data || {};
    const ver = (d.version || '').match(/\d+\.\d+\.\d+/)?.[0] || '';
    const isNative = d.kind === 'native';
    const label = isNative ? t.native : t.wasm;
    engineEl.textContent = ver ? `${label} v${ver}` : label;
    engineEl.title = isNative ? t.nativeTip(ver) : t.wasmTip(ver);
  } catch {
    engineEl.textContent = t.wasm;
    engineEl.title = t.wasmTip('');
  }
}

// Import confirmation dialog
function getSuggestedFolder(cur) {
  if (cur.linked?.base) return dirOf(cur.linked.base) || state.defaultFolder;
  if (cur.detail?.exportBase) return dirOf(cur.detail.exportBase) || state.defaultFolder;
  return state.defaultFolder || 'assets/models';
}

function updateDialogPreview() {
  const cur = state.current;
  if (!cur) return;
  const folder = cleanFolder(folderEl.value) || 'assets/models';
  const base = `${folder}/${cur.name}`;
  pathsEl.textContent = `${base}.glb\n${base}.sculta`;

  const linkedSame = cur.linked?.base === base;
  const exportSame = cur.detail?.exportBase === base;
  const needsReplace = linkedSame || exportSame;
  if (needsReplace) overwriteEl.hidden = false;
  commitBtn.disabled = state.busy || (!overwriteEl.hidden && !overwriteEl.checked);
}

function openImportDialog() {
  const cur = state.current;
  if (!cur || state.busy) return;
  state.pendingSampleGen = null;
  problemEl.textContent = '';
  const folder = getSuggestedFolder(cur);
  folderEl.value = folder;
  const base = `${cleanFolder(folder) || 'assets/models'}/${cur.name}`;
  const isLinkedSame = cur.linked?.base === base;
  const isExportSame = cur.detail?.exportBase === base;
  const isRestore = isLinkedSame && cur.revision && cur.linked.revision && cur.revision < cur.linked.revision;

  dialogEl.heading = isRestore ? t.dialogRestore : (isLinkedSame || isExportSame ? t.dialogUpdate : t.dialogImport);
  dialogEl.description = (isLinkedSame || isExportSame) ? t.dialogDescReplace : t.dialogDescNew;
  commitBtn.textContent = isRestore ? t.commitRestore : (isLinkedSame || isExportSame ? t.commitUpdate : t.commitImport);
  overwriteEl.hidden = !(isLinkedSame || isExportSame);
  overwriteEl.checked = false;
  updateDialogPreview();
  dialogEl.open = true;
}

async function exportProjectSource(cur) {
  if (!cur?.source || state.busy) return;
  state.busy = true;
  applyBtn.disabled = true;
  setMessage(t.generating);
  try {
    const res = await omg.call('ohmygame_plugin_sculta_export', { file: cur.source });
    setMessage(t.exportedMsg(res.data.name));
    await refreshList({ preferSelect: { name: res.data.name, revision: res.data.revision } });
  } catch (err) {
    setMessage(String(err?.message || err || 'Export failed'), true);
  } finally {
    state.busy = false;
    applyBtn.disabled = false;
  }
}

async function sendToChat(cur, { remix = false } = {}) {
  if (!cur || !window.omg?.attach) return;
  chatBtn.disabled = true;
  if (remix) applyBtn.disabled = true;
  try {
    const imageUrl = await getPreviewDataUrl(cur);
    await omg.attach({
      name: `${cur.name}.png`,
      ...(imageUrl ? { imageUrl } : {}),
      text: buildChatText(cur, { remix }),
    });
    setMessage(t.attached(displayTitle(cur)));
  } catch (err) {
    setMessage(`${t.attachFail}: ${err?.message || err}`, true);
  } finally {
    chatBtn.disabled = false;
    if (remix) applyBtn.disabled = false;
  }
}

async function runCommit() {
  const cur = state.current;
  if (!cur || state.busy) return;
  const folder = cleanFolder(folderEl.value) || 'assets/models';
  problemEl.textContent = '';
  state.busy = true;
  commitBtn.busy = true;
  commitBtn.disabled = true;
  cancelBtn.disabled = true;
  try {
    let targetName = cur.name;
    let targetRev = cur.revision;
    if (cur.kind === 'sample') {
      if (state.pendingSampleGen && state.pendingSampleGen.sample === cur.sample) {
        targetName = state.pendingSampleGen.name;
        targetRev = state.pendingSampleGen.revision;
      } else {
        setMessage(t.generating);
        const gen = await omg.call('ohmygame_plugin_sculta_generate', { sample: cur.sample, name: cur.name });
        targetName = gen.data.name;
        targetRev = gen.data.revision;
        state.pendingSampleGen = { sample: cur.sample, name: targetName, revision: targetRev };
      }
    }
    setMessage(t.importing);
    const update = !overwriteEl.hidden && overwriteEl.checked;
    const res = await omg.call('ohmygame_plugin_sculta_import', {
      name: targetName,
      revision: targetRev,
      folder,
      update,
    });
    state.pendingSampleGen = null;
    state.defaultFolder = folder;
    savePrefs();
    dialogEl.open = false;
    setMessage(t.importedMsg(res.data.model, res.data.source));
    await refreshList({ preferSelect: { name: targetName, revision: targetRev } });
  } catch (err) {
    const msg = String(err?.message || err || 'Import failed');
    problemEl.textContent = msg;
    if (/confirm update/i.test(msg)) {
      overwriteEl.hidden = false;
      overwriteEl.checked = false;
      commitBtn.textContent = t.commitUpdate;
      dialogEl.heading = t.dialogUpdate;
      dialogEl.description = t.dialogDescReplace;
    }
    setMessage('');
  } finally {
    state.busy = false;
    commitBtn.busy = false;
    cancelBtn.disabled = false;
    updateDialogPreview();
  }
}

// Event wiring
shufflePromptBtn.addEventListener('click', () => {
  const choices = t.starterPrompts.filter(prompt => prompt !== starterPromptEl.textContent);
  starterPromptEl.textContent = choices[Math.floor(Math.random() * choices.length)];
  copyStatusEl.textContent = '';
});

copyPromptBtn.addEventListener('click', async () => {
  const prompt = starterPromptEl.textContent;
  copyStatusEl.textContent = '';
  let status;
  try {
    await omg.copy(prompt);
    status = t.promptCopied;
  } catch {
    status = t.promptCopyFailed;
  }
  if (prompt === starterPromptEl.textContent && !emptyShelfEl.hidden) copyStatusEl.textContent = status;
});

modesEl.addEventListener('click', e => {
  const btn = e.target.closest('button[data-mode]');
  if (!btn || btn.disabled) return;
  state.mode = btn.dataset.mode;
  updateModesUI();
  publishState();
  savePrefs();
});

gridBtn.addEventListener('click', () => {
  if (!viewer || gridBtn.disabled) return;
  state.grid = viewer.toggleGrid();
  gridBtn.setAttribute('aria-pressed', String(state.grid));
  savePrefs();
});

homeBtn.addEventListener('click', () => {
  if (!viewer || homeBtn.disabled) return;
  viewer.reset();
});

qualityBtn.addEventListener('click', () => {
  state.detailsOpen = !state.detailsOpen;
  renderDetails();
});

versionsEl.addEventListener('change', () => {
  if (!state.current || state.current.kind !== 'project') return;
  const revs = state.groups.get(state.current.name) || [];
  const chosen = revs.find(r => r.revision === versionsEl.value);
  if (chosen) void selectItem({ kind: 'project', ...chosen });
});

chatBtn.addEventListener('click', () => {
  void sendToChat(state.current, { remix: false });
});

applyBtn.addEventListener('click', () => {
  const cur = state.current;
  if (!cur || state.busy) return;
  if (cur.kind === 'file') {
    if (cur.source) void exportProjectSource(cur);
    else void sendToChat(cur, { remix: true });
    return;
  }
  openImportDialog();
});

mineBtn.addEventListener('click', () => {
  state.tab = 'mine';
  void renderShelf();
  savePrefs();
});

demosBtn.addEventListener('click', () => {
  state.tab = 'demos';
  void renderShelf();
  savePrefs();
});

folderEl.addEventListener('input', () => {
  problemEl.textContent = '';
  updateDialogPreview();
});

overwriteEl.addEventListener('change', updateDialogPreview);

cancelBtn.addEventListener('click', () => { state.pendingSampleGen = null; dialogEl.open = false; });
dialogEl.addEventListener('omg-close', () => { state.pendingSampleGen = null; dialogEl.open = false; });
commitBtn.addEventListener('click', () => { void runCommit(); });

// Live refresh when agent generates or imports assets in chat
if (window.omg?.subscribe) {
  omg.subscribe(['job.finished', 'chat.finished'], ({ type, data }) => {
    if (type === 'job.finished' && !String(data?.entry || '').startsWith('ohmygame_plugin_sculta_')) return;
    const prevLatest = state.items[0]?.revision;
    void refreshList({ preserveSelection: true }).then(() => {
      const nextLatest = state.items[0];
      if (nextLatest && nextLatest.revision !== prevLatest) {
        state.tab = 'mine';
        void selectItem({ kind: 'project', ...nextLatest }, { silent: true });
      }
    });
  });
}

// Initial boot
async function boot() {
  void loadStatus();
  await refreshList({ preserveSelection: false });

  let saved = null;
  try {
    saved = await omg.store?.get(storeKey('prefs'));
  } catch {}

  if (saved && typeof saved === 'object') {
    if (saved.mode === 'solid' || saved.mode === 'wire' || saved.mode === 'quad') state.mode = saved.mode;
    if (typeof saved.grid === 'boolean' && viewer && saved.grid !== state.grid) {
      state.grid = viewer.toggleGrid();
      gridBtn.setAttribute('aria-pressed', String(state.grid));
    }
    if (typeof saved.folder === 'string' && saved.folder.trim()) state.defaultFolder = cleanFolder(saved.folder);
    if (saved.tab === 'mine' || saved.tab === 'demos') state.tab = saved.tab;
  }

  let initial = null;
  if (saved?.selected?.kind === 'project') {
    const found = state.items.find(i => i.name === saved.selected.name && i.revision === saved.selected.revision)
      || state.groups.get(saved.selected.name)?.[0];
    if (found) initial = { kind: 'project', ...found };
  } else if (saved?.selected?.kind === 'file') {
    const found = state.files.find(f => f.id === saved.selected.id || f.name === saved.selected.name);
    if (found) initial = { kind: 'file', ...found };
  } else if (saved?.selected?.kind === 'sample') {
    const found = samples.find(s => s.name === saved.selected.name);
    if (found) initial = { kind: 'sample', ...found };
  }

  if (!initial) {
    if (state.tab === 'mine' && state.items.length > 0) {
      initial = { kind: 'project', ...state.items[0] };
    } else if (state.tab === 'mine' && state.files.length > 0) {
      initial = { kind: 'file', ...state.files[0] };
    } else {
      initial = { kind: 'sample', ...samples[0] };
    }
  }

  await selectItem(initial, { silent: true });
}

void boot();
