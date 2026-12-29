import '../../../shared/models/json.dart';

/// Which part of the app a signed-in person uses.
enum AppRole { driver, bar, police, policeAdmin, unsupported }

class AppUser {
  const AppUser({
    required this.id,
    required this.name,
    required this.role,
    required this.rawRole,
    this.phone,
    this.email,
    this.mustChangePassword = false,
    this.companyName,
    this.unsupportedReason,
    this.photo,
  });

  final int id;
  final String name;
  final String? phone;
  final String? email;
  final AppRole role;
  final String rawRole;
  final bool mustChangePassword;
  final String? companyName;
  final String? unsupportedReason;
  final String? photo;

  bool get isPolice => role == AppRole.police || role == AppRole.policeAdmin;

  String get roleLabel => switch (role) {
        AppRole.driver => 'Umusare (VIP driver)',
        AppRole.bar => 'Bar manager',
        AppRole.police => 'Police',
        AppRole.policeAdmin => 'Police admin',
        AppRole.unsupported => rawRole,
      };

  /// Works with both the login payload and /auth/me.
  factory AppUser.fromJson(Map<String, dynamic> j) {
    final rawRole = (j['role'] ?? '').toString().toLowerCase();
    final worker = j['worker'] is Map ? Map<String, dynamic>.from(j['worker'] as Map) : const <String, dynamic>{};
    final company = j['company'] is Map ? Map<String, dynamic>.from(j['company'] as Map) : const <String, dynamic>{};
    final police = j['policeProfile'] is Map ? Map<String, dynamic>.from(j['policeProfile'] as Map) : const <String, dynamic>{};

    AppRole role;
    String? reason;
    switch (rawRole) {
      case 'worker':
        final isVip = worker['driver_category'] == 'vip_cars';
        role = isVip ? AppRole.driver : AppRole.unsupported;
        if (!isVip) reason = 'This app is for Abasare (VIP Cars) drivers. Heavy truck drivers use the Ekaze website.';
      case 'company':
        final isVip = (company['company_category'] ?? j['company_category']) == 'vip_cars';
        role = isVip ? AppRole.bar : AppRole.unsupported;
        if (!isVip) reason = 'This app is for VIP Cars Bars. Heavy truck companies use the Ekaze website.';
      case 'police':
        role = police['is_station_admin'] == true ? AppRole.policeAdmin : AppRole.police;
      default:
        role = AppRole.unsupported;
        reason = 'This app is for Abasare drivers, Bars and Police. Please use the Ekaze website.';
    }

    final name = (j['name'] ?? '').toString().replaceAll(RegExp(r'\s*\(Worker\)\s*', caseSensitive: false), '').trim();
    return AppUser(
      photo: _photo(j['profile_photo']),
      id: asInt(j['id']), // the server sends big ids as text
      name: name.isEmpty ? 'Ekaze user' : name,
      phone: j['phone']?.toString(),
      email: j['email']?.toString(),
      role: role,
      rawRole: rawRole,
      mustChangePassword: j['must_change_password'] == true,
      companyName: (company['company_name'] ?? asMap(worker['company'])['company_name'])?.toString(),
      unsupportedReason: reason,
    );
  }

  static String? _photo(Object? v) {
    final p = v?.toString() ?? '';
    // very long data: URLs are not real files
    if (p.isEmpty || p.startsWith('data:')) return null;
    return p;
  }
}
