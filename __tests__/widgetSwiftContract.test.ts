import fs from 'node:fs';
import path from 'node:path';

import {
  WIDGET_SCHEMA_VERSION,
  WIDGET_STORAGE_KEY,
} from '@/shared/widgetContract';
import { IDENTIFIERS } from '../app.config';

const ROOT = path.resolve(__dirname, '..');

function readProjectFile(relativePath: string): string {
  return fs.readFileSync(path.join(ROOT, relativePath), 'utf8');
}

describe('Swift WidgetKit contract parity', () => {
  const sharedModels = readProjectFile('targets/widget/SharedModels.swift');
  const provider = readProjectFile('targets/widget/DailyEnglishProvider.swift');
  const widgetEntry = readProjectFile('targets/widget/DailyEnglishWidget.swift');
  const targetConfig = readProjectFile('targets/widget/expo-target.config.js');

  it('uses the exact same App Group, storage key, widget kind, schema version, and scheme', () => {
    expect(sharedModels).toContain(`static let appGroup = "${IDENTIFIERS.appGroup}"`);
    expect(sharedModels).toContain(`static let storageKey = "${WIDGET_STORAGE_KEY}"`);
    expect(sharedModels).toContain(`static let widgetKind = "${IDENTIFIERS.widgetKind}"`);
    expect(sharedModels).toContain(`static let schemaVersion = ${WIDGET_SCHEMA_VERSION}`);
    expect(sharedModels).toContain(`static let urlScheme = "${IDENTIFIERS.scheme}"`);
    expect(targetConfig).toContain(IDENTIFIERS.appGroup);
    expect(targetConfig).toContain("bundleIdentifier: '.widget'");
  });

  it('declares every JSON field expected by WidgetSnapshotPayload', () => {
    const requiredFields = [
      'schemaVersion',
      'generatedAt',
      'activeDate',
      'rotationIntervalHours',
      'dailySet',
      'upcomingSets',
      'stats',
      'id',
      'word',
      'phonetic',
      'partOfSpeech',
      'meaningVi',
      'exampleEn',
      'topic',
      'topicLabelEn',
      'isLearned',
      'isFavorite',
      'learnedCount',
      'totalCount',
      'todayLearnedCount',
      'todayTotalCount',
      'streakDays',
    ];
    for (const field of requiredFields) {
      expect(sharedModels).toContain(`let ${field}:`);
    }
  });

  it('implements TimelineProvider, WidgetBundle, and all 3 widget sizes', () => {
    expect(provider).toContain(': TimelineProvider');
    expect(provider).toContain('func getTimeline(');
    expect(provider).toContain('.after(refreshDate)');
    expect(widgetEntry).toContain('@main');
    expect(widgetEntry).toContain(': WidgetBundle');
    expect(widgetEntry).toContain('.systemSmall');
    expect(widgetEntry).toContain('.systemMedium');
    expect(widgetEntry).toContain('.systemLarge');
  });
});
