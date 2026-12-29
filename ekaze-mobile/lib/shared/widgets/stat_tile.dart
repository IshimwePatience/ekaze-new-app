import 'package:flutter/material.dart';

import '../../core/theme/app_colors.dart';

/// Number card for dashboards.
class StatTile extends StatelessWidget {
  StatTile({super.key, required this.label, required this.value, this.caption, Color? color, this.onTap}) : color = color ?? AppColors.text;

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
              Text(label, style: TextStyle(fontSize: 12, color: AppColors.textMuted, fontWeight: FontWeight.w500)),
              const SizedBox(height: 6),
              Text(value, style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800, color: color, letterSpacing: -0.5)),
              if (caption != null)
                Padding(
                  padding: const EdgeInsets.only(top: 4),
                  child: Text(caption!, style: TextStyle(fontSize: 11, color: AppColors.textMuted)),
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
                  fontSize: 13.5,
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

/// Two cards per row. Each row is as tall as its tallest card, so text never overflows.
class StatGrid extends StatelessWidget {
  const StatGrid({super.key, required this.children, this.padding = EdgeInsets.zero, this.spacing = 12});

  final List<Widget> children;
  final EdgeInsetsGeometry padding;
  final double spacing;

  @override
  Widget build(BuildContext context) {
    final rows = <Widget>[];
    for (var i = 0; i < children.length; i += 2) {
      if (i > 0) rows.add(SizedBox(height: spacing));
      rows.add(IntrinsicHeight(
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Expanded(child: children[i]),
            SizedBox(width: spacing),
            Expanded(child: i + 1 < children.length ? children[i + 1] : const SizedBox()),
          ],
        ),
      ));
    }
    return Padding(padding: padding, child: Column(children: rows));
  }
}
