import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../abasare/presentation/dashboard_screen.dart';
import '../abasare/presentation/drivers_screen.dart';
import '../auth/application/auth_controller.dart';
import '../auth/data/app_user.dart';
import '../reports/presentation/reports_screen.dart';
import '../trips/presentation/driver_home_screen.dart';
import '../trips/presentation/trips_screen.dart';
import 'home_tab.dart';
import 'profile_screen.dart';

class _Tab {
  const _Tab(this.label, this.icon, this.selectedIcon, this.page);

  final String label;
  final IconData icon;
  final IconData selectedIcon;
  final Widget page;
}

/// Bottom tabs for each role: driver, Bar, Police (and Police admin).
class HomeShell extends ConsumerStatefulWidget {
  const HomeShell({super.key});

  @override
  ConsumerState<HomeShell> createState() => _HomeShellState();
}

class _HomeShellState extends ConsumerState<HomeShell> {

  static List<_Tab> _tabsFor(AppRole role) => switch (role) {
        AppRole.driver => const [
            _Tab('Home', Icons.home_outlined, Icons.home, DriverHomeScreen()),
            _Tab('My trips', Icons.local_taxi_outlined, Icons.local_taxi, TripsScreen(ownTrips: true)),
            _Tab('Profile', Icons.person_outline, Icons.person, ProfileScreen()),
          ],
        AppRole.bar => const [
            _Tab('Dashboard', Icons.dashboard_outlined, Icons.dashboard, AbasareDashboardScreen()),
            _Tab('Abasare', Icons.groups_outlined, Icons.groups, DriversScreen()),
            _Tab('Profile', Icons.person_outline, Icons.person, ProfileScreen()),
          ],
        _ => const [
            _Tab('Dashboard', Icons.dashboard_outlined, Icons.dashboard, AbasareDashboardScreen()),
            _Tab('Abasare', Icons.groups_outlined, Icons.groups, DriversScreen()),
            _Tab('Reports', Icons.report_outlined, Icons.report, ReportsScreen()),
            _Tab('Trips', Icons.local_taxi_outlined, Icons.local_taxi, TripsScreen()),
            _Tab('Profile', Icons.person_outline, Icons.person, ProfileScreen()),
          ],
      };

  @override
  Widget build(BuildContext context) {
    final role = ref.watch(authControllerProvider.select((s) => s.user?.role)) ?? AppRole.unsupported;
    final tabs = _tabsFor(role);
    final index = ref.watch(homeTabProvider).clamp(0, tabs.length - 1);
    return Scaffold(
      body: IndexedStack(index: index, children: [for (final t in tabs) t.page]),
      bottomNavigationBar: NavigationBar(
        selectedIndex: index,
        onDestinationSelected: (i) => ref.read(homeTabProvider.notifier).go(i),
        destinations: [
          for (final t in tabs) NavigationDestination(icon: Icon(t.icon), selectedIcon: Icon(t.selectedIcon), label: t.label),
        ],
      ),
    );
  }
}
