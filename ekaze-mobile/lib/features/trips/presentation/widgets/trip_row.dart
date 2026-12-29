import 'package:flutter/material.dart';

import '../../../../core/utils/formatters.dart';
import '../../../../shared/widgets/network_photo.dart';
import '../../../../shared/widgets/option_sheet.dart';
import '../../../../shared/widgets/primary_button.dart';
import '../../../../shared/widgets/rows.dart';
import '../../data/models/trip.dart';

/// One trip as a row: status circle, small grey line, plate number, chevron.
class TripRow extends StatelessWidget {
  const TripRow({super.key, required this.trip, this.showDriver = true, this.onFinish});

  final Trip trip;
  final bool showDriver;

  /// Set for the driver's own trip in progress.
  final Future<void> Function()? onFinish;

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
      onTap: () => _showDetails(context),
    );
  }

  Future<void> _showDetails(BuildContext context) => showContentSheet<void>(
        context,
        title: trip.active ? 'Trip in progress' : 'Trip',
        child: _TripDetails(trip: trip, showDriver: showDriver, onFinish: onFinish),
      );
}

class _TripDetails extends StatefulWidget {
  const _TripDetails({required this.trip, required this.showDriver, this.onFinish});

  final Trip trip;
  final bool showDriver;
  final Future<void> Function()? onFinish;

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
                await widget.onFinish!();
                if (context.mounted) Navigator.of(context).pop();
              },
            ),
          ],
          const SizedBox(height: 8),
        ],
      ),
    );
  }
}
