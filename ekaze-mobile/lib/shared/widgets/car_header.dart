import 'package:flutter/material.dart';

import '../../core/theme/app_colors.dart';

const _sand = Color(0xFFF6F5F1);

/// Light header with a big title, short text and a car in the middle.
class CarHeader extends StatelessWidget {
  const CarHeader({super.key, required this.title, this.subtitle});

  final String title;
  final String? subtitle;

  @override
  Widget build(BuildContext context) {
    return Container(
      color: _sand,
      width: double.infinity,
      padding: const EdgeInsets.fromLTRB(24, 12, 24, 16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(title, style: const TextStyle(fontSize: 24, height: 1.1, fontWeight: FontWeight.w800, letterSpacing: -0.8)),
          if (subtitle != null) ...[
            const SizedBox(height: 10),
            Text(subtitle!, style: const TextStyle(fontSize: 15.5, height: 1.3, color: AppColors.text)),
          ],
          const SizedBox(height: 12),
          Center(
            child: SizedBox(
              width: MediaQuery.sizeOf(context).width * 0.62,
              child: Image.asset('assets/images/car_cut.png', fit: BoxFit.contain),
            ),
          ),
        ],
      ),
    );
  }
}

/// Tappable card with a car on the right, e.g. "Start trip" on the driver dashboard.
class CarActionCard extends StatelessWidget {
  const CarActionCard({super.key, required this.title, required this.subtitle, this.onTap, this.actionLabel = 'Start'});

  final String title;
  final String subtitle;
  final VoidCallback? onTap;
  final String actionLabel;

  @override
  Widget build(BuildContext context) {
    final enabled = onTap != null;
    return Material(
      color: _sand,
      borderRadius: BorderRadius.circular(24),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: SizedBox(
          height: 150,
          child: Stack(
            children: [
              Positioned(
                right: -30,
                bottom: 10,
                width: MediaQuery.sizeOf(context).width * 0.5,
                child: Opacity(opacity: enabled ? 1 : 0.4, child: Image.asset('assets/images/car_cut.png', fit: BoxFit.contain)),
              ),
              Padding(
                padding: const EdgeInsets.all(20),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(title, style: TextStyle(fontSize: 19, fontWeight: FontWeight.w800, color: enabled ? AppColors.text : AppColors.textFaint)),
                    const SizedBox(height: 6),
                    SizedBox(
                      width: MediaQuery.sizeOf(context).width * 0.45,
                      child: Text(subtitle, style: const TextStyle(fontSize: 13, color: AppColors.textMuted)),
                    ),
                    const Spacer(),
                    if (enabled)
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                        decoration: BoxDecoration(color: AppColors.primary, borderRadius: BorderRadius.circular(12)),
                        child: Row(mainAxisSize: MainAxisSize.min, children: [
                          Text(actionLabel, style: TextStyle(color: Colors.white, fontWeight: FontWeight.w700)),
                          SizedBox(width: 4),
                          Icon(Icons.arrow_forward, color: Colors.white, size: 18),
                        ]),
                      ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
