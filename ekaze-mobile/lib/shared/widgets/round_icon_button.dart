import 'package:flutter/material.dart';

import '../../core/theme/app_colors.dart';

/// Big round grey button used on the top bar (menu, search, back).
class RoundIconButton extends StatelessWidget {
  const RoundIconButton({super.key, this.icon, this.child, required this.onTap, this.tooltip, this.size = 48})
      : assert(icon != null || child != null);

  final IconData? icon;

  /// Custom drawing instead of [icon] (e.g. the menu lines).
  final Widget? child;
  final VoidCallback onTap;
  final String? tooltip;
  final double size;

  @override
  Widget build(BuildContext context) {
    final button = Material(
      color: AppColors.chip,
      shape: const CircleBorder(),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: SizedBox(width: size, height: size, child: Center(child: child ?? Icon(icon, color: AppColors.text, size: 24))),
      ),
    );
    return tooltip == null ? button : Tooltip(message: tooltip!, child: button);
  }
}

/// Top bar of the signed-in app: menu on the left, search on the right.
class HomeTopBar extends StatelessWidget {
  const HomeTopBar({super.key, required this.onMenu, required this.onSearch, this.color});

  final VoidCallback onMenu;
  final VoidCallback onSearch;
  final Color? color;

  @override
  Widget build(BuildContext context) {
    return Container(
      color: color ?? AppColors.surface,
      padding: EdgeInsets.fromLTRB(16, MediaQuery.paddingOf(context).top + 8, 16, 8),
      child: Row(
        children: [
          RoundIconButton(tooltip: 'Menu', onTap: onMenu, child: const MenuGlyph()),
          const Spacer(),
          RoundIconButton(icon: Icons.search_rounded, tooltip: 'Search', onTap: onSearch),
        ],
      ),
    );
  }
}

/// Menu icon: two rounded lines, the bottom one shorter (like the Claude app).
class MenuGlyph extends StatelessWidget {
  const MenuGlyph({super.key, this.width = 22});

  final double width;

  @override
  Widget build(BuildContext context) =>
      CustomPaint(size: Size(width, width * 0.6), painter: _MenuGlyphPainter(AppColors.text));
}

class _MenuGlyphPainter extends CustomPainter {
  _MenuGlyphPainter(this.color);

  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final p = Paint()
      ..color = color
      ..strokeWidth = 2.2
      ..strokeCap = StrokeCap.round;
    canvas.drawLine(Offset(1, 1.5), Offset(size.width - 1, 1.5), p);
    canvas.drawLine(Offset(1, size.height - 1.5), Offset(size.width * 0.62, size.height - 1.5), p);
  }

  @override
  bool shouldRepaint(covariant _MenuGlyphPainter old) => old.color != color;
}
