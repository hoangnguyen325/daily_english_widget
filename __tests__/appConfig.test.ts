import buildConfig, { IDENTIFIERS } from '../app.config';

describe('app.config native identifiers', () => {
  const config = buildConfig({ config: {} } as Parameters<typeof buildConfig>[0]);

  it('uses the agreed bundle identifier and URL scheme', () => {
    expect(config.ios?.bundleIdentifier).toBe(IDENTIFIERS.bundleIdentifier);
    expect(config.scheme).toBe(IDENTIFIERS.scheme);
  });

  it('declares the App Group entitlement used by the widget', () => {
    const groups = config.ios?.entitlements?.['com.apple.security.application-groups'];
    expect(groups).toEqual([IDENTIFIERS.appGroup]);
    expect(IDENTIFIERS.appGroup).toBe(`group.${IDENTIFIERS.bundleIdentifier}`);
  });

  it('nests the widget bundle identifier under the app bundle identifier', () => {
    expect(IDENTIFIERS.widgetBundleIdentifier.startsWith(`${IDENTIFIERS.bundleIdentifier}.`)).toBe(true);
  });

  it('registers required config plugins', () => {
    expect(config.plugins).toEqual(
      expect.arrayContaining(['expo-router', 'expo-sqlite', '@bacons/apple-targets']),
    );
  });

  it('exposes shared identifiers to JS through extra', () => {
    expect(config.extra).toMatchObject({
      appGroup: IDENTIFIERS.appGroup,
      widgetKind: IDENTIFIERS.widgetKind,
    });
  });
});
