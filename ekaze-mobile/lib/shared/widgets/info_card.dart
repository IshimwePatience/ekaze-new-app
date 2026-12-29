import 'package:flutter/material.dart';

import '../../core/theme/app_colors.dart';

/// Grey rounded card used for list items.
class InfoCard extends StatelessWidget {
  InfoCard({super.key, required this.child, this.onTap, Color? color}) : color = color ?? AppColors.surfaceMuted;

  final Widget child;
  final VoidCallback? onTap;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: EdgeInsets.only(bottom: 12),
      child: Material(
        color: color,
        borderRadius: BorderRadius.circular(20),
        child: InkWell(
          borderRadius: BorderRadius.circular(20),
          onTap: onTap,
          child: Padding(padding: EdgeInsets.all(16), child: child),
        ),
      ),
    );
  }
}

/// Small "label: value" line inside cards.
class InfoLine extends StatelessWidget {
  InfoLine({super.key, required this.icon, required this.text, Color? color, this.bold = false}) : color = color ?? AppColors.textMuted;

  final IconData icon;
  final String text;
  final Color color;
  final bool bold;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(top: 6),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, size: 17, color: color),
          const SizedBox(width: 8),
          Expanded(
            child: Text(text,
                style: TextStyle(fontSize: 13, color: bold ? AppColors.text : color, fontWeight: bold ? FontWeight.w600 : FontWeight.w400)),
          ),
        ],
      ),
    );
  }
}

/// Plate number shown like a real plate.
class PlateText extends StatelessWidget {
  const PlateText(this.plate, {super.key, this.large = false});

  final String plate;
  final bool large;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: EdgeInsets.symmetric(horizontal: large ? 14 : 10, vertical: large ? 6 : 4),
      decoration: BoxDecoration(
        color: const Color(0xFFFFD54F),
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: AppColors.text, width: 1.5),
      ),
      child: Text(plate.isEmpty ? '—' : plate,
          style: TextStyle(fontSize: large ? 22 : 16, fontWeight: FontWeight.w800, letterSpacing: 1.5, color: AppColors.text)),
    );
  }
}
