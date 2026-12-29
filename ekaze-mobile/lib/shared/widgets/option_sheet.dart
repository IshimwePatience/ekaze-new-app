import 'package:flutter/material.dart';

import '../../core/theme/app_colors.dart';

class SheetOption<T> {
  const SheetOption({required this.value, required this.label, this.subtitle, this.icon, this.danger = false});

  final T value;
  final String label;
  final String? subtitle;
  final IconData? icon;
  final bool danger;
}

/// Bottom sheet with a big title and large grey option cards, plus a round close button.
Future<T?> showOptionSheet<T>(BuildContext context, {required String title, required List<SheetOption<T>> options}) {
  return showModalBottomSheet<T>(
    context: context,
    isScrollControlled: true,
    backgroundColor: Colors.transparent,
    builder: (ctx) => _SheetFrame(
      title: title,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          for (final o in options)
            Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: OptionCard(
                label: o.label,
                subtitle: o.subtitle,
                icon: o.icon,
                danger: o.danger,
                onTap: () => Navigator.of(ctx).pop(o.value),
              ),
            ),
        ],
      ),
    ),
  );
}

/// Bottom sheet holding any content (forms), same frame as option sheets.
Future<T?> showContentSheet<T>(BuildContext context, {required String title, required Widget child}) {
  return showModalBottomSheet<T>(
    context: context,
    isScrollControlled: true,
    backgroundColor: Colors.transparent,
    builder: (ctx) => Padding(
      padding: EdgeInsets.only(bottom: MediaQuery.of(ctx).viewInsets.bottom),
      child: _SheetFrame(title: title, child: child),
    ),
  );
}

class _SheetFrame extends StatelessWidget {
  const _SheetFrame({required this.title, required this.child});

  final String title;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.end,
      children: [
        Padding(
          padding: const EdgeInsets.only(right: 16, bottom: 12),
          child: Material(
            color: AppColors.surface,
            shape: const CircleBorder(),
            elevation: 2,
            child: InkWell(
              customBorder: const CircleBorder(),
              onTap: () => Navigator.of(context).pop(),
              child: const Padding(padding: EdgeInsets.all(16), child: Icon(Icons.close, size: 28)),
            ),
          ),
        ),
        // Flexible: the sheet shrinks (and scrolls) when the keyboard takes space, instead of overflowing.
        Flexible(
          child: Container(
          width: double.infinity,
          constraints: BoxConstraints(maxHeight: MediaQuery.of(context).size.height * 0.85),
          decoration: BoxDecoration(
            color: AppColors.surface,
            borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
          ),
          padding: const EdgeInsets.fromLTRB(16, 24, 16, 8),
          child: SafeArea(
            top: false,
            child: SingleChildScrollView(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Padding(
                    padding: const EdgeInsets.only(left: 14, bottom: 18),
                    child: Text(title, style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w800, letterSpacing: -0.5)),
                  ),
                  child,
                ],
              ),
            ),
          ),
        ),
        ),
      ],
    );
  }
}

/// Large grey rounded card used for choices.
class OptionCard extends StatelessWidget {
  const OptionCard({super.key, required this.label, this.subtitle, this.icon, this.onTap, this.danger = false, this.selected = false});

  final String label;
  final String? subtitle;
  final IconData? icon;
  final VoidCallback? onTap;
  final bool danger;
  final bool selected;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: selected ? AppColors.primarySoft : AppColors.surfaceMuted,
      borderRadius: BorderRadius.circular(22),
      child: InkWell(
        borderRadius: BorderRadius.circular(22),
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 22, vertical: 22),
          decoration: selected
              ? BoxDecoration(borderRadius: BorderRadius.circular(22), border: Border.all(color: AppColors.primary, width: 1.5))
              : null,
          child: Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(label,
                        style: TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.w600,
                          color: danger ? AppColors.red : AppColors.text,
                        )),
                    if (subtitle != null)
                      Padding(
                        padding: const EdgeInsets.only(top: 4),
                        child: Text(subtitle!, style: TextStyle(fontSize: 12.5, color: AppColors.textMuted)),
                      ),
                  ],
                ),
              ),
              if (icon != null) Icon(icon, size: 30, color: danger ? AppColors.red : AppColors.primary),
            ],
          ),
        ),
      ),
    );
  }
}
