import '../../../../shared/models/json.dart';
import '../../../../shared/models/named_ref.dart';

/// An Abasare (VIP Cars) driver as Police and Bars see them.
class AbasareDriver {
  const AbasareDriver({
    required this.id,
    required this.name,
    this.phone,
    this.nationalId,
    this.licence,
    this.photo,
    this.bar,
    required this.blocked,
    this.blockedUntil,
    this.blockReason,
    this.blockedByRole,
  });

  final int id;
  final String name;
  final String? phone;
  final String? nationalId;
  final String? licence;
  final String? photo;
  final NamedRef? bar;
  final bool blocked;
  final String? blockedUntil;
  final String? blockReason;
  final String? blockedByRole;

  factory AbasareDriver.fromJson(Map<String, dynamic> j) => AbasareDriver(
        id: asInt(j['id']),
        name: (j['name'] ?? 'Driver').toString(),
        phone: asStr(j['phone']),
        nationalId: asStr(j['national_id']),
        licence: asStr(j['driving_licence_number']),
        photo: asStr(j['profile_photo']),
        bar: NamedRef.fromJson(j['company']),
        blocked: j['work_status'] == 'blocked',
        blockedUntil: asStr(j['blocked_until']),
        blockReason: asStr(j['block_reason']),
        blockedByRole: asStr(j['blocked_by_role']),
      );
}

/// One block / unblock / transfer record.
class StatusLog {
  const StatusLog({
    required this.action,
    this.byRole,
    this.byName,
    this.reason,
    this.blockedUntil,
    this.from,
    this.to,
    required this.createdAt,
  });

  final String action;
  final String? byRole;
  final String? byName;
  final String? reason;
  final String? blockedUntil;
  final NamedRef? from;
  final NamedRef? to;
  final String createdAt;

  factory StatusLog.fromJson(Map<String, dynamic> j) => StatusLog(
        action: (j['action'] ?? '').toString(),
        byRole: asStr(j['by_role']),
        byName: asStr(j['by_name']),
        reason: asStr(j['reason']),
        blockedUntil: asStr(j['blocked_until']),
        from: NamedRef.fromJson(j['from_company']),
        to: NamedRef.fromJson(j['to_company']),
        createdAt: (j['created_at'] ?? '').toString(),
      );
}

class DriverDetail {
  const DriverDetail(this.driver, this.history);

  final AbasareDriver driver;
  final List<StatusLog> history;

  factory DriverDetail.fromJson(Map<String, dynamic> j) =>
      DriverDetail(AbasareDriver.fromJson(j), asList(j['history']).map(StatusLog.fromJson).toList());
}
