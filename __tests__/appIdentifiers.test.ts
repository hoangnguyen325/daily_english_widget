import { appIdentifiers } from '@/shared/appIdentifiers';
import { IDENTIFIERS } from '../app.config';

describe('runtime app identifiers', () => {
  it('match the native identifiers declared in app.config.ts', () => {
    expect(appIdentifiers.appGroup).toBe(IDENTIFIERS.appGroup);
    expect(appIdentifiers.widgetKind).toBe(IDENTIFIERS.widgetKind);
  });
});
