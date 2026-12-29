import 'package:flutter/material.dart';

import '../../core/theme/app_colors.dart';

/// Big round grey button used on the top bar (menu, search, back).
class RoundIconButton extends StatelessWidget {
  const RoundIconButton({super.key, required this.icon, required this.onTap, this.tooltip, this.size = 48});

  final IconData icon;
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
        child: SizedBox(width: size, height: size, child: Icon(icon, color: AppColors.text, size: 24)),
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
          RoundIconButton(icon: Icons.menu_rounded, tooltip: 'Menu', onTap: onMenu),
          const Spacer(),
          RoundIconButton(icon: Icons.search_rounded, tooltip: 'Search', onTap: onSearch),
        ],
      ),
    );
  }
}
