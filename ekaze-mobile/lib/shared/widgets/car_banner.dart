import 'package:flutter/material.dart';

import '../../core/theme/app_colors.dart';

/// Rounded card with a car photo on the right and text on the left.
class CarBanner extends StatelessWidget {
  const CarBanner({super.key, required this.title, this.subtitle, this.height = 150, this.trailing});

  final String title;
  final String? subtitle;
  final double height;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) {
    return ClipRRect(
      borderRadius: BorderRadius.circular(24),
      child: SizedBox(
        height: height,
        child: Stack(
          fit: StackFit.expand,
          children: [
            Image.asset('assets/images/car_side.jpg', fit: BoxFit.cover, alignment: const Alignment(0.6, 0)),
            const DecoratedBox(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.centerLeft,
                  end: Alignment.centerRight,
                  colors: [AppColors.primaryDark, Color(0xCC1B6296), Color(0x001B6296)],
                  stops: [0, 0.45, 0.85],
                ),
              ),
            ),
            Padding(
              padding: const EdgeInsets.all(20),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  SizedBox(
                    width: MediaQuery.sizeOf(context).width * 0.55,
                    child: Text(title,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(color: Colors.white, fontSize: 24, height: 1.15, fontWeight: FontWeight.w700)),
                  ),
                  if (subtitle != null) ...[
                    const SizedBox(height: 6),
                    SizedBox(
                      width: MediaQuery.sizeOf(context).width * 0.55,
                      child: Text(subtitle!,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(color: Colors.white, fontSize: 14.5)),
                    ),
                  ],
                  if (trailing != null) ...[const SizedBox(height: 10), trailing!],
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
