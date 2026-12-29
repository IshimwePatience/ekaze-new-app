import 'package:flutter/material.dart';

import '../../core/theme/app_colors.dart';

const _sand = Color(0xFFF6F5F1);

/// Light header with a big title, short text and a car on the right (like the vehicle details screen).
class CarHeader extends StatelessWidget {
  const CarHeader({super.key, required this.title, this.subtitle});

  final String title;
  final String? subtitle;

  @override
  Widget build(BuildContext context) {
    return Container(
      color: _sand,
      width: double.infinity,
      child: Stack(
        children: [
          Positioned(
            right: -40,
            bottom: 18,
            width: MediaQuery.sizeOf(context).width * 0.62,
            child: Image.asset('assets/images/car_cut.png', fit: BoxFit.contain),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(24, 12, 24, 0),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title, style: const TextStyle(fontSize: 34, height: 1.1, fontWeight: FontWeight.w700, letterSpacing: -0.8)),
                if (subtitle != null) ...[
                  const SizedBox(height: 14),
                  SizedBox(
                    width: MediaQuery.sizeOf(context).width * 0.62,
                    child: Text(subtitle!, style: const TextStyle(fontSize: 18, height: 1.3, color: AppColors.text)),
                  ),
                ],
                const SizedBox(height: 150),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

/// Tappable card with a car on the right, e.g. "Start trip" on the driver dashboard.
class CarActionCard extends StatelessWidget {
  const CarActionCard({super.key, required this.title, required this.subtitle, this.onTap});

  final String title;
  final String subtitle;
  final VoidCallback? onTap;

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
                    Text(title, style: TextStyle(fontSize: 24, fontWeight: FontWeight.w700, color: enabled ? AppColors.text : AppColors.textFaint)),
                    const SizedBox(height: 6),
                    SizedBox(
                      width: MediaQuery.sizeOf(context).width * 0.45,
                      child: Text(subtitle, style: const TextStyle(fontSize: 14.5, color: AppColors.textMuted)),
                    ),
                    const Spacer(),
                    if (enabled)
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                        decoration: BoxDecoration(color: AppColors.primary, borderRadius: BorderRadius.circular(12)),
                        child: const Row(mainAxisSize: MainAxisSize.min, children: [
                          Text('Start', style: TextStyle(color: Colors.white, fontWeight: FontWeight.w700)),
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
