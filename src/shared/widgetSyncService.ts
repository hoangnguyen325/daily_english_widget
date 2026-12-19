import { getServices, onDataMutated, type AppServices } from '@/services/container';
import { appIdentifiers } from '@/shared/appIdentifiers';
import {
  WIDGET_MAX_PAYLOAD_BYTES,
  WIDGET_SCHEMA_VERSION,
  WIDGET_STORAGE_KEY,
  WIDGET_UPCOMING_BUFFER_DAYS,
  toWidgetWordItem,
  type WidgetSnapshotPayload,
} from '@/shared/widgetContract';
import {
  createNativeWidgetStorageBridge,
  type WidgetStorageBridge,
} from '@/shared/widgetStorageBridge';
import { formatLocalDate, nowIsoString } from '@/utils/date';

export interface WidgetSyncStatus {
  lastSyncedAt: string | null;
  syncedToNative: boolean;
  byteLength: number;
  lastPayload: WidgetSnapshotPayload | null;
}

export interface WidgetSyncResult {
  payload: WidgetSnapshotPayload;
  syncedToNative: boolean;
  byteLength: number;
  syncedAt: string;
}

export interface SyncWidgetOptions {
  date?: string;
  services?: AppServices;
  bridge?: WidgetStorageBridge;
}

const defaultBridge = createNativeWidgetStorageBridge();

let currentStatus: WidgetSyncStatus = {
  lastSyncedAt: null,
  syncedToNative: false,
  byteLength: 0,
  lastPayload: null,
};

let detachListener: (() => void) | null = null;
let attachedBridge: WidgetStorageBridge | null = null;

/** Computes UTF-8 byte length safely across Hermes, JSC, Web, and Node runtimes. */
function measureUtf8Bytes(input: string): number {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(input).length;
  }
  let bytes = 0;
  for (let i = 0; i < input.length; i += 1) {
    const code = input.charCodeAt(i);
    if (code <= 0x7f) {
      bytes += 1;
    } else if (code <= 0x7ff) {
      bytes += 2;
    } else if (code >= 0xd800 && code <= 0xdbff) {
      bytes += 4;
      i += 1;
    } else {
      bytes += 3;
    }
  }
  return bytes;
}

export async function buildWidgetSnapshot(
  services: AppServices,
  date: string = formatLocalDate(),
): Promise<WidgetSnapshotPayload> {
  // Persist today's set before previewing upcoming days so the buffer never overlaps today.
  const dailySet = await services.dailySetService.getOrCreateDailySet(date);
  const [upcoming, progress, settings] = await Promise.all([
    services.dailySetService.previewUpcomingSets(date, WIDGET_UPCOMING_BUFFER_DAYS),
    services.progressService.getOverallProgress(date),
    services.settingsRepo.getSettings(),
  ]);

  return {
    schemaVersion: WIDGET_SCHEMA_VERSION,
    generatedAt: nowIsoString(),
    activeDate: date,
    rotationIntervalHours: settings.widgetRotationHours,
    dailySet: dailySet.words.map(toWidgetWordItem),
    upcomingSets: upcoming.map((day) => ({
      date: day.date,
      words: day.words.map(toWidgetWordItem),
    })),
    stats: {
      learnedCount: progress.learnedWords,
      totalCount: progress.totalWords,
      todayLearnedCount: dailySet.learnedCount,
      todayTotalCount: dailySet.totalCount,
      streakDays: progress.currentStreakDays,
    },
  };
}

export async function syncWidgetSnapshot(
  options: SyncWidgetOptions = {},
): Promise<WidgetSyncResult> {
  const date = options.date ?? formatLocalDate();
  const services = options.services ?? (await getServices());
  const bridge = options.bridge ?? attachedBridge ?? defaultBridge;

  const payload = await buildWidgetSnapshot(services, date);
  const serialized = JSON.stringify(payload);
  const byteLength = measureUtf8Bytes(serialized);

  if (byteLength > WIDGET_MAX_PAYLOAD_BYTES) {
    console.warn(
      `[widgetSync] Snapshot size (${byteLength} B) exceeds target limit (${WIDGET_MAX_PAYLOAD_BYTES} B).`,
    );
  }

  let syncedToNative = false;
  if (bridge.isAvailable()) {
    bridge.setString(appIdentifiers.appGroup, WIDGET_STORAGE_KEY, serialized);
    bridge.reloadWidget(appIdentifiers.widgetKind);
    syncedToNative = true;
  }

  const syncedAt = payload.generatedAt;
  currentStatus = {
    lastSyncedAt: syncedAt,
    syncedToNative,
    byteLength,
    lastPayload: payload,
  };

  return {
    payload,
    syncedToNative,
    byteLength,
    syncedAt,
  };
}

export function getWidgetSyncStatus(): WidgetSyncStatus {
  return currentStatus;
}

/**
 * Idempotently subscribes to `onDataMutated` so any learned, favorite, daily-set,
 * or settings update refreshes the App Groups snapshot and WidgetKit timeline.
 */
export function attachWidgetSyncListener(
  bridge?: WidgetStorageBridge,
): () => void {
  if (detachListener) {
    if (!bridge || attachedBridge === bridge) {
      return detachListener;
    }
    detachListener();
  }

  const targetBridge = bridge ?? defaultBridge;
  attachedBridge = targetBridge;
  const unsubscribe = onDataMutated(async () => {
    try {
      await syncWidgetSnapshot({ bridge: targetBridge });
    } catch (error: unknown) {
      console.warn('[widgetSync] Failed to sync widget snapshot:', error);
    }
  });

  detachListener = () => {
    unsubscribe();
    detachListener = null;
    attachedBridge = null;
  };

  return detachListener;
}

export function resetWidgetSyncForTesting(): void {
  if (detachListener) {
    detachListener();
  }
  currentStatus = {
    lastSyncedAt: null,
    syncedToNative: false,
    byteLength: 0,
    lastPayload: null,
  };
}
