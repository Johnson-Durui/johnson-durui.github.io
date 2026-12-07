import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import FLOW_MEDIA_INVENTORY_INITIAL, {
  FLOW_INVENTORY_SCANNED_AT,
  type FlowMediaInventoryMap,
} from 'virtual:flow-media-inventory';
import {
  FLOW_SLOT_IDS,
  resolveFlowMedia,
  type FlowRuntimeOverride,
  type FlowRuntimeOverrideMap,
  type FlowSlotId,
  type ResolvedFlowMedia,
} from '../data/flowMedia';

export interface FlowAuditionResult {
  ok: boolean;
  error?: 'unsupported-file' | 'empty-file';
}

export interface FlowPreviewContextValue {
  inventory: FlowMediaInventoryMap;
  inventoryUpdatedAt: number;
  overrides: FlowRuntimeOverrideMap;
  drawerOpen: boolean;
  focusedSlotId: FlowSlotId | null;
  activeVideoCount: number;
  activeOverrideCount: number;
  openDrawer: (slotId?: FlowSlotId) => void;
  closeDrawer: () => void;
  toggleDrawer: () => void;
  setSlotAuditionFile: (slotId: FlowSlotId, file: File) => FlowAuditionResult;
  clearSlotAudition: (slotId: FlowSlotId) => void;
  clearAllAuditions: () => void;
  resolveSlot: (slotId: FlowSlotId) => ResolvedFlowMedia;
}

export interface FlowPreviewProviderProps {
  children: ReactNode;
}

interface FlowInventoryHmrPayload {
  inventory?: FlowMediaInventoryMap;
  scannedAt?: number;
}

const VIDEO_EXT_PATTERN = /\.(?:mp4|webm)$/i;
const IMAGE_EXT_PATTERN = /\.(?:jpg|jpeg|webp|png|avif)$/i;

export function isFlowPreviewQueryEnabled(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  try {
    const params = new URLSearchParams(window.location.search);
    return params.get('flow-preview') === '1';
  } catch {
    return false;
  }
}

function classifyAuditionFile(file: File): 'video' | 'image' | null {
  const mime = (file.type || '').toLowerCase();
  if (mime === 'video/mp4' || mime === 'video/webm') {
    return 'video';
  }
  if (mime.startsWith('image/')) {
    return 'image';
  }
  if (VIDEO_EXT_PATTERN.test(file.name)) {
    return 'video';
  }
  if (IMAGE_EXT_PATTERN.test(file.name)) {
    return 'image';
  }
  return null;
}

function revokeUrlSafely(url: string | undefined): void {
  if (!url || typeof URL === 'undefined' || typeof URL.revokeObjectURL !== 'function') {
    return;
  }
  try {
    URL.revokeObjectURL(url);
  } catch {
    /* Ignore already-revoked object URLs */
  }
}

const FALLBACK_CONTEXT_VALUE: FlowPreviewContextValue = {
  inventory: FLOW_MEDIA_INVENTORY_INITIAL,
  inventoryUpdatedAt: FLOW_INVENTORY_SCANNED_AT,
  overrides: {},
  drawerOpen: false,
  focusedSlotId: null,
  activeVideoCount: FLOW_SLOT_IDS.reduce((count, slotId) => {
    const resolved = resolveFlowMedia(slotId, undefined, FLOW_MEDIA_INVENTORY_INITIAL);
    return count + (resolved.hasVideo ? 1 : 0);
  }, 0),
  activeOverrideCount: 0,
  openDrawer: () => {},
  closeDrawer: () => {},
  toggleDrawer: () => {},
  setSlotAuditionFile: () => ({ ok: false, error: 'unsupported-file' }),
  clearSlotAudition: () => {},
  clearAllAuditions: () => {},
  resolveSlot: (slotId: FlowSlotId) =>
    resolveFlowMedia(slotId, undefined, FLOW_MEDIA_INVENTORY_INITIAL),
};

const FlowPreviewContext = createContext<FlowPreviewContextValue>(FALLBACK_CONTEXT_VALUE);

