import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';

import '../../core/config/app_config.dart';
import '../../core/theme/app_colors.dart';

/// Photo stored on the server (/uploads/...). Tap to open full screen.
class NetworkPhoto extends StatelessWidget {
  const NetworkPhoto({super.key, required this.path, this.width = 64, this.height = 44, this.radius = 10});

  final String? path;
  final double width;
  final double height;
  final double radius;

  @override
  Widget build(BuildContext context) {
    final url = AppConfig.mediaUrl(path);
    final box = ClipRRect(
      borderRadius: BorderRadius.circular(radius),
      child: Container(
        width: width,
        height: height,
        color: AppColors.surfaceMuted,
        child: url == null
            ? const Icon(Icons.photo_outlined, color: AppColors.textFaint)
            : CachedNetworkImage(
                imageUrl: url,
                fit: BoxFit.cover,
                errorWidget: (_, __, ___) => const Icon(Icons.broken_image_outlined, color: AppColors.textFaint),
              ),
      ),
    );
    if (url == null) return box;
    return GestureDetector(
      onTap: () => Navigator.of(context).push(MaterialPageRoute<void>(
        builder: (_) => Scaffold(
          backgroundColor: Colors.black,
          appBar: AppBar(backgroundColor: Colors.black, foregroundColor: Colors.white),
          body: Center(child: InteractiveViewer(child: CachedNetworkImage(imageUrl: url))),
        ),
      )),
      child: box,
    );
  }
}
