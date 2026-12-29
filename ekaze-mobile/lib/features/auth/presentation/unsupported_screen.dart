import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../shared/widgets/ekaze_logo.dart';
import '../../../shared/widgets/page_header.dart';
import '../../../shared/widgets/primary_button.dart';
import '../application/auth_controller.dart';

class UnsupportedScreen extends ConsumerWidget {
  const UnsupportedScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final user = ref.watch(authControllerProvider).user;
    return Scaffold(
      body: SafeArea(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Padding(padding: EdgeInsets.fromLTRB(24, 32, 24, 24), child: EkazeLogo(height: 40)),
            PageHeader(
              title: 'Use the Ekaze website',
              subtitle: user?.unsupportedReason ?? 'This account cannot use the mobile app.',
            ),
          ],
        ),
      ),
      bottomNavigationBar: BottomActionBar(
        child: PrimaryButton(label: 'Sign out', onPressed: () => ref.read(authControllerProvider.notifier).signOut()),
      ),
    );
  }
}
