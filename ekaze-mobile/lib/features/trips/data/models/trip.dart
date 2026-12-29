import '../../../../shared/models/json.dart';
import '../../../../shared/models/named_ref.dart';

/// A trip recorded by an Abasare driver.
class Trip {
  const Trip({
    required this.id,
    required this.active,
    required this.plate,
    this.platePhoto,
    required this.clientPhone,
    this.code,
    required this.startedAt,
    this.finishedAt,
    this.durationMinutes,
    this.driverName,
    this.driverPhone,
    this.bar,
  });

  final int id;
  final bool active;
  final String plate;
  final String? platePhoto;
  final String clientPhone;
  final String? code;
  final String startedAt;
  final String? finishedAt;
  final int? durationMinutes;
  final String? driverName;
  final String? driverPhone;
  final NamedRef? bar;

  factory Trip.fromJson(Map<String, dynamic> j) {
    final d = asMap(j['driver']);
    return Trip(
      id: asInt(j['id']),
      active: j['status'] == 'active',
      plate: (j['plate_number'] ?? '').toString(),
      platePhoto: asStr(j['plate_photo']),
      clientPhone: (j['client_phone'] ?? '').toString(),
      code: asStr(j['client_otp']),
      startedAt: (j['started_at'] ?? '').toString(),
      finishedAt: asStr(j['finished_at']),
      durationMinutes: j['duration_minutes'] == null ? null : asInt(j['duration_minutes']),
      driverName: asStr(d['name']),
      driverPhone: asStr(d['phone']),
      bar: NamedRef.fromJson(j['company']),
    );
  }
}

/// What a driver sees on the home screen.
class DriverHome {
  const DriverHome({
    required this.name,
    this.bar,
    required this.blocked,
    this.blockedUntil,
    this.blockReason,
    this.blockedByRole,
    this.activeTrip,
    required this.counts,
  });

  final String name;
  final NamedRef? bar;
  final bool blocked;
  final String? blockedUntil;
  final String? blockReason;
  final String? blockedByRole;
  final Trip? activeTrip;
  final Map<String, int> counts;

  factory DriverHome.fromJson(Map<String, dynamic> j) {
    final d = asMap(j['driver']);
    return DriverHome(
      name: (d['name'] ?? '').toString(),
      bar: NamedRef.fromJson(d['company']),
      blocked: j['work_status'] == 'blocked',
      blockedUntil: asStr(j['blocked_until']),
      blockReason: asStr(j['block_reason']),
      blockedByRole: asStr(j['blocked_by_role']),
      activeTrip: j['active_trip'] is Map ? Trip.fromJson(asMap(j['active_trip'])) : null,
      counts: {for (final e in asMap(j['trip_counts']).entries) e.key: asInt(e.value)},
    );
  }
}
