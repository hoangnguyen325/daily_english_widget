import { initializeDatabase } from '@/data/db';
import { resetServicesForTesting, type AppServices } from '@/services/container';
import { appIdentifiers } from '@/shared/appIdentifiers';
import {
  WIDGET_MAX_PAYLOAD_BYTES,
  WIDGET_SCHEMA_VERSION,
  WIDGET_STORAGE_KEY,
  WIDGET_UPCOMING_BUFFER_DAYS,
  isValidWidgetSnapshot,
} from '@/shared/widgetContract';
import type { WidgetStorageBridge } from '@/shared/widgetStorageBridge';
import {
  attachWidgetSyncListener,
  buildWidgetSnapshot,
  getWidgetSyncStatus,
  resetWidgetSyncForTesting,
  syncWidgetSnapshot,
} from '@/shared/widgetSyncService';
import {
  bootstrapApp,
  toggleWordFavorite,
  toggleWordLearned,
} from '@/store/learningActions';
import { useDailySetStore } from '@/store/useDailySetStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import { useVocabularyStore } from '@/store/useVocabularyStore';

import { createInMemoryDatabase, type InMemorySqliteHandle } from './helpers/inMemorySqlite';

jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: jest.fn(),
}));

function createMockBridge(available = true) {
  const storage = new Map<string, string>();
  const reloadCalls: string[] = [];
  const bridge: WidgetStorageBridge = {
    isAvailable: () => available,
    setString: jest.fn((appGroup: string, key: string, value: string) => {
      storage.set(`${appGroup}::${key}`, value);
    }),
    getString: jest.fn((appGroup: string, key: string) => {
      return storage.get(`${appGroup}::${key}`) ?? null;
    }),
    reloadWidget: jest.fn((widgetKind: string) => {
      reloadCalls.push(widgetKind);
    }),
  };
  return { bridge, storage, reloadCalls };
}

describe('widget snapshot contract and sync service', () => {
  let handle: InMemorySqliteHandle;
  let services: AppServices;

  beforeEach(async () => {
    handle = createInMemoryDatabase();
    await initializeDatabase(handle.adapter);
    services = (await resetServicesForTesting(handle.adapter)) as AppServices;
    resetWidgetSyncForTesting();
    useVocabularyStore.getState().reset();
    useDailySetStore.getState().reset();
    useSettingsStore.getState().reset();
  });

  afterEach(async () => {
    resetWidgetSyncForTesting();
    await resetServicesForTesting(null);
    handle.close();
  });

  it('builds a valid v1 payload with 5 today words and 3 non-overlapping buffer days', async () => {
    const today = '2026-12-19';
    const snapshot = await buildWidgetSnapshot(services, today);

    expect(isValidWidgetSnapshot(snapshot)).toBe(true);
    expect(snapshot.schemaVersion).toBe(WIDGET_SCHEMA_VERSION);
    expect(snapshot.activeDate).toBe(today);
    expect(snapshot.rotationIntervalHours).toBe(3);
    expect(snapshot.dailySet).toHaveLength(5);
    expect(snapshot.upcomingSets).toHaveLength(WIDGET_UPCOMING_BUFFER_DAYS);
    expect(snapshot.stats).toEqual({
      learnedCount: 0,
      totalCount: 500,
      todayLearnedCount: 0,
      todayTotalCount: 5,
      streakDays: 0,
    });

    const seenIds = new Set(snapshot.dailySet.map((word) => word.id));
    for (const day of snapshot.upcomingSets) {
      expect(day.words).toHaveLength(5);
      for (const word of day.words) {
        expect(seenIds.has(word.id)).toBe(false);
        seenIds.add(word.id);
      }
    }
  });

  it('writes compact JSON into App Groups storage and triggers WidgetKit reload when available', async () => {
    const { bridge, storage, reloadCalls } = createMockBridge(true);
    const result = await syncWidgetSnapshot({
      date: '2026-12-19',
      services,
      bridge,
    });

    expect(result.syncedToNative).toBe(true);
    expect(result.byteLength).toBeGreaterThan(0);
    expect(result.byteLength).toBeLessThan(WIDGET_MAX_PAYLOAD_BYTES);
    expect(reloadCalls).toEqual([appIdentifiers.widgetKind]);

    const raw = storage.get(`${appIdentifiers.appGroup}::${WIDGET_STORAGE_KEY}`);
    expect(raw).toBeDefined();
    const parsed = JSON.parse(raw!) as unknown;
    expect(isValidWidgetSnapshot(parsed)).toBe(true);

    const status = getWidgetSyncStatus();
    expect(status.syncedToNative).toBe(true);
    expect(status.byteLength).toBe(result.byteLength);
    expect(status.lastPayload?.dailySet).toHaveLength(5);
  });

  it('safely degrades when native ExtensionStorage bridge is unavailable', async () => {
    const { bridge, reloadCalls } = createMockBridge(false);
    const result = await syncWidgetSnapshot({
      date: '2026-12-19',
      services,
      bridge,
    });

    expect(result.syncedToNative).toBe(false);
    expect(bridge.setString).not.toHaveBeenCalled();
    expect(reloadCalls).toEqual([]);
    expect(getWidgetSyncStatus().lastPayload?.dailySet).toHaveLength(5);
  });

  it('automatically syncs on learned, favorite, swap, and settings mutations', async () => {
    const { bridge, reloadCalls } = createMockBridge(true);
    const today = '2026-12-19';

    const detach = attachWidgetSyncListener(bridge);
    await bootstrapApp(today);
    const initialReloads = reloadCalls.length;
    expect(initialReloads).toBe(1);

    const firstWordId = useDailySetStore.getState().dailySet!.words[0].id;

    await toggleWordLearned(firstWordId, today);
    expect(reloadCalls.length).toBe(2);
    expect(getWidgetSyncStatus().lastPayload?.stats.learnedCount).toBe(1);

    await toggleWordFavorite(firstWordId, today);
    expect(reloadCalls.length).toBe(3);

    await useSettingsStore.getState().updateSettings({ widgetRotationHours: 6 });
    expect(reloadCalls.length).toBe(4);
    expect(getWidgetSyncStatus().lastPayload?.rotationIntervalHours).toBe(6);

    await useDailySetStore.getState().swapWord(firstWordId, today);
    expect(reloadCalls.length).toBe(5);

    detach();
  });
});
