import 'package:flutter/material.dart';

class EkazeLogo extends StatelessWidget {
  const EkazeLogo({super.key, this.white = false, this.height = 40});

  final bool white;
  final double height;

  @override
  Widget build(BuildContext context) => Image.asset(
        white ? 'assets/images/logo_white.png' : 'assets/images/logo_blue.png',
        height: height,
        fit: BoxFit.contain,
      );
}
