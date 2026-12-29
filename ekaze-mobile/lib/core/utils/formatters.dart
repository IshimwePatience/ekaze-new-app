import 'package:intl/intl.dart';

class Formatters {
  Formatters._();

  static String dateTime(String? iso) {
    if (iso == null) return '—';
    final d = DateTime.tryParse(iso)?.toLocal();
    return d == null ? '—' : DateFormat('MMM d, yyyy · HH:mm').format(d);
  }

  static String time(String? iso) {
    if (iso == null) return '—';
    final d = DateTime.tryParse(iso)?.toLocal();
    return d == null ? '—' : DateFormat('HH:mm').format(d);
  }

  static String duration(int? minutes) {
    if (minutes == null) return '—';
    if (minutes < 60) return '$minutes min';
    return '${minutes ~/ 60} h ${minutes % 60} min';
  }

  /// "Until lifted" when a block has no end date
  static String blockUntil(String? iso) => iso == null ? 'Until lifted' : dateTime(iso);

  static String byRole(String? role) => switch (role) {
        'police' => 'Police',
        'company' => 'Bar',
        'admin' => 'System admin',
        _ => '—',
      };
}
