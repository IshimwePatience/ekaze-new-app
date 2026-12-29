import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';

import '../../core/config/app_config.dart';
import '../../core/theme/app_colors.dart';

/// Profile photo; with no photo it shows the same person icon as the bottom bar.
class UserAvatar extends StatelessWidget {
  const UserAvatar({super.key, this.photo, this.radius = 34});

  final String? photo;
  final double radius;

  @override
  Widget build(BuildContext context) {
    final url = AppConfig.mediaUrl(photo);
    final icon = Icon(Icons.person, size: radius * 1.15, color: AppColors.primary);
    return CircleAvatar(
      radius: radius,
      backgroundColor: AppColors.surfaceMuted,
      child: url == null
          ? icon
          : ClipOval(
              child: CachedNetworkImage(
                imageUrl: url,
                width: radius * 2,
                height: radius * 2,
                fit: BoxFit.cover,
                placeholder: (_, __) => icon,
                errorWidget: (_, __, ___) => icon,
              ),
            ),
    );
  }
}
