import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/network/api_client.dart';
import '../../../shared/models/json.dart';
import '../../../shared/models/paged.dart';
import 'models/trip.dart';

/// Driver trips. Drivers see their own; Police and admins see all.
class TripsRepository {
  TripsRepository(this._api);

  final ApiClient _api;

  Future<DriverHome> driverHome() async => DriverHome.fromJson(asMap((await _api.get('/abasare/driver/home'))['data']));

  /// Starts at once; the server sends the trip code to the client by SMS.
  Future<Trip> start({
    required String photoPath,
    required String plate,
    required String clientPhone,
    double? lat,
    double? lng,
  }) async {
    final form = FormData.fromMap({
      'plate_number': plate,
      'client_phone': clientPhone,
      if (lat != null) 'lat': lat,
      if (lng != null) 'lng': lng,
      'plate_photo': await MultipartFile.fromFile(photoPath, filename: 'plate.jpg', contentType: DioMediaType('image', 'jpeg')),
    });
    return Trip.fromJson(asMap((await _api.post('/abasare/trips', data: form))['data']));
  }

  Future<Trip> finish(int id, {double? lat, double? lng}) async =>
      Trip.fromJson(asMap((await _api.post('/abasare/trips/$id/finish', data: {'lat': lat, 'lng': lng}))['data']));

  Future<Paged<Trip>> list({String? search, String? status, String? period, int page = 1}) async {
    final res = await _api.get('/abasare/trips', query: {'search': search, 'status': status, 'period': period, 'page': page});
    return Paged.fromJson(asMap(res['data']), 'trips', Trip.fromJson);
  }
}

final tripsRepositoryProvider = Provider<TripsRepository>((ref) => TripsRepository(ref.watch(apiClientProvider)));
