import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/network/api_client.dart';
import '../../../shared/models/json.dart';
import '../../../shared/models/named_ref.dart';
import '../../../shared/models/paged.dart';
import 'models/abasare_driver.dart';
import 'models/abasare_stats.dart';

/// police = every Abasare driver; bar = only the signed-in Bar's drivers.
enum AbasareScope { police, bar }

/// Abasare drivers: dashboard, list, block / unblock / transfer, history.
class AbasareRepository {
  AbasareRepository(this._api);

  final ApiClient _api;

  bool _p(AbasareScope s) => s == AbasareScope.police;

  Future<AbasareStats> stats(AbasareScope scope, String period) async {
    final res = await _api.get(_p(scope) ? '/police/abasare/stats' : '/company/abasare/stats', query: {'period': period});
    return AbasareStats(asMap(res['data']));
  }

  Future<Paged<AbasareDriver>> drivers(AbasareScope scope, {String? search, String? status, int page = 1}) async {
    final res = await _api.get(_p(scope) ? '/police/abasare' : '/company/abasare/drivers',
        query: {'search': search, 'status': status, 'page': page, 'per_page': 20});
    return Paged.fromJson(asMap(res['data']), 'drivers', AbasareDriver.fromJson);
  }

  Future<DriverDetail> detail(AbasareScope scope, int id) async {
    final res = await _api.get(_p(scope) ? '/police/abasare/$id' : '/company/workers/$id/work-status');
    return DriverDetail.fromJson(asMap(res['data']));
  }

  String _action(AbasareScope scope, int id, String action) =>
      _p(scope) ? '/police/abasare/$id/$action' : '/company/workers/$id/$action';

  /// unit: hours | days | weeks | months | indefinite
  Future<String> block(AbasareScope scope, int id, {required String reason, required String unit, int? value}) async {
    final res = await _api.post(_action(scope, id, 'block'), data: {
      'reason': reason,
      'duration_unit': unit,
      if (unit != 'indefinite') 'duration_value': value,
    });
    return (res['message'] ?? 'Driver blocked.').toString();
  }

  Future<String> unblock(AbasareScope scope, int id) async {
    final res = await _api.post(_action(scope, id, 'unblock'), data: <String, dynamic>{});
    return (res['message'] ?? 'Block lifted.').toString();
  }

  Future<String> transfer(AbasareScope scope, int id, {required int toBarId, String? reason}) async {
    final res = await _api.post(_action(scope, id, 'transfer'), data: {'to_company_id': toBarId, 'reason': reason});
    return (res['message'] ?? 'Driver transferred.').toString();
  }

  /// Bars a driver can be moved to.
  Future<List<NamedRef>> bars(AbasareScope scope) async {
    final res = await _api.get(_p(scope) ? '/police/abasare/companies' : '/company/abasare/transfer-targets');
    return [for (final b in asList(res['data'])) NamedRef.fromJson(b)!];
  }
}

final abasareRepositoryProvider = Provider<AbasareRepository>((ref) => AbasareRepository(ref.watch(apiClientProvider)));
