import { Platform } from 'react-native';

export interface WidgetStorageBridge {
  isAvailable: () => boolean;
  setString: (appGroup: string, key: string, value: string) => void;
  getString: (appGroup: string, key: string) => string | null;
  reloadWidget: (widgetKind: string) => void;
}

type ExpoGlobalWithModules = {
  expo?: {
    modules?: {
      ExtensionStorage?: unknown;
    };
  };
};

type ExtensionStorageClass = {
  new (appGroup: string): {
    set(key: string, value?: string): void;
    get(key: string): string | null;
  };
  reloadWidget(name?: string): void;
};

function hasNativeExtensionStorage(): boolean {
  if (Platform.OS !== 'ios') {
    return false;
  }
  const expoGlobal = (globalThis as ExpoGlobalWithModules).expo;
  return expoGlobal?.modules?.ExtensionStorage != null;
}

function loadExtensionStorageClass(): ExtensionStorageClass | null {
  if (!hasNativeExtensionStorage()) {
    return null;
  }
  try {
    // Lazy-load so non-iOS runtimes, Expo Go, and Jest never evaluate missing globals.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('@bacons/apple-targets') as { ExtensionStorage?: ExtensionStorageClass };
    return mod.ExtensionStorage ?? null;
  } catch {
    return null;
  }
}

/**
 * Native App Groups bridge backed by `@bacons/apple-targets` (`ExtensionStorage`).
 * Safely no-ops on Android, Web, Expo Go, and Jest where the native module is absent.
 */
export function createNativeWidgetStorageBridge(): WidgetStorageBridge {
  return {
    isAvailable: () => loadExtensionStorageClass() !== null,

    setString: (appGroup, key, value) => {
      const StorageClass = loadExtensionStorageClass();
      if (!StorageClass) {
        return;
      }
      new StorageClass(appGroup).set(key, value);
    },

    getString: (appGroup, key) => {
      const StorageClass = loadExtensionStorageClass();
      if (!StorageClass) {
        return null;
      }
      return new StorageClass(appGroup).get(key);
    },

    reloadWidget: (widgetKind) => {
      const StorageClass = loadExtensionStorageClass();
      if (!StorageClass) {
        return;
      }
      StorageClass.reloadWidget(widgetKind);
    },
  };
}
