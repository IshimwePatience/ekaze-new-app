import 'package:flutter/material.dart';

import '../../../../core/theme/app_colors.dart';
import '../../../../core/utils/formatters.dart';
import '../../../../shared/widgets/info_card.dart';
import '../../../../shared/widgets/network_photo.dart';
import '../../../../shared/widgets/status_badge.dart';
import '../../data/models/street_report.dart';

class ReportCard extends StatelessWidget {
  const ReportCard({super.key, required this.report});

  final StreetReport report;

  @override
  Widget build(BuildContext context) {
    final r = report;
    return InfoCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              NetworkPhoto(path: r.photo, width: 84, height: 58),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    if (r.plate != null) PlateText(r.plate!) else const Text('No plate', style: TextStyle(color: AppColors.textMuted)),
                    const SizedBox(height: 6),
                    Text(Formatters.dateTime(r.createdAt), style: const TextStyle(fontSize: 12, color: AppColors.textMuted)),
                  ],
                ),
              ),
            ],
          ),
          if (r.note != null && r.note!.isNotEmpty) InfoLine(icon: Icons.notes, text: r.note!, bold: true),
          if (r.location != null && r.location!.isNotEmpty) InfoLine(icon: Icons.place_outlined, text: r.location!),
          if (r.location == null && r.lat != null)
            InfoLine(icon: Icons.place_outlined, text: '${r.lat!.toStringAsFixed(5)}, ${r.lng!.toStringAsFixed(5)}'),
          if (r.driverName != null)
            Padding(
              padding: const EdgeInsets.only(top: 6),
              child: Row(
                children: [
                  const Icon(Icons.local_taxi_outlined, size: 17, color: AppColors.textMuted),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text('On trip: ${r.driverName}${r.driverBar != null ? ' · ${r.driverBar}' : ''}',
                        style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
                  ),
                  StatusBadge(blocked: r.driverBlocked ?? false),
                ],
              ),
            ),
          if (r.reportedBy != null) InfoLine(icon: Icons.local_police_outlined, text: 'Reported by ${r.reportedBy}'),
        ],
      ),
    );
  }
}
