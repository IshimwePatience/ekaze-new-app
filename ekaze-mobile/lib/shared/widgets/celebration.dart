import 'dart:math';

import 'package:flutter/material.dart';

import '../../core/theme/app_colors.dart';
import 'peep_header.dart';

/// Happy moment for about 2 seconds: a cheering character, confetti and a short message.
/// Closes by itself (or with a tap).
Future<void> showCelebration(BuildContext context, {String title = 'Trip finished!', String subtitle = 'Great job. Drive safe.'}) {
  return showGeneralDialog<void>(
    context: context,
    barrierDismissible: true,
    barrierLabel: 'Close',
    barrierColor: Colors.black.withValues(alpha: 0.45),
    transitionDuration: const Duration(milliseconds: 200),
    pageBuilder: (ctx, _, __) => _Celebration(title: title, subtitle: subtitle),
    transitionBuilder: (_, anim, __, child) => FadeTransition(opacity: anim, child: child),
  );
}

class _Celebration extends StatefulWidget {
  const _Celebration({required this.title, required this.subtitle});

  final String title;
  final String subtitle;

  @override
  State<_Celebration> createState() => _CelebrationState();
}

class _CelebrationState extends State<_Celebration> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(vsync: this, duration: const Duration(milliseconds: 2200))..forward();
  late final List<_Piece> _pieces = _Piece.burst(70);
  bool _closed = false;

  @override
  void initState() {
    super.initState();
    Future.delayed(const Duration(milliseconds: 2200), _close);
  }

  void _close() {
    if (_closed || !mounted) return;
    _closed = true;
    Navigator.of(context).maybePop();
  }

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final pop = CurvedAnimation(parent: _c, curve: const Interval(0, 0.35, curve: Curves.elasticOut));
    return GestureDetector(
      onTap: _close,
      behavior: HitTestBehavior.opaque,
      child: Material(
        type: MaterialType.transparency,
        child: Stack(
          children: [
            Positioned.fill(
              child: AnimatedBuilder(animation: _c, builder: (_, __) => CustomPaint(painter: _ConfettiPainter(_pieces, _c.value))),
            ),
            Center(
              child: ScaleTransition(
                scale: pop,
                child: Container(
                  width: 280,
                  padding: const EdgeInsets.fromLTRB(24, 28, 24, 26),
                  decoration: BoxDecoration(color: AppColors.surface, borderRadius: BorderRadius.circular(28)),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Stack(
                        alignment: Alignment.center,
                        children: [
                          Container(
                            width: 150,
                            height: 96,
                            decoration: BoxDecoration(color: const Color(0xFFFFD166), borderRadius: BorderRadius.circular(60)),
                          ),
                          // the character hops a little while celebrating
                          AnimatedBuilder(
                            animation: _c,
                            builder: (_, child) => Transform.translate(
                              offset: Offset(0, -10 * sin(_c.value * pi * 6).abs()),
                              child: Transform.rotate(angle: 0.08 * sin(_c.value * pi * 6), child: child),
                            ),
                            child: const Peep(seed: 3, size: 108, background: Color(0xFFFFD166)),
                          ),
                          const Positioned(left: 0, top: 0, child: Text('🎉', style: TextStyle(fontSize: 30))),
                          const Positioned(right: 0, top: 4, child: Text('🎊', style: TextStyle(fontSize: 28))),
                        ],
                      ),
                      const SizedBox(height: 18),
                      Text(widget.title, style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800, color: AppColors.text)),
                      const SizedBox(height: 6),
                      Text(widget.subtitle, textAlign: TextAlign.center, style: TextStyle(fontSize: 14, color: AppColors.textMuted)),
                    ],
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _Piece {
  _Piece(this.x, this.speed, this.drift, this.size, this.spin, this.color, this.round);

  final double x, speed, drift, size, spin;
  final Color color;
  final bool round;

  static const _colors = [Color(0xFF2478B8), Color(0xFFFFD166), Color(0xFF15803D), Color(0xFFEF476F), Color(0xFF06D6A0), Color(0xFFF78C6B)];

  static List<_Piece> burst(int n) {
    final r = Random();
    return List.generate(
      n,
      (_) => _Piece(
        r.nextDouble(),
        0.7 + r.nextDouble() * 0.8,
        (r.nextDouble() - 0.5) * 0.25,
        6 + r.nextDouble() * 7,
        (r.nextDouble() - 0.5) * 12,
        _colors[r.nextInt(_colors.length)],
        r.nextBool(),
      ),
    );
  }
}

/// Confetti falling from the top of the screen.
class _ConfettiPainter extends CustomPainter {
  _ConfettiPainter(this.pieces, this.t);

  final List<_Piece> pieces;
  final double t;

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint();
    for (final p in pieces) {
      final y = -40 + (size.height + 80) * (t * p.speed);
      if (y > size.height + 20) continue;
      final x = size.width * (p.x + p.drift * t) + 12 * sin(t * 10 + p.x * 20);
      paint.color = p.color.withValues(alpha: t > 0.85 ? (1 - t) / 0.15 : 1);
      canvas.save();
      canvas.translate(x, y);
      canvas.rotate(p.spin * t);
      if (p.round) {
        canvas.drawCircle(Offset.zero, p.size / 2, paint);
      } else {
        canvas.drawRRect(
          RRect.fromRectAndRadius(Rect.fromCenter(center: Offset.zero, width: p.size, height: p.size * 0.5), const Radius.circular(2)),
          paint,
        );
      }
      canvas.restore();
    }
  }

  @override
  bool shouldRepaint(covariant _ConfettiPainter old) => old.t != t;
}
