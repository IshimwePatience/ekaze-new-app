import 'package:flutter/material.dart';

import '../../core/theme/app_colors.dart';

/// Big bold title + short explanation, as on every main screen.
class PageHeader extends StatelessWidget {
  const PageHeader({super.key, required this.title, this.subtitle, this.padding});

  final String title;
  final String? subtitle;
  final EdgeInsetsGeometry? padding;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: padding ?? const EdgeInsets.fromLTRB(24, 8, 24, 16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            title,
            style: const TextStyle(fontSize: 22, height: 1.15, fontWeight: FontWeight.w800, letterSpacing: -0.6),
          ),
          if (subtitle != null) ...[
            const SizedBox(height: 12),
            Text(subtitle!, style: const TextStyle(fontSize: 14, height: 1.35, color: AppColors.text)),
          ],
        ],
      ),
    );
  }
}
