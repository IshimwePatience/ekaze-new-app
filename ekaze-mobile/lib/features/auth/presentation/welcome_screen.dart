import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_colors.dart';
import '../../../shared/widgets/ekaze_logo.dart';
import '../../../shared/widgets/primary_button.dart';

/// First screen: Ekaze logo on blue, then "Log in with your phone number".
class WelcomeScreen extends StatelessWidget {
  const WelcomeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.primary,
      body: SafeArea(
        child: Column(
          children: [
            const Expanded(child: Center(child: EkazeLogo(white: true, height: 64))),
            Container(
              width: double.infinity,
              decoration: const BoxDecoration(
                color: AppColors.surface,
                borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
              ),
              padding: const EdgeInsets.fromLTRB(24, 28, 24, 16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('Log in with your phone number',
                      style: TextStyle(fontSize: 28, height: 1.15, fontWeight: FontWeight.w800, letterSpacing: -0.5)),
                  const SizedBox(height: 10),
                  const Text('For Abasare drivers, Bars and Police.', style: TextStyle(fontSize: 16, color: AppColors.textMuted)),
                  const SizedBox(height: 28),
                  PrimaryButton(label: 'Next', onPressed: () => context.push('/login')),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
