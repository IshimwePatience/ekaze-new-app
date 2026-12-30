import 'package:flutter/material.dart';

import '../../../../core/theme/app_colors.dart';
import '../../../../core/utils/formatters.dart';
import '../../../../shared/widgets/celebration.dart';
import '../../../../shared/widgets/network_photo.dart';
import '../../../../shared/widgets/option_sheet.dart';
import '../../../../shared/widgets/primary_button.dart';
import '../../../../shared/widgets/rows.dart';
import '../../data/models/trip.dart';

/// One trip as a row: status circle, small grey line, plate number, chevron.
class TripRow extends StatelessWidget {
  const TripRow({super.key, required this.trip, this.showDriver = true, this.onFinish, this.boxed = false});

  final Trip trip;
  final bool showDriver;

  /// Grey rounded-group look (trips list).
  final bool boxed;

  /// Set for the driver's own trip in progress. Returns true when the trip was finished.
  final Future<bool> Function()? onFinish;

  String get _line {
    final when = trip.active
        ? 'In progress · since ${Formatters.time(trip.startedAt)}'
        : '${Formatters.dateTime(trip.startedAt)} · ${Formatters.duration(trip.durationMinutes)}';
    return showDriver && trip.driverName != null ? '${trip.driverName} · $when' : when;
  }

  @override
  Widget build(BuildContext context) {
    return StepRow(
      label: _line,
      value: trip.plate,
      state: trip.active ? StepStatus.current : StepStatus.done,
      leading: TripAvatar(trip: trip),
      boxed: boxed,
      onTap: () => _showDetails(context),
    );
  }

  Future<void> _showDetails(BuildContext context) async {
    FocusScope.of(context).unfocus(); // close the keyboard (e.g. from search) first
    // The list reloads after a finish (this row goes away), so celebrate on the navigator.
    final nav = Navigator.of(context);
    final finished = await showContentSheet<bool>(
      context,
      title: trip.active ? 'Trip in progress' : 'Trip',
      child: _TripDetails(trip: trip, showDriver: showDriver, onFinish: onFinish),
    );
    if (finished == true && nav.mounted) await showCelebration(nav.context);
  }
}

class _TripDetails extends StatefulWidget {
  const _TripDetails({required this.trip, required this.showDriver, this.onFinish});

  final Trip trip;
  final bool showDriver;
  final Future<bool> Function()? onFinish;

  @override
  State<_TripDetails> createState() => _TripDetailsState();
}

class _TripDetailsState extends State<_TripDetails> {
  bool _finishing = false;

  @override
  Widget build(BuildContext context) {
    final t = widget.trip;
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 8),
      child: Column(
        children: [
          StepRow(
            label: 'Plate number',
            value: t.plate,
            state: StepStatus.done,
            trailing: NetworkPhoto(path: t.platePhoto, width: 64, height: 44),
          ),
          StepRow(label: 'Client phone number', value: t.clientPhone, state: StepStatus.done),
          if (t.code != null) StepRow(label: 'Trip code', value: t.code, state: StepStatus.done),
          if (widget.showDriver && t.driverName != null)
            StepRow(label: 'Driver', value: t.driverName, state: StepStatus.done),
          if (widget.showDriver && t.bar != null) StepRow(label: 'Bar', value: t.bar!.name, state: StepStatus.done),
          StepRow(label: 'Started', value: Formatters.dateTime(t.startedAt), state: StepStatus.done),
          StepRow(
            label: t.active ? 'In progress' : 'Finished',
            value: t.active ? 'Not finished yet' : '${Formatters.dateTime(t.finishedAt)} · ${Formatters.duration(t.durationMinutes)}',
            state: t.active ? StepStatus.current : StepStatus.done,
          ),
          if (widget.onFinish != null) ...[
            const SizedBox(height: 20),
            PrimaryButton(
              label: 'Finish trip',
              loading: _finishing,
              onPressed: () async {
                setState(() => _finishing = true);
                final ok = await widget.onFinish!();
                if (!context.mounted) return;
                if (ok) {
                  Navigator.of(context).pop(true); // close the details, then celebrate
                } else {
                  setState(() => _finishing = false);
                }
              },
            ),
          ],
          const SizedBox(height: 8),
        ],
      ),
    );
  }
}

/// Cartoon character for a trip: yellow with a clock while in progress, green with a tick when finished.
/// The same trip always gets the same character.
class TripAvatar extends StatelessWidget {
  const TripAvatar({super.key, required this.trip, this.size = 48});

  final Trip trip;
  final double size;

  static const _count = 10;

  @override
  Widget build(BuildContext context) {
    final active = trip.active;
    final n = (trip.id.abs() % _count) + 1;
    return SizedBox(
      width: size + 4,
      height: size + 4,
      child: Stack(
        children: [
          Container(
            width: size,
            height: size,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: active ? const Color(0xFFFFD166) : const Color(0xFFB7E4C7),
            ),
            clipBehavior: Clip.antiAlias,
            child: Image.asset('assets/images/peeps/p$n.png', fit: BoxFit.cover),
          ),
          Positioned(
            right: 0,
            bottom: 0,
            child: Container(
              padding: const EdgeInsets.all(3),
              decoration: BoxDecoration(
                color: active ? AppColors.primary : AppColors.green,
                shape: BoxShape.circle,
                border: Border.all(color: AppColors.surface, width: 2),
              ),
              child: Icon(active ? Icons.schedule : Icons.check, size: 11, color: Colors.white),
            ),
          ),
        ],
      ),
    );
  }
}
