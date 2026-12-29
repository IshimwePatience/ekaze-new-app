import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../features/abasare/presentation/driver_detail_screen.dart';
import '../../features/auth/application/auth_controller.dart';
import '../../features/auth/data/app_user.dart';
import '../../features/auth/presentation/login_screen.dart';
import '../../features/auth/presentation/set_password_screen.dart';
import '../../features/auth/presentation/splash_screen.dart';
import '../../features/auth/presentation/unsupported_screen.dart';
import '../../features/auth/presentation/verify_code_screen.dart';
import '../../features/auth/presentation/welcome_screen.dart';
import '../../features/officers/presentation/officers_screen.dart';
import '../../features/reports/presentation/quick_report_screen.dart';
import '../../features/search/presentation/search_screen.dart';
import '../../features/settings/presentation/appearance_screen.dart';
import '../../features/settings/presentation/settings_screen.dart';
import '../../features/shell/home_shell.dart';
import '../../features/trips/presentation/start_trip_screen.dart';

/// Routes. Where a person may go depends on the sign-in state and role.
final appRouterProvider = Provider<GoRouter>((ref) {
  final auth = ValueNotifier<AuthState>(ref.read(authControllerProvider));
  ref.listen(authControllerProvider, (_, next) => auth.value = next);
  ref.onDispose(auth.dispose);

  return GoRouter(
    initialLocation: '/splash',
    refreshListenable: auth,
    redirect: (context, state) {
      final s = auth.value;
      final at = state.matchedLocation;
      switch (s.status) {
        case AuthStatus.unknown:
          return '/splash';
        case AuthStatus.signedOut:
          return at == '/welcome' || at == '/login' ? null : '/welcome';
        case AuthStatus.needsCode:
          return '/verify';
        case AuthStatus.needsPassword:
          return '/set-password';
        case AuthStatus.signedIn:
          final role = s.user?.role ?? AppRole.unsupported;
          if (role == AppRole.unsupported) return '/unsupported';
          const authPages = {'/splash', '/welcome', '/login', '/verify', '/set-password', '/unsupported'};
          if (authPages.contains(at)) return '/home';
          final isPolice = role == AppRole.police || role == AppRole.policeAdmin;
          if (at.startsWith('/trip/') && role != AppRole.driver) return '/home';
          if (at == '/reports/new' && !isPolice) return '/home';
          if (at == '/officers' && role != AppRole.policeAdmin) return '/home';
          if (at.startsWith('/drivers/') && role == AppRole.driver) return '/home';
          return null;
      }
    },
    routes: [
      GoRoute(path: '/splash', builder: (_, __) => const SplashScreen()),
      GoRoute(path: '/welcome', builder: (_, __) => const WelcomeScreen()),
      GoRoute(path: '/login', builder: (_, __) => const LoginScreen()),
      GoRoute(path: '/verify', builder: (_, __) => const VerifyCodeScreen()),
      GoRoute(path: '/set-password', builder: (_, __) => const SetPasswordScreen()),
      GoRoute(path: '/unsupported', builder: (_, __) => const UnsupportedScreen()),
      GoRoute(path: '/home', builder: (_, __) => const HomeShell()),
      GoRoute(path: '/trip/start', builder: (_, __) => const StartTripScreen()),
      GoRoute(path: '/reports/new', builder: (_, __) => const QuickReportScreen()),
      GoRoute(path: '/officers', builder: (_, __) => const OfficersScreen()),
      GoRoute(path: '/settings', builder: (_, __) => const SettingsScreen()),
      GoRoute(path: '/settings/appearance', builder: (_, __) => const AppearanceScreen()),
      GoRoute(path: '/search', builder: (_, __) => const SearchScreen()),
      GoRoute(
        path: '/drivers/:id',
        builder: (_, state) => DriverDetailScreen(driverId: int.tryParse(state.pathParameters['id'] ?? '') ?? 0),
      ),
    ],
  );
});