export function FlowPreviewProvider({ children }: FlowPreviewProviderProps) {
  const [inventory, setInventory] = useState<FlowMediaInventoryMap>(
    () => FLOW_MEDIA_INVENTORY_INITIAL,
  );
  const [inventoryUpdatedAt, setInventoryUpdatedAt] = useState<number>(
    () => FLOW_INVENTORY_SCANNED_AT,
  );
  const [overrides, setOverrides] = useState<FlowRuntimeOverrideMap>({});
  const [drawerOpen, setDrawerOpen] = useState<boolean>(() => isFlowPreviewQueryEnabled());
  const [focusedSlotId, setFocusedSlotId] = useState<FlowSlotId | null>(null);

  const overridesRef = useRef<FlowRuntimeOverrideMap>({});

  useEffect(() => {
    if (!import.meta.hot) {
      return undefined;
    }

    const handleInventoryUpdate = (payload: FlowInventoryHmrPayload) => {
      if (payload && payload.inventory) {
        setInventory(payload.inventory);
        setInventoryUpdatedAt(payload.scannedAt ?? Date.now());
      }
    };

    import.meta.hot.on('flow-media-inventory:update', handleInventoryUpdate);
    return () => {
      import.meta.hot?.off('flow-media-inventory:update', handleInventoryUpdate);
    };
  }, []);

  useEffect(() => {
    return () => {
      const activeOverrides = overridesRef.current;
      for (const slotId of FLOW_SLOT_IDS) {
        const entry = activeOverrides[slotId];
        if (entry) {
          revokeUrlSafely(entry.objectUrl);
        }
      }
      overridesRef.current = {};
    };
  }, []);

  const openDrawer = useCallback((slotId?: FlowSlotId) => {
    setFocusedSlotId(slotId ?? null);
    setDrawerOpen(true);
  }, []);

  const closeDrawer = useCallback(() => {
    setDrawerOpen(false);
  }, []);

  const toggleDrawer = useCallback(() => {
    setDrawerOpen((prev) => !prev);
  }, []);

  const setSlotAuditionFile = useCallback(
    (slotId: FlowSlotId, file: File): FlowAuditionResult => {
      if (!file || file.size <= 0) {
        return { ok: false, error: 'empty-file' };
      }

      const kind = classifyAuditionFile(file);
      if (!kind) {
        return { ok: false, error: 'unsupported-file' };
      }

      const objectUrl = URL.createObjectURL(file);
      const nextEntry: FlowRuntimeOverride = {
        kind,
        objectUrl,
        fileName: file.name,
        mimeType: file.type || (kind === 'video' ? 'video/mp4' : 'image/jpeg'),
        bytes: file.size,
        updatedAt: Date.now(),
      };

      const previousEntry = overridesRef.current[slotId];
      const nextMap: FlowRuntimeOverrideMap = {
        ...overridesRef.current,
        [slotId]: nextEntry,
      };
      overridesRef.current = nextMap;
      setOverrides(nextMap);

      if (previousEntry) {
        revokeUrlSafely(previousEntry.objectUrl);
      }

      return { ok: true };
    },
    [],
  );

  const clearSlotAudition = useCallback((slotId: FlowSlotId) => {
    const previousEntry = overridesRef.current[slotId];
    if (!previousEntry) {
      return;
    }

    const nextMap: FlowRuntimeOverrideMap = { ...overridesRef.current };
    delete nextMap[slotId];
    overridesRef.current = nextMap;
    setOverrides(nextMap);
    revokeUrlSafely(previousEntry.objectUrl);
  }, []);

  const clearAllAuditions = useCallback(() => {
    const previousMap = overridesRef.current;
    const keys = Object.keys(previousMap) as FlowSlotId[];
    if (keys.length === 0) {
      return;
    }

    overridesRef.current = {};
    setOverrides({});

    for (const key of keys) {
      revokeUrlSafely(previousMap[key]?.objectUrl);
    }
  }, []);

  const resolveSlot = useCallback(
    (slotId: FlowSlotId): ResolvedFlowMedia =>
      resolveFlowMedia(slotId, overrides, inventory),
    [inventory, overrides],
  );

  const { activeVideoCount, activeOverrideCount } = useMemo(() => {
    let videos = 0;
    let localOverrides = 0;
    for (const slotId of FLOW_SLOT_IDS) {
      const resolved = resolveFlowMedia(slotId, overrides, inventory);
      if (resolved.hasVideo) {
        videos += 1;
      }
      if (resolved.hasAuditionOverride) {
        localOverrides += 1;
      }
    }
    return { activeVideoCount: videos, activeOverrideCount: localOverrides };
  }, [inventory, overrides]);

  const contextValue = useMemo<FlowPreviewContextValue>(
    () => ({
      inventory,
      inventoryUpdatedAt,
      overrides,
      drawerOpen,
      focusedSlotId,
      activeVideoCount,
      activeOverrideCount,
      openDrawer,
      closeDrawer,
      toggleDrawer,
      setSlotAuditionFile,
      clearSlotAudition,
      clearAllAuditions,
      resolveSlot,
    }),
    [
      activeOverrideCount,
      activeVideoCount,
      clearAllAuditions,
      clearSlotAudition,
      closeDrawer,
      drawerOpen,
      focusedSlotId,
      inventory,
      inventoryUpdatedAt,
      openDrawer,
      overrides,
      resolveSlot,
      setSlotAuditionFile,
      toggleDrawer,
    ],
  );

  return (
    <FlowPreviewContext.Provider value={contextValue}>
      {children}
    </FlowPreviewContext.Provider>
  );
}

export function useFlowPreview(): FlowPreviewContextValue {
  return useContext(FlowPreviewContext);
}
