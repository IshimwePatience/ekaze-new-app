import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../auth/application/auth_controller.dart';
import '../../auth/data/app_user.dart';
import '../data/abasare_repository.dart';
import '../data/models/abasare_driver.dart';
import '../data/models/abasare_stats.dart';

/// Police see every Abasare driver; a Bar sees only its own.
final abasareScopeProvider = Provider<AbasareScope>((ref) {
  final role = ref.watch(authControllerProvider).user?.role;
  return role == AppRole.bar ? AbasareScope.bar : AbasareScope.police;
});

final abasareStatsProvider = FutureProvider.autoDispose.family<AbasareStats, String>((ref, period) {
  return ref.watch(abasareRepositoryProvider).stats(ref.watch(abasareScopeProvider), period);
});

final driverDetailProvider = FutureProvider.autoDispose.family<DriverDetail, int>((ref, id) {
  return ref.watch(abasareRepositoryProvider).detail(ref.watch(abasareScopeProvider), id);
});

/// Bumped after a block / unblock / transfer so lists reload.
class DriversVersion extends Notifier<int> {
  @override
  int build() => 0;

  void bump() => state++;
}

final driversVersionProvider = NotifierProvider<DriversVersion, int>(DriversVersion.new);
