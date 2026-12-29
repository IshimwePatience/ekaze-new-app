import 'package:flutter/material.dart';

import '../../core/theme/app_colors.dart';

enum StepStatus { done, current, todo }

/// Step row with a status circle: green check (done), amber dot (current), grey (todo).
class StepRow extends StatelessWidget {
  const StepRow({super.key, required this.label, this.value, required this.state, this.onTap, this.trailing, this.leading});

  final String label;
  final String? value;
  final StepStatus state;
  final VoidCallback? onTap;
  final Widget? trailing;

  /// Replaces the status circle.
  final Widget? leading;

  @override
  Widget build(BuildContext context) {
    final hasValue = value != null && value!.isNotEmpty;
    return InkWell(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 14),
        decoration: const BoxDecoration(border: Border(bottom: BorderSide(color: AppColors.divider))),
        child: Row(
          children: [
            leading ?? _StepCircle(state: state),
            const SizedBox(width: 18),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(label,
                      style: TextStyle(
                        fontSize: hasValue ? 13 : 17,
                        color: hasValue || state == StepStatus.current ? AppColors.textMuted : AppColors.textFaint,
                      )),
                  if (hasValue)
                    Padding(
                      padding: const EdgeInsets.only(top: 2),
                      child: Text(value!, style: const TextStyle(fontSize: 15.5, fontWeight: FontWeight.w500)),
                    ),
                ],
              ),
            ),
            trailing ?? (onTap != null ? const Icon(Icons.chevron_right, color: AppColors.text) : const SizedBox()),
          ],
        ),
      ),
    );
  }
}

class _StepCircle extends StatelessWidget {
  const _StepCircle({required this.state});

  final StepStatus state;

  @override
  Widget build(BuildContext context) {
    switch (state) {
      case StepStatus.done:
        return const CircleAvatar(
          radius: 22,
          backgroundColor: AppColors.green,
          child: Icon(Icons.check, color: Colors.white, size: 26),
        );
      case StepStatus.current:
        return const CircleAvatar(
          radius: 22,
          backgroundColor: AppColors.amberSoft,
          child: CircleAvatar(radius: 7, backgroundColor: AppColors.amber),
        );
      case StepStatus.todo:
        return const CircleAvatar(radius: 22, backgroundColor: AppColors.surfaceMuted);
    }
  }
}

/// Plain list row with label/value and an optional chevron.
class ListRow extends StatelessWidget {
  const ListRow({super.key, required this.title, this.subtitle, this.onTap, this.leading, this.trailing, this.dense = false});

  final String title;
  final String? subtitle;
  final VoidCallback? onTap;
  final Widget? leading;
  final Widget? trailing;
  final bool dense;

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      child: Container(
        padding: EdgeInsets.symmetric(vertical: dense ? 12 : 16),
        decoration: const BoxDecoration(border: Border(bottom: BorderSide(color: AppColors.divider))),
        child: Row(
          children: [
            if (leading != null) ...[leading!, const SizedBox(width: 14)],
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(title, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w500)),
                  if (subtitle != null)
                    Padding(
                      padding: const EdgeInsets.only(top: 3),
                      child: Text(subtitle!, style: const TextStyle(fontSize: 12.5, color: AppColors.textMuted)),
                    ),
                ],
              ),
            ),
            trailing ?? (onTap != null ? const Icon(Icons.chevron_right, color: AppColors.text) : const SizedBox()),
          ],
        ),
      ),
    );
  }
}
