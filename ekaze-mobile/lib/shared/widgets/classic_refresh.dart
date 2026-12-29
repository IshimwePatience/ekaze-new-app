import 'package:flutter/cupertino.dart';

import '../../core/theme/app_colors.dart';

/// Classic spinner (spokes turning in a circle).
class ClassicSpinner extends StatelessWidget {
  ClassicSpinner({super.key, this.radius = 14, Color? color, this.progress}) : color = color ?? AppColors.text;

  final double radius;
  final Color color;

  /// 0..1 while pulling down (spokes appear one by one); null = spinning.
  final double? progress;

  @override
  Widget build(BuildContext context) => progress == null
      ? CupertinoActivityIndicator(radius: radius, color: color)
      : CupertinoActivityIndicator.partiallyRevealed(radius: radius, color: color, progress: progress!.clamp(0, 1));
}

/// Pull down to refresh with the classic spinner. Same use as RefreshIndicator.
class ClassicRefresh extends StatefulWidget {
  const ClassicRefresh({super.key, required this.onRefresh, required this.child});

  final Future<void> Function() onRefresh;
  final Widget child;

  @override
  State<ClassicRefresh> createState() => _ClassicRefreshState();
}

class _ClassicRefreshState extends State<ClassicRefresh> {
  static const _trigger = 80.0;
  double _pull = 0;
  bool _refreshing = false;

  Future<void> _start() async {
    setState(() {
      _refreshing = true;
      _pull = 0;
    });
    try {
      await widget.onRefresh();
    } catch (_) {
      // the screen shows its own error
    } finally {
      if (mounted) setState(() => _refreshing = false);
    }
  }

  bool _onScroll(ScrollNotification n) {
    if (n.depth != 0 || n.metrics.axis != Axis.vertical || _refreshing) return false;
    final pulled = -n.metrics.pixels + n.metrics.minScrollExtent;
    if (n is ScrollUpdateNotification) {
      if (n.dragDetails == null && _pull >= _trigger) {
        _start(); // released after pulling far enough
      } else {
        setState(() => _pull = pulled > 0 ? pulled : 0);
      }
    } else if (n is ScrollEndNotification && _pull > 0) {
      if (_pull >= _trigger) {
        _start();
      } else {
        setState(() => _pull = 0);
      }
    }
    return false;
  }

  @override
  Widget build(BuildContext context) {
    return Stack(
      children: [
        Column(
          children: [
            AnimatedContainer(
              duration: Duration(milliseconds: 200),
              height: _refreshing ? 56 : 0,
              alignment: Alignment.center,
              child: _refreshing ? ClassicSpinner() : null,
            ),
            Expanded(
              child: NotificationListener<ScrollNotification>(
                onNotification: _onScroll,
                child: ScrollConfiguration(
                  behavior: const _BounceBehavior(),
                  child: widget.child,
                ),
              ),
            ),
          ],
        ),
        if (!_refreshing && _pull > 4)
          Positioned(
            top: (_pull / 2) - 14,
            left: 0,
            right: 0,
            child: Center(child: ClassicSpinner(progress: _pull / _trigger)),
          ),
      ],
    );
  }
}

/// Lets lists be pulled down past the top on Android too.
class _BounceBehavior extends ScrollBehavior {
  const _BounceBehavior();

  @override
  ScrollPhysics getScrollPhysics(BuildContext context) => const AlwaysScrollableScrollPhysics(parent: BouncingScrollPhysics());

  @override
  Widget buildOverscrollIndicator(BuildContext context, Widget child, ScrollableDetails details) => child;
}
