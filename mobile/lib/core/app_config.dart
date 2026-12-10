class AppConfig {
  // Replace with your HTTPS API URL before release.
  static const apiBaseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'https://number-identity-api.sachril917.workers.dev',
  );
}
