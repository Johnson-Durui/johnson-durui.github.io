/// <reference types="vite/client" />

declare module 'virtual:flow-media-inventory' {
  export interface FlowInventoryEntry {
    mp4?: string;
    webm?: string;
    still?: string;
    bytes: number;
    updatedAt: number;
    files: string[];
  }

  export type FlowMediaInventoryMap = Partial<Record<string, FlowInventoryEntry>>;

  export const FLOW_MEDIA_INVENTORY: FlowMediaInventoryMap;
  export const FLOW_INVENTORY_SCANNED_AT: number;
  export default FLOW_MEDIA_INVENTORY;
}

declare module 'node:fs' {
  export interface Dirent {
    readonly name: string;
    isFile(): boolean;
    isDirectory(): boolean;
  }

  export interface Stats {
    readonly size: number;
    readonly mtimeMs: number;
    isFile(): boolean;
    isDirectory(): boolean;
  }

  export function existsSync(filePath: string): boolean;
  export function readdirSync(
    dirPath: string,
    options: { withFileTypes: true },
  ): Dirent[];
  export function statSync(filePath: string): Stats;

  const fsDefault: {
    existsSync: typeof existsSync;
    readdirSync: typeof readdirSync;
    statSync: typeof statSync;
  };
  export default fsDefault;
}

declare module 'node:path' {
  export function resolve(...segments: string[]): string;
  export function join(...segments: string[]): string;
  export function extname(filePath: string): string;
  export function basename(filePath: string, suffix?: string): string;

  const pathDefault: {
    resolve: typeof resolve;
    join: typeof join;
    extname: typeof extname;
    basename: typeof basename;
  };
  export default pathDefault;
}
