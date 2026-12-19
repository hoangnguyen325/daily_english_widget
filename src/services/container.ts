import { getDatabase, setDatabaseForTesting, type DatabaseAdapter } from '@/data/db';
import { DailySetRepository } from '@/data/repositories/dailySetRepository';
import { ProgressRepository } from '@/data/repositories/progressRepository';
import { SettingsRepository } from '@/data/repositories/settingsRepository';
import { WordRepository } from '@/data/repositories/wordRepository';
import { DailySetService } from '@/services/dailySetService';
import { ProgressService } from '@/services/progressService';

export interface AppServices {
  db: DatabaseAdapter;
  wordRepo: WordRepository;
  progressRepo: ProgressRepository;
  dailySetRepo: DailySetRepository;
  settingsRepo: SettingsRepository;
  dailySetService: DailySetService;
  progressService: ProgressService;
}

export type DataMutationListener = () => void | Promise<void>;

const mutationListeners = new Set<DataMutationListener>();
let servicesPromise: Promise<AppServices> | null = null;

function createServicesFromAdapter(db: DatabaseAdapter): AppServices {
  const wordRepo = new WordRepository(db);
  const progressRepo = new ProgressRepository(db);
  const dailySetRepo = new DailySetRepository(db);
  const settingsRepo = new SettingsRepository(db);
  const dailySetService = new DailySetService(wordRepo, dailySetRepo);
  const progressService = new ProgressService(progressRepo, dailySetRepo);

  return {
    db,
    wordRepo,
    progressRepo,
    dailySetRepo,
    settingsRepo,
    dailySetService,
    progressService,
  };
}

export function getServices(): Promise<AppServices> {
  if (!servicesPromise) {
    servicesPromise = getDatabase()
      .then((db) => createServicesFromAdapter(db))
      .catch((error: unknown) => {
        servicesPromise = null;
        throw error;
      });
  }
  return servicesPromise;
}

/**
 * Registers a listener notified whenever persisted learning data or settings change.
 * Phase 4 attaches `WidgetSyncService` here without coupling stores to native APIs.
 */
export function onDataMutated(listener: DataMutationListener): () => void {
  mutationListeners.add(listener);
  return () => {
    mutationListeners.delete(listener);
  };
}

export async function notifyDataMutated(): Promise<void> {
  for (const listener of mutationListeners) {
    await listener();
  }
}

/** Resets cached repositories/services and optionally injects an in-memory database. */
export async function resetServicesForTesting(
  db: DatabaseAdapter | null = null,
): Promise<AppServices | void> {
  servicesPromise = null;
  setDatabaseForTesting(db);
  if (db) {
    const services = await getServices();
    return services;
  }
  return undefined;
}
