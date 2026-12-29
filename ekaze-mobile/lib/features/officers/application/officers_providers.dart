import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../data/models/police_officer.dart';
import '../data/officers_repository.dart';

final officersProvider = FutureProvider.autoDispose<List<PoliceOfficer>>((ref) => ref.watch(officersRepositoryProvider).list());
