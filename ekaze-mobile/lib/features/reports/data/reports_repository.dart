import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/network/api_client.dart';
import '../../../shared/models/json.dart';
import '../../../shared/models/paged.dart';
import 'models/street_report.dart';

/// Police quick reports of cars on the street. Every police officer sees them all.
class ReportsRepository {
  ReportsRepository(this._api);

  final ApiClient _api;

  Future<String> create({String? photoPath, String? plate, String? note, String? location, double? lat, double? lng}) async {
    final form = FormData.fromMap({
      if (plate != null && plate.isNotEmpty) 'plate_number': plate,
      if (note != null && note.isNotEmpty) 'note': note,
      if (location != null && location.isNotEmpty) 'location': location,
      if (lat != null) 'lat': lat,
      if (lng != null) 'lng': lng,
      if (photoPath != null)
        'photo': await MultipartFile.fromFile(photoPath, filename: 'car.jpg', contentType: DioMediaType('image', 'jpeg')),
    });
    final res = await _api.post('/abasare/street-reports', data: form);
    return (res['message'] ?? 'Report sent.').toString();
  }

  Future<Paged<StreetReport>> list({String? search, String? period, int page = 1}) async {
    final res = await _api.get('/abasare/street-reports', query: {'search': search, 'period': period, 'page': page});
    return Paged.fromJson(asMap(res['data']), 'reports', StreetReport.fromJson);
  }
}

final reportsRepositoryProvider = Provider<ReportsRepository>((ref) => ReportsRepository(ref.watch(apiClientProvider)));
