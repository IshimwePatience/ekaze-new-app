import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/network/api_client.dart';
import '../../../shared/models/json.dart';
import 'models/police_officer.dart';

/// Police admin: add, edit, suspend and delete police officers (names, phone, email only).
class OfficersRepository {
  OfficersRepository(this._api);

  final ApiClient _api;

  Future<List<PoliceOfficer>> list() async =>
      asList(asMap((await _api.get('/police/officers'))['data'])['officers']).map(PoliceOfficer.fromJson).toList();

  /// The server makes a password and sends it; the officer sets their own on first login.
  Future<String> create({required String name, required String phone, String? email}) async {
    final res = await _api.post('/police/officers', data: {'name': name, 'phone': phone, if (email != null && email.isNotEmpty) 'email': email});
    return (res['message'] ?? 'Officer added.').toString();
  }

  Future<String> update(int id, {String? name, String? phone, String? email, String? status}) async {
    final res = await _api.put('/police/officers/$id', data: {
      if (name != null) 'name': name,
      if (phone != null) 'phone': phone,
      if (email != null) 'email': email,
      if (status != null) 'status': status,
    });
    return (res['message'] ?? 'Officer updated.').toString();
  }

  Future<String> delete(int id) async => ((await _api.delete('/police/officers/$id'))['message'] ?? 'Officer deleted.').toString();
}

final officersRepositoryProvider = Provider<OfficersRepository>((ref) => OfficersRepository(ref.watch(apiClientProvider)));
