import 'package:flutter/material.dart';

import '../../../../core/config/app_config.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../shared/widgets/info_card.dart';
import '../../../../shared/widgets/peep_header.dart';
import '../../../../shared/widgets/status_badge.dart';
import '../../data/models/abasare_driver.dart';

class DriverAvatar extends StatelessWidget {
  const DriverAvatar({super.key, required this.name, this.photo, this.radius = 24, this.seed});

  final String name;
  final String? photo;
  final double radius;

  /// With no photo, shows a cartoon character for this id instead of a letter.
  final int? seed;

  @override
  Widget build(BuildContext context) {
    final url = AppConfig.mediaUrl(photo);
    if (url == null && seed != null) return Peep(seed: seed!, size: radius * 2);
    return CircleAvatar(
      radius: radius,
      backgroundColor: AppColors.primarySoft,
      backgroundImage: url == null ? null : NetworkImage(url),
      child: url != null
          ? null
          : Text(name.isEmpty ? '?' : name[0].toUpperCase(),
              style: TextStyle(color: AppColors.primary, fontWeight: FontWeight.w800, fontSize: radius * 0.8)),
    );
  }
}

/// Driver picture with a small status badge, like trips: green tick = allowed, red = blocked.
class DriverStatusAvatar extends StatelessWidget {
  const DriverStatusAvatar({super.key, required this.driver, this.size = 48});

  final AbasareDriver driver;
  final double size;

  @override
  Widget build(BuildContext context) {
    final blocked = driver.blocked;
    return SizedBox(
      width: size + 4,
      height: size + 4,
      child: Stack(
        children: [
          DriverAvatar(name: driver.name, photo: driver.photo, radius: size / 2, seed: driver.id),
          Positioned(
            right: 0,
            bottom: 0,
            child: Container(
              padding: const EdgeInsets.all(3),
              decoration: BoxDecoration(
                color: blocked ? AppColors.red : AppColors.green,
                shape: BoxShape.circle,
                border: Border.all(color: AppColors.surface, width: 2),
              ),
              child: Icon(blocked ? Icons.block : Icons.check, size: 11, color: Colors.white),
            ),
          ),
        ],
      ),
    );
  }
}

class DriverTile extends StatelessWidget {
  const DriverTile({super.key, required this.driver, this.onTap});

  final AbasareDriver driver;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    return InfoCard(
      onTap: onTap,
      child: Row(
        children: [
          DriverAvatar(name: driver.name, photo: driver.photo),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(driver.name, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600)),
                const SizedBox(height: 3),
                Text(
                  [driver.bar?.name, driver.phone].whereType<String>().join(' · '),
                  style: TextStyle(fontSize: 12.5, color: AppColors.textMuted),
                ),
              ],
            ),
          ),
          StatusBadge(blocked: driver.blocked),
        ],
      ),
    );
  }
}
