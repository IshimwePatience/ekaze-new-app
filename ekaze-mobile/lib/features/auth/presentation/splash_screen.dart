import 'package:flutter/material.dart';

import '../../../core/theme/app_colors.dart';
import '../../../shared/widgets/ekaze_logo.dart';
import '../../../shared/widgets/classic_refresh.dart';

class SplashScreen extends StatelessWidget {
  const SplashScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return const Scaffold(
      backgroundColor: AppColors.primary,
      body: Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            EkazeLogo(white: true, height: 64),
            SizedBox(height: 36),
            ClassicSpinner(radius: 15, color: Colors.white),
          ],
        ),
      ),
    );
  }
}
