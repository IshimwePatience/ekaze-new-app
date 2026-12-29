/// App-wide configuration. Override the server with:
/// flutter run --dart-define=API_BASE_URL=http://10.0.2.2:5000/api/v1
class AppConfig {
  AppConfig._();

  static const String apiBaseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'https://ekaze.benofinance.rw/api/v1',
  );

  /// Photos are served by the same server under /uploads
  static String get serverOrigin => apiBaseUrl.replaceFirst(RegExp(r'/api/v\d+/?$'), '');

  static String? mediaUrl(String? path) {
    if (path == null || path.isEmpty) return null;
    if (path.startsWith('http')) return path;
    return '$serverOrigin$path';
  }

  static const Duration requestTimeout = Duration(seconds: 30);
}
