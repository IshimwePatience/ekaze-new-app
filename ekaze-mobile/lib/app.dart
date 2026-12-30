import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'core/router/app_router.dart';
import 'core/theme/app_colors.dart';
import 'core/theme/app_theme.dart';
import 'features/auth/application/auth_controller.dart';
import 'features/settings/application/theme_controller.dart';

class EkazeApp extends ConsumerStatefulWidget {
  const EkazeApp({super.key});

  @override
  ConsumerState<EkazeApp> createState() => _EkazeAppState();
}

class _EkazeAppState extends ConsumerState<EkazeApp> with WidgetsBindingObserver {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  final _treeKey = GlobalKey();

  void _redrawAll() {
    void mark(Element e) {
      e.markNeedsBuild();
      e.visitChildren(mark);
    }

    final root = _treeKey.currentContext as Element?;
    if (root != null) mark(root);
  }

  @override
  void didChangePlatformBrightness() => setState(() {}); // for "Same as phone"

  @override
  Widget build(BuildContext context) {
    final signedIn = ref.watch(authControllerProvider.select((s) => s.status == AuthStatus.signedIn));
    final mode = ref.watch(themeControllerProvider);
    final phoneDark = WidgetsBinding.instance.platformDispatcher.platformBrightness == Brightness.dark;
    // Only the signed-in app follows the person's theme; sign-in screens stay light.
    final dark = signedIn && (mode == ThemeMode.dark || (mode == ThemeMode.system && phoneDark));
    if (AppColors.dark != dark) {
      AppColors.dark = dark;
      // Colors come from AppColors, so redraw every screen (even fixed parts like the menu lines).
      WidgetsBinding.instance.addPostFrameCallback((_) => _redrawAll());
    }
    return MaterialApp.router(
      title: 'Ekaze',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.build(),
      routerConfig: ref.watch(appRouterProvider),
      // Rebuild every screen when the theme changes so all colors follow.
      builder: (_, child) => AnnotatedRegion<SystemUiOverlayStyle>(
        value: AppTheme.overlay(),
        child: KeyedSubtree(key: _treeKey, child: child!),
      ),
    );
  }
}
