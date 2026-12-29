import 'package:flutter/material.dart';

import '../../../../core/theme/app_colors.dart';
import '../../../../core/utils/formatters.dart';
import '../../../../shared/widgets/info_card.dart';
import '../../../../shared/widgets/network_photo.dart';
import '../../data/models/trip.dart';

class TripCard extends StatelessWidget {
  const TripCard({super.key, required this.trip, this.showDriver = true});

  final Trip trip;
  final bool showDriver;

  @override
  Widget build(BuildContext context) {
    return InfoCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              NetworkPhoto(path: trip.platePhoto, width: 72, height: 50),
              const SizedBox(width: 12),
              Expanded(child: Align(alignment: Alignment.centerLeft, child: PlateText(trip.plate))),
              _TripStatus(active: trip.active),
            ],
          ),
          const SizedBox(height: 6),
          if (showDriver && trip.driverName != null)
            InfoLine(icon: Icons.person_outline, text: '${trip.driverName}${trip.bar != null ? ' · ${trip.bar!.name}' : ''}', bold: true),
          InfoLine(icon: Icons.phone_outlined, text: 'Client ${trip.clientPhone}'),
          if (trip.code != null) InfoLine(icon: Icons.pin_outlined, text: 'Trip code ${trip.code}'),
          InfoLine(
            icon: Icons.schedule,
            text: trip.active
                ? 'Started ${Formatters.dateTime(trip.startedAt)}'
                : '${Formatters.dateTime(trip.startedAt)} → ${Formatters.time(trip.finishedAt)} · ${Formatters.duration(trip.durationMinutes)}',
          ),
        ],
      ),
    );
  }
}

class _TripStatus extends StatelessWidget {
  const _TripStatus({required this.active});

  final bool active;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: active ? AppColors.amberSoft : AppColors.greenSoft,
        borderRadius: BorderRadius.circular(999),
      ),
      child: Text(active ? 'In progress' : 'Finished',
          style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700, color: active ? const Color(0xFF9A6B00) : AppColors.green)),
    );
  }
}
