import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../auth/application/auth_controller.dart';

/// Selected bottom tab, so a screen can send the person to another tab.
class HomeTab extends Notifier<int> {
  @override
  int build() {
    ref.watch(authControllerProvider.select((s) => s.user?.id)); // back to the first tab for each sign-in
    return 0;
  }

  void go(int index) => state = index;
}

final homeTabProvider = NotifierProvider<HomeTab, int>(HomeTab.new);

/// Driver tabs
const driverTripsTab = 1;
