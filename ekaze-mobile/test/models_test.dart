import 'package:ekaze_mobile/features/abasare/data/models/abasare_driver.dart';
import 'package:ekaze_mobile/features/auth/data/app_user.dart';
import 'package:ekaze_mobile/features/trips/data/models/trip.dart';
import 'package:ekaze_mobile/shared/models/paged.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('id sent as text (Postgres BIGINT)', () {
    expect(AppUser.fromJson({'id': '12', 'role': 'police'}).id, 12);
  });

  test('roles', () {
    expect(AppUser.fromJson({'id': 1, 'role': 'worker', 'worker': {'driver_category': 'vip_cars'}}).role, AppRole.driver);
    expect(AppUser.fromJson({'id': 1, 'role': 'worker', 'worker': {'driver_category': 'heavy_truck'}}).role, AppRole.unsupported);
    expect(AppUser.fromJson({'id': 1, 'role': 'company', 'company': {'company_category': 'vip_cars'}}).role, AppRole.bar);
    expect(AppUser.fromJson({'id': 1, 'role': 'police', 'policeProfile': {'is_station_admin': true}}).role, AppRole.policeAdmin);
    expect(AppUser.fromJson({'id': 1, 'role': 'police'}).role, AppRole.police);
  });

  test('drivers page', () {
    final p = Paged.fromJson({
      'drivers': [
        {'id': 3, 'name': 'Jean', 'work_status': 'blocked', 'company': {'id': 9, 'name': 'Bar A'}},
      ],
      'counts': {'all': 1, 'allowed': 0, 'blocked': 1},
      'pagination': {'current_page': 1, 'last_page': 2, 'total': 21},
    }, 'drivers', AbasareDriver.fromJson);
    expect(p.items.single.blocked, isTrue);
    expect(p.items.single.bar?.name, 'Bar A');
    expect(p.hasMore, isTrue);
    expect(p.counts['blocked'], 1);
  });

  test('driver home', () {
    final h = DriverHome.fromJson({
      'driver': {'name': 'Jean'},
      'work_status': 'allowed',
      'active_trip': {'id': 5, 'status': 'active', 'plate_number': 'RAB123A', 'client_phone': '+250788000000', 'client_otp': '123456', 'started_at': '2026-12-29T10:00:00Z'},
      'trip_counts': {'today': 2, 'week': 4, 'month': 9, 'total': 30},
    });
    expect(h.activeTrip?.code, '123456');
    expect(h.counts['month'], 9);
  });
}
