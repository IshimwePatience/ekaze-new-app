import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../data/models/trip.dart';
import '../data/trips_repository.dart';

/// Driver home: Green/Red status, active trip and trip counts.
final driverHomeProvider = FutureProvider.autoDispose<DriverHome>((ref) => ref.watch(tripsRepositoryProvider).driverHome());
