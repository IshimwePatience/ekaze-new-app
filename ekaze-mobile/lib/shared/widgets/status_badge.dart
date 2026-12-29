import 'package:flutter/material.dart';

import '../../core/theme/app_colors.dart';

/// Green = allowed to work as Umusare, Red = blocked.
class StatusBadge extends StatelessWidget {
  const StatusBadge({super.key, required this.blocked, this.large = false});

  final bool blocked;
  final bool large;

  @override
  Widget build(BuildContext context) {
    final color = blocked ? AppColors.red : AppColors.green;
    return Container(
      padding: EdgeInsets.symmetric(horizontal: large ? 14 : 10, vertical: large ? 7 : 4),
      decoration: BoxDecoration(
        color: blocked ? AppColors.redSoft : AppColors.greenSoft,
        borderRadius: BorderRadius.circular(999),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          CircleAvatar(radius: large ? 5 : 4, backgroundColor: color),
          SizedBox(width: large ? 8 : 6),
          Text(blocked ? 'Blocked' : 'Allowed',
              style: TextStyle(color: color, fontWeight: FontWeight.w700, fontSize: large ? 15 : 12.5)),
        ],
      ),
    );
  }
}
