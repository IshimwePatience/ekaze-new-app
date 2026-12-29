import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_colors.dart';
import '../../../shared/widgets/round_icon_button.dart';
import '../../../shared/widgets/user_avatar.dart';
import '../../auth/application/auth_controller.dart';
import '../../shell/home_tab.dart';

/// Opened from the menu button: profile, appearance (theme) and quick sign out.
class SettingsScreen extends ConsumerWidget {
  const SettingsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final user = ref.watch(authControllerProvider).user;
    return Scaffold(
      backgroundColor: AppColors.sand,
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 32),
          children: [
            Row(
              children: [
                RoundIconButton(icon: Icons.arrow_back, onTap: () => context.pop()),
                const SizedBox(width: 16),
                Text('Settings', style: TextStyle(fontSize: 19, fontWeight: FontWeight.w700, color: AppColors.text)),
              ],
            ),
            const SizedBox(height: 20),
            if (user != null)
              SettingsGroup(children: [
                SettingsTile(
                  leading: UserAvatar(photo: user.photo, radius: 20),
                  title: user.name,
                  subtitle: user.roleLabel,
                  onTap: () {
                    ref.read(homeTabProvider.notifier).goProfile();
                    context.pop();
                  },
                ),
              ]),
            const SizedBox(height: 16),
            SettingsGroup(children: [
              SettingsTile(
                icon: Icons.palette_outlined,
                title: 'Appearance',
                onTap: () => context.push('/settings/appearance'),
              ),
            ]),
            const SizedBox(height: 16),
            SettingsGroup(children: [
              SettingsTile(
                icon: Icons.logout,
                title: 'Sign out',
                danger: true,
                onTap: () => ref.read(authControllerProvider.notifier).signOut(),
              ),
            ]),
          ],
        ),
      ),
    );
  }
}

/// Rounded block holding settings rows, with thin gaps between rows.
class SettingsGroup extends StatelessWidget {
  const SettingsGroup({super.key, required this.children});

  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    return ClipRRect(
      borderRadius: BorderRadius.circular(22),
      child: Column(
        children: [
          for (var i = 0; i < children.length; i++) ...[
            if (i > 0) const SizedBox(height: 3),
            children[i],
          ],
        ],
      ),
    );
  }
}

class SettingsTile extends StatelessWidget {
  const SettingsTile({super.key, required this.title, this.subtitle, this.icon, this.leading, this.trailing, this.onTap, this.danger = false, this.color});

  final String title;
  final String? subtitle;
  final IconData? icon;
  final Widget? leading;
  final Widget? trailing;
  final VoidCallback? onTap;
  final bool danger;

  /// Tile background; defaults to the surface color.
  final Color? color;

  @override
  Widget build(BuildContext context) {
    final fg = danger ? AppColors.red : AppColors.text;
    return Material(
      color: color ?? AppColors.surface,
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 18),
          child: Row(
            children: [
              if (leading != null) ...[leading!, const SizedBox(width: 16)],
              if (icon != null) ...[Icon(icon, color: fg, size: 24), const SizedBox(width: 16)],
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(title, style: TextStyle(fontSize: 15.5, fontWeight: FontWeight.w500, color: fg)),
                    if (subtitle != null)
                      Padding(
                        padding: const EdgeInsets.only(top: 2),
                        child: Text(subtitle!, style: TextStyle(fontSize: 13, color: AppColors.textMuted)),
                      ),
                  ],
                ),
              ),
              if (trailing != null) trailing!,
            ],
          ),
        ),
      ),
    );
  }
}
