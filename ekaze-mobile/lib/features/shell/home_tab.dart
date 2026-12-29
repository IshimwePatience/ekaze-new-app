import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../auth/application/auth_controller.dart';
import '../auth/data/app_user.dart';

/// Selected bottom tab, so a screen can send the person to another tab.
class HomeTab extends Notifier<int> {
  @override
  int build() {
    ref.watch(authControllerProvider.select((s) => s.user?.id)); // back to the first tab for each sign-in
    return 0;
  }

  void go(int index) => state = index;

  /// Profile is the last tab for every role.
  void goProfile() {
    final role = ref.read(authControllerProvider).user?.role;
    state = role == AppRole.police || role == AppRole.policeAdmin ? 4 : 2;
  }
}

final homeTabProvider = NotifierProvider<HomeTab, int>(HomeTab.new);

/// Driver tabs
const driverTripsTab = 1;
