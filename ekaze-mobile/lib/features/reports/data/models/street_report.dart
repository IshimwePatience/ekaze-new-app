import '../../../../shared/models/json.dart';

/// A car reported by Police on the street.
class StreetReport {
  const StreetReport({
    required this.id,
    this.plate,
    this.photo,
    this.note,
    this.location,
    this.lat,
    this.lng,
    this.reportedBy,
    this.driverName,
    this.driverBar,
    this.driverBlocked,
    required this.createdAt,
  });

  final int id;
  final String? plate;
  final String? photo;
  final String? note;
  final String? location;
  final double? lat;
  final double? lng;
  final String? reportedBy;
  final String? driverName;
  final String? driverBar;
  final bool? driverBlocked;
  final String createdAt;

  factory StreetReport.fromJson(Map<String, dynamic> j) {
    final c = asMap(j['coordinates']);
    final d = j['driver'] is Map ? asMap(j['driver']) : null;
    return StreetReport(
      id: asInt(j['id']),
      plate: asStr(j['plate_number']),
      photo: asStr(j['photo']),
      note: asStr(j['note']),
      location: asStr(j['location']),
      lat: (c['lat'] as num?)?.toDouble(),
      lng: (c['lng'] as num?)?.toDouble(),
      reportedBy: asStr(asMap(j['reported_by'])['name']),
      driverName: asStr(d?['name']),
      driverBar: asStr(asMap(d?['company'])['name']),
      driverBlocked: d == null ? null : d['work_status'] == 'blocked',
      createdAt: (j['created_at'] ?? '').toString(),
    );
  }
}
