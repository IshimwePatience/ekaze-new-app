import 'package:flutter/material.dart';
import '../../../core/theme/app_theme.dart';
import 'package:flutter/services.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_colors.dart';
import '../../../shared/widgets/ekaze_logo.dart';
import '../../../shared/widgets/primary_button.dart';

/// First screen: photos that slide forever (crossfade + slow zoom) with a white card at the bottom.
class WelcomeScreen extends StatelessWidget {
  const WelcomeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: AppTheme.overlayOnDark,
      child: Scaffold(
        backgroundColor: Colors.black,
        body: Stack(
          fit: StackFit.expand,
          children: [
            const _Slideshow(images: ['assets/images/login_kigali.jpg', 'assets/images/login_bg.jpg']),
            const DecoratedBox(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                  colors: [Color(0x99000000), Color(0x22000000), Color(0xAA000000)],
                ),
              ),
            ),
            SafeArea(
              child: Column(
                children: [
                  const Padding(padding: EdgeInsets.only(top: 32), child: EkazeLogo(white: true, height: 48)),
                  const Spacer(),
                  Container(
                    margin: const EdgeInsets.fromLTRB(16, 0, 16, 16),
                    padding: const EdgeInsets.fromLTRB(24, 28, 24, 24),
                    decoration: BoxDecoration(color: AppColors.surface, borderRadius: BorderRadius.circular(32)),
                    child: Column(
                      children: [
                        const Text(
                          'Welcome',
                          textAlign: TextAlign.center,
                          style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800, letterSpacing: -0.5),
                        ),
                        const SizedBox(height: 10),
                        Text(
                          'Log in with your phone number',
                          textAlign: TextAlign.center,
                          style: TextStyle(fontSize: 15, color: AppColors.text),
                        ),
                        const SizedBox(height: 28),
                        PrimaryButton(label: 'Log in', onPressed: () => context.push('/login')),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _Slideshow extends StatefulWidget {
  const _Slideshow({required this.images});

  final List<String> images;

  @override
  State<_Slideshow> createState() => _SlideshowState();
}

class _SlideshowState extends State<_Slideshow> with SingleTickerProviderStateMixin {
  static const _each = Duration(seconds: 7);
  late final AnimationController _zoom = AnimationController(vsync: this, duration: _each)..forward();
  int _index = 0;

  @override
  void initState() {
    super.initState();
    _zoom.addStatusListener((s) {
      if (s == AnimationStatus.completed && mounted) {
        setState(() => _index = (_index + 1) % widget.images.length);
        _zoom.forward(from: 0);
      }
    });
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    for (final i in widget.images) {
      precacheImage(AssetImage(i), context);
    }
  }

  @override
  void dispose() {
    _zoom.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedSwitcher(
      duration: const Duration(milliseconds: 1200),
      child: AnimatedBuilder(
        key: ValueKey(_index),
        animation: _zoom,
        builder: (_, child) => Transform.scale(scale: 1 + 0.08 * _zoom.value, child: child),
        child: Image.asset(widget.images[_index], fit: BoxFit.cover, width: double.infinity, height: double.infinity),
      ),
    );
  }
}
