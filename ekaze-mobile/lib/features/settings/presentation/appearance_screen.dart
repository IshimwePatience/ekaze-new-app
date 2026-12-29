import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_colors.dart';
import '../../../shared/widgets/round_icon_button.dart';
import '../application/theme_controller.dart';
import 'settings_screen.dart';

/// Theme choice for this person on this phone: Light, Dark or Same as phone.
class AppearanceScreen extends ConsumerWidget {
  const AppearanceScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final mode = ref.watch(themeControllerProvider);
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
                Text('Appearance', style: TextStyle(fontSize: 19, fontWeight: FontWeight.w700, color: AppColors.text)),
              ],
            ),
            const SizedBox(height: 20),
            SettingsGroup(children: [
              Container(
                color: AppColors.surface,
                padding: const EdgeInsets.fromLTRB(20, 18, 20, 18),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('Color mode', style: TextStyle(fontSize: 15.5, fontWeight: FontWeight.w500, color: AppColors.text)),
                    const SizedBox(height: 16),
                    Row(
                      children: [
                        for (final m in const [ThemeMode.light, ThemeMode.dark, ThemeMode.system]) ...[
                          Expanded(
                            child: _ModeCard(
                              mode: m,
                              selected: mode == m,
                              onTap: () => ref.read(themeControllerProvider.notifier).set(m),
                            ),
                          ),
                          if (m != ThemeMode.system) const SizedBox(width: 12),
                        ],
                      ],
                    ),
                  ],
                ),
              ),
            ]),
            const SizedBox(height: 12),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 8),
              child: Text('Saved on this phone for your account only.',
                  style: TextStyle(fontSize: 12.5, color: AppColors.textMuted)),
            ),
          ],
        ),
      ),
    );
  }
}

class _ModeCard extends StatelessWidget {
  const _ModeCard({required this.mode, required this.selected, required this.onTap});

  final ThemeMode mode;
  final bool selected;
  final VoidCallback onTap;

  String get _label => switch (mode) {
        ThemeMode.light => 'Light',
        ThemeMode.dark => 'Dark',
        ThemeMode.system => 'Same as phone',
      };

  Widget _preview(Color bg, Color line) => Container(
        color: bg,
        padding: const EdgeInsets.all(10),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(height: 3, width: 34, color: line),
            const SizedBox(height: 5),
            Container(height: 3, width: 22, color: line),
            const Spacer(),
            Align(
              alignment: Alignment.bottomRight,
              child: Container(
                width: 10,
                height: 10,
                decoration: const BoxDecoration(color: AppColors.primary, shape: BoxShape.circle),
              ),
            ),
          ],
        ),
      );

  @override
  Widget build(BuildContext context) {
    const light = Color(0xFFFFFFFF), dark = Color(0xFF1A1A1A);
    const lightLine = Color(0xFF6B7280), darkLine = Color(0xFFA1A1AA);
    final preview = switch (mode) {
      ThemeMode.light => _preview(light, lightLine),
      ThemeMode.dark => _preview(dark, darkLine),
      ThemeMode.system => Stack(children: [
          Positioned.fill(child: _preview(light, lightLine)),
          Positioned.fill(child: ClipPath(clipper: _Diagonal(), child: _preview(dark, darkLine))),
        ]),
    };
    return GestureDetector(
      onTap: onTap,
      child: Column(
        children: [
          AnimatedContainer(
            duration: const Duration(milliseconds: 150),
            height: 64,
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: selected ? AppColors.primary : AppColors.divider, width: selected ? 3 : 1.5),
            ),
            child: ClipRRect(borderRadius: BorderRadius.circular(11), child: preview),
          ),
          const SizedBox(height: 8),
          Text(_label,
              textAlign: TextAlign.center,
              style: TextStyle(
                fontSize: 12.5,
                fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
                color: selected ? AppColors.primary : AppColors.textMuted,
              )),
        ],
      ),
    );
  }
}

class _Diagonal extends CustomClipper<Path> {
  @override
  Path getClip(Size s) => Path()
    ..moveTo(s.width, 0)
    ..lineTo(s.width, s.height)
    ..lineTo(0, s.height)
    ..close();

  @override
  bool shouldReclip(covariant CustomClipper<Path> oldClipper) => false;
}
