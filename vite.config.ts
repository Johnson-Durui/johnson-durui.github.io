import fs, { type Dirent, type Stats } from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const VIRTUAL_FLOW_INVENTORY_ID = 'virtual:flow-media-inventory';
const RESOLVED_VIRTUAL_FLOW_INVENTORY_ID = '\0virtual:flow-media-inventory';

const VALID_FLOW_SLOT_IDS = new Set<string>([
  'hero-quantum-core',
  'flagship-companion-space',
  'flagship-apex-cluster',
  'flagship-law-atlas',
  'quantum-vista-sim',
  'quantum-pqc-shield',
  'agent-lagrange-field',
  'method-studio-reel',
]);

const STILL_EXT_PRIORITY: Record<string, number> = {
  '.avif': 5,
  '.webp': 4,
  '.jpg': 3,
  '.jpeg': 2,
  '.png': 1,
};

interface ScannedFlowEntry {
  mp4?: string;
  webm?: string;
  still?: string;
  bytes: number;
  updatedAt: number;
  files: string[];
}

function scanFlowMediaInventory(flowDir: string): Record<string, ScannedFlowEntry> {
  if (!fs.existsSync(flowDir)) {
    return {};
  }

  let dirEntries: Dirent[];
  try {
    dirEntries = fs.readdirSync(flowDir, { withFileTypes: true });
  } catch {
    return {};
  }

  const sorted = [...dirEntries].sort((a, b) => a.name.localeCompare(b.name));
  const inventory: Record<string, ScannedFlowEntry> = {};
  const stillRankBySlot: Record<string, number> = {};

  for (const entry of sorted) {
    if (!entry.isFile()) {
      continue;
    }

    const ext = path.extname(entry.name).toLowerCase();
    const slotId = path.basename(entry.name, path.extname(entry.name));

    if (!VALID_FLOW_SLOT_IDS.has(slotId)) {
      continue;
    }

    const isMp4 = ext === '.mp4';
    const isWebm = ext === '.webm';
    const stillPriority = STILL_EXT_PRIORITY[ext] ?? 0;

    if (!isMp4 && !isWebm && stillPriority === 0) {
      continue;
    }

    const fullPath = path.join(flowDir, entry.name);
    let stats: Stats;
    try {
      stats = fs.statSync(fullPath);
    } catch {
      continue;
    }

    if (!stats.isFile() || stats.size <= 0) {
      continue;
    }

    const relativeUrl = `./media/flow/${entry.name}`;
    const mtimeMs = Math.round(stats.mtimeMs);
    const current = inventory[slotId] ?? {
      bytes: 0,
      updatedAt: 0,
      files: [],
    };

    if (isMp4) {
      current.mp4 = relativeUrl;
    } else if (isWebm) {
      current.webm = relativeUrl;
    } else if (stillPriority > (stillRankBySlot[slotId] ?? 0)) {
      current.still = relativeUrl;
      stillRankBySlot[slotId] = stillPriority;
    }

    current.bytes += stats.size;
    current.updatedAt = Math.max(current.updatedAt, mtimeMs);
    current.files.push(entry.name);
    inventory[slotId] = current;
  }

  return inventory;
}

function normalizeSlash(input: string): string {
  return input.replace(/\\/g, '/').toLowerCase();
}

function flowMediaInventoryPlugin(): Plugin {
  let rootDir = '';

  const getFlowDir = (): string => path.resolve(rootDir, 'public', 'media', 'flow');

  return {
    name: 'flow-media-inventory',
    configResolved(config) {
      rootDir = config.root;
    },
    resolveId(id) {
      if (id === VIRTUAL_FLOW_INVENTORY_ID) {
        return RESOLVED_VIRTUAL_FLOW_INVENTORY_ID;
      }
      return undefined;
    },
    load(id) {
      if (id !== RESOLVED_VIRTUAL_FLOW_INVENTORY_ID) {
        return undefined;
      }
      const inventory = scanFlowMediaInventory(getFlowDir());
      const scannedAt = Date.now();
      return [
        `export const FLOW_MEDIA_INVENTORY = ${JSON.stringify(inventory, null, 2)};`,
        `export const FLOW_INVENTORY_SCANNED_AT = ${scannedAt};`,
        'export default FLOW_MEDIA_INVENTORY;',
      ].join('\n');
    },
    configureServer(server) {
      const mediaDir = path.resolve(rootDir, 'public', 'media');
      const flowDir = getFlowDir();
      const normalizedFlowDir = normalizeSlash(flowDir);

      server.watcher.add(mediaDir);
      server.watcher.add(flowDir);

      let debounceTimer: ReturnType<typeof setTimeout> | null = null;

      const broadcastUpdate = () => {
        const mod = server.moduleGraph.getModuleById(RESOLVED_VIRTUAL_FLOW_INVENTORY_ID);
        if (mod) {
          server.moduleGraph.invalidateModule(mod);
        }
        const nextInventory = scanFlowMediaInventory(flowDir);
        server.ws.send({
          type: 'custom',
          event: 'flow-media-inventory:update',
          data: {
            inventory: nextInventory,
            scannedAt: Date.now(),
          },
        });
      };

      const handleWatcherEvent = (changedPath: string) => {
        const normalized = normalizeSlash(changedPath);
        if (
          normalized !== normalizedFlowDir &&
          !normalized.startsWith(`${normalizedFlowDir}/`)
        ) {
          return;
        }
        if (debounceTimer !== null) {
          clearTimeout(debounceTimer);
        }
        debounceTimer = setTimeout(() => {
          debounceTimer = null;
          broadcastUpdate();
        }, 160);
      };

      server.watcher.on('add', handleWatcherEvent);
      server.watcher.on('change', handleWatcherEvent);
      server.watcher.on('unlink', handleWatcherEvent);
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), flowMediaInventoryPlugin()],
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
  preview: {
    host: '127.0.0.1',
    port: 4173,
  },
  build: {
    target: 'es2022',
    sourcemap: false,
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three') || id.includes('node_modules\\three')) {
            return 'vendor-three';
          }
          if (
            id.includes('node_modules/react') ||
            id.includes('node_modules\\react') ||
            id.includes('node_modules/scheduler') ||
            id.includes('node_modules\\scheduler')
          ) {
            return 'vendor-react';
          }
          return undefined;
        },
      },
    },
  },
});
