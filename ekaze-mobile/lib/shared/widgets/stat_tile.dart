import 'package:flutter/material.dart';

import '../../core/theme/app_colors.dart';

/// Number card for dashboards.
class StatTile extends StatelessWidget {
  const StatTile({super.key, required this.label, required this.value, this.caption, this.color = AppColors.text, this.onTap});

  final String label;
  final String value;
  final String? caption;
  final Color color;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: AppColors.surfaceMuted,
      borderRadius: BorderRadius.circular(20),
      child: InkWell(
        borderRadius: BorderRadius.circular(20),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(label, style: const TextStyle(fontSize: 13, color: AppColors.textMuted, fontWeight: FontWeight.w500)),
              const SizedBox(height: 6),
              Text(value, style: TextStyle(fontSize: 30, fontWeight: FontWeight.w800, color: color, letterSpacing: -0.5)),
              if (caption != null)
                Padding(
                  padding: const EdgeInsets.only(top: 4),
                  child: Text(caption!, style: const TextStyle(fontSize: 12, color: AppColors.textMuted)),
                ),
            ],
          ),
        ),
      ),
    );
  }
}

/// Today / This Week / This Month pills.
class PeriodSelector extends StatelessWidget {
  const PeriodSelector({super.key, required this.value, required this.onChanged});

  final String value;
  final ValueChanged<String> onChanged;

  static const periods = {'today': 'Today', 'week': 'This Week', 'month': 'This Month'};

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      padding: const EdgeInsets.symmetric(horizontal: 20),
      child: Row(
        children: [
          for (final e in periods.entries)
            Padding(
              padding: const EdgeInsets.only(right: 8),
              child: ChoiceChip(
                label: Text(e.value),
                selected: value == e.key,
                onSelected: (_) => onChanged(e.key),
                showCheckmark: false,
                labelStyle: TextStyle(
                  fontSize: 15,
                  fontWeight: value == e.key ? FontWeight.w700 : FontWeight.w500,
                  color: value == e.key ? AppColors.primaryDark : AppColors.text,
                ),
                selectedColor: AppColors.primarySoft,
                backgroundColor: AppColors.surfaceMuted,
                side: BorderSide.none,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
              ),
            ),
        ],
      ),
    );
  }
}
