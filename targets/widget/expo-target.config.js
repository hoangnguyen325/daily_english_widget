/** @type {import('@bacons/apple-targets/build/config').ConfigFunction} */
module.exports = (config) => ({
  type: 'widget',
  name: 'DailyEnglishWidget',
  displayName: 'Daily English',
  bundleIdentifier: '.widget',
  deploymentTarget: '17.0',
  colors: {
    $accent: '#141413',
    $widgetBackground: '#F8F8F7',
  },
  entitlements: {
    'com.apple.security.application-groups':
      config.ios?.entitlements?.['com.apple.security.application-groups'] ?? [
        'group.com.dailyenglishwidget.app',
      ],
  },
});
