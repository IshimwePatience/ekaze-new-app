import 'package:flutter/material.dart';

import '../../core/theme/app_colors.dart';

/// One of the 10 cartoon characters in assets/images/peeps (p1..p10).
/// The same [seed] (e.g. a person's id) always gives the same character.
class Peep extends StatelessWidget {
  const Peep({super.key, required this.seed, this.size = 44, this.background});

  final int seed;
  final double size;
  final Color? background;

  static String asset(int seed) => 'assets/images/peeps/p${(seed.abs() % 10) + 1}.png';

  @override
  Widget build(BuildContext context) {
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(shape: BoxShape.circle, color: background ?? const Color(0xFFFFD166)),
      clipBehavior: Clip.antiAlias,
      child: Image.asset(asset(seed), fit: BoxFit.cover),
    );
  }
}

/// Clean page header: title, short text and cartoon characters in the middle on a yellow shape.
/// Use [badge] to say what the page is about (e.g. a police shield, a camera).
class PeepHeader extends StatelessWidget {
  const PeepHeader({super.key, required this.title, this.subtitle, required this.peeps, this.badge});

  final String title;
  final String? subtitle;

  /// Characters to show (1 to 3), by number.
  final List<int> peeps;
  final IconData? badge;

  @override
  Widget build(BuildContext context) {
    const big = 104.0, small = 80.0;
    final many = peeps.length > 1;
    return Container(
      color: AppColors.sand,
      width: double.infinity,
      padding: const EdgeInsets.fromLTRB(24, 8, 24, 20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(title, style: TextStyle(fontSize: 24, height: 1.1, fontWeight: FontWeight.w800, letterSpacing: -0.8, color: AppColors.text)),
          if (subtitle != null) ...[
            const SizedBox(height: 8),
            Text(subtitle!, style: TextStyle(fontSize: 14, height: 1.3, color: AppColors.textMuted)),
          ],
          const SizedBox(height: 18),
          Center(
            child: SizedBox(
              height: big + 8,
              width: many ? big + small * 1.3 : big + 40,
              child: Stack(
                alignment: Alignment.center,
                children: [
                  // soft yellow shape behind the characters
                  Container(
                    width: many ? big + small * 1.2 : big + 30,
                    height: big * 0.8,
                    decoration: BoxDecoration(
                      color: const Color(0xFFFFD166).withValues(alpha: AppColors.dark ? 0.25 : 0.55),
                      borderRadius: BorderRadius.circular(60),
                    ),
                  ),
                  if (many) ...[
                    Positioned(left: 0, bottom: 0, child: _ring(Peep(seed: peeps[1] - 1, size: small))),
                    if (peeps.length > 2) Positioned(right: 0, bottom: 0, child: _ring(Peep(seed: peeps[2] - 1, size: small))),
                  ],
                  _ring(Peep(seed: peeps.first - 1, size: big)),
                  if (badge != null)
                    Positioned(
                      right: many ? (peeps.length > 2 ? small * 0.55 : 6) : 12,
                      top: 4,
                      child: Container(
                        padding: const EdgeInsets.all(8),
                        decoration: BoxDecoration(
                          color: AppColors.primary,
                          shape: BoxShape.circle,
                          border: Border.all(color: AppColors.sand, width: 3),
                        ),
                        child: Icon(badge, color: Colors.white, size: 18),
                      ),
                    ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _ring(Widget child) => Container(
        padding: const EdgeInsets.all(3),
        decoration: BoxDecoration(color: AppColors.sand, shape: BoxShape.circle),
        child: child,
      );
}

/// White sheet with rounded top that sits under a [PeepHeader] / car header.
class SheetTop extends StatelessWidget {
  const SheetTop({super.key, required this.child});

  final Widget child;

  @override
  Widget build(BuildContext context) {
    return Container(
      color: AppColors.sand,
      child: Container(
        width: double.infinity,
        decoration: BoxDecoration(
          color: AppColors.surface,
          borderRadius: const BorderRadius.vertical(top: Radius.circular(28)),
        ),
        padding: const EdgeInsets.only(top: 20, bottom: 4),
        child: child,
      ),
    );
  }
}
