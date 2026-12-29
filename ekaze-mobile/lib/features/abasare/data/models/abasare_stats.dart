import '../../../../shared/models/json.dart';

/// Dashboard numbers for Today / This Week / This Month.
class AbasareStats {
  const AbasareStats(this._raw);

  final Map<String, dynamic> _raw;

  int total(String key) => asInt(asMap(_raw['totals'])[key]);
  int period(String key) => asInt(asMap(_raw['period_totals'])[key]);

  /// Trips and street reports (Police only).
  bool get hasTrips => _raw['trips'] is Map;
  int trips(String key) => asInt(asMap(_raw['trips'])[key]);

  List<BarSummary> get bars => asList(_raw['bars']).map(BarSummary.fromJson).toList();
}

class BarSummary {
  const BarSummary({required this.name, required this.drivers, required this.allowed, required this.blocked});

  final String name;
  final int drivers;
  final int allowed;
  final int blocked;

  factory BarSummary.fromJson(Map<String, dynamic> j) => BarSummary(
        name: (j['name'] ?? '').toString(),
        drivers: asInt(j['drivers']),
        allowed: asInt(j['allowed']),
        blocked: asInt(j['blocked']),
      );
}
