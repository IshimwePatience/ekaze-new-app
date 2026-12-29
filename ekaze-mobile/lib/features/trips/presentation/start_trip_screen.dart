import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:geolocator/geolocator.dart';

import '../../../core/network/api_exception.dart';
import '../../../core/services/location_service.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/utils/countries.dart';
import '../../../core/utils/validators.dart';
import '../../../shared/camera/plate_camera_screen.dart';
import '../../../shared/widgets/car_header.dart';
import '../../../shared/widgets/fields.dart';
import '../../../shared/widgets/info_card.dart';
import '../../../shared/widgets/option_sheet.dart';
import '../../../shared/widgets/primary_button.dart';
import '../../../shared/widgets/rows.dart';
import '../../../shared/widgets/state_views.dart';
import '../data/trips_repository.dart';

/// Start a trip: 1) plate photo (checked by the camera) 2) plate number 3) client phone.
/// The client gets the trip code by SMS and the trip starts at once.
class StartTripScreen extends ConsumerStatefulWidget {
  const StartTripScreen({super.key});

  @override
  ConsumerState<StartTripScreen> createState() => _StartTripScreenState();
}

class _StartTripScreenState extends ConsumerState<StartTripScreen> {
  final _phone = TextEditingController();
  late final Future<Position?> _position = LocationService.current();
  String? _photo;
  String _plate = '';
  bool _sending = false;

  bool get _plateOk => Validators.isValidPlate(_plate);
  Country _country = rwanda;
  String? get _clientPhone => Validators.normalizeIntlPhone(_country.dialCode, _phone.text);
  bool get _ready => _photo != null && _plateOk && _clientPhone != null;

  @override
  void dispose() {
    _phone.dispose();
    super.dispose();
  }

  Future<void> _takePhoto() async {
    final shot = await PlateCameraScreen.open(context);
    if (shot == null || !mounted) return;
    setState(() {
      _photo = shot.path;
      if (shot.plate != null) _plate = shot.plate!;
    });
    if (shot.plate == null) await _editPlate();
  }

  Future<void> _editPlate() async {
    final c = TextEditingController(text: _plate);
    final value = await showContentSheet<String>(
      context,
      title: 'Plate number',
      child: Column(
        children: [
          LineField(
            controller: c,
            label: 'Plate number (e.g. RAB123A)',
            autofocus: true,
            textCapitalization: TextCapitalization.characters,
            inputFormatters: [FilteringTextInputFormatter.allow(RegExp(r'[A-Za-z0-9 ]')), LengthLimitingTextInputFormatter(12)],
          ),
          const SizedBox(height: 24),
          Builder(builder: (ctx) => PrimaryButton(label: 'Save', onPressed: () => Navigator.of(ctx).pop(c.text))),
          const SizedBox(height: 8),
        ],
      ),
    );
    if (value != null) setState(() => _plate = Validators.normalizePlate(value));
  }

  Future<void> _start() async {
    final phone = _clientPhone;
    if (!_ready || phone == null) return;
    FocusScope.of(context).unfocus();
    setState(() => _sending = true);
    try {
      final pos = await _position;
      final trip = await ref.read(tripsRepositoryProvider).start(
            photoPath: _photo!,
            plate: _plate,
            clientPhone: phone,
            lat: pos?.latitude,
            lng: pos?.longitude,
          );
      if (!mounted) return;
      AppSnack.show(context, 'Trip started. Code ${trip.code ?? ''} was sent to the client.');
      Navigator.of(context).pop(true);
    } catch (e) {
      if (mounted) AppSnack.show(context, errorMessage(e), error: true);
    } finally {
      if (mounted) setState(() => _sending = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final hasPhoto = _photo != null;
    return Scaffold(
      appBar: AppBar(bottom: const PreferredSize(preferredSize: Size.fromHeight(1), child: Divider(height: 1))),
      backgroundColor: AppColors.sand,
      body: ListView(
        children: [
          const CarHeader(title: 'Start trip', subtitle: 'Take a photo of the car plate, then enter the client phone number'),
          Container(
            decoration: BoxDecoration(
              color: AppColors.surface,
              borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
            ),
            padding: const EdgeInsets.fromLTRB(20, 8, 20, 24),
            constraints: BoxConstraints(minHeight: MediaQuery.sizeOf(context).height * 0.5),
            child: Column(
              children: [
                StepRow(
                  label: 'Plate photo',
                  value: hasPhoto ? 'Photo taken' : null,
                  state: hasPhoto ? StepStatus.done : StepStatus.current,
                  onTap: _takePhoto,
                  trailing: hasPhoto
                      ? ClipRRect(
                          borderRadius: BorderRadius.circular(8),
                          child: Image.file(File(_photo!), width: 64, height: 44, fit: BoxFit.cover, cacheWidth: 200),
                        )
                      : null,
                ),
                StepRow(
                  label: 'Plate number',
                  value: _plate.isEmpty ? null : _plate,
                  state: _plateOk ? StepStatus.done : (hasPhoto ? StepStatus.current : StepStatus.todo),
                  onTap: hasPhoto ? _editPlate : null,
                  trailing: _plate.isEmpty ? null : PlateText(_plate),
                ),
                StepRow(
                  label: 'Client phone number',
                  state: _clientPhone != null ? StepStatus.done : (_plateOk ? StepStatus.current : StepStatus.todo),
                ),
                const SizedBox(height: 16),
                PhoneField(
                  controller: _phone,
                  label: 'Client phone number',
                  country: _country,
                  onCountryChanged: (c) => setState(() => _country = c),
                  onChanged: (_) => setState(() {}),
                ),
                const SizedBox(height: 12),
                Text(
                  'No confirmation is needed. The trip starts as soon as you tap Start.',
                  style: TextStyle(fontSize: 12.5, color: AppColors.textMuted),
                ),
              ],
            ),
          ),
        ],
      ),
      bottomNavigationBar: Padding(
        padding: EdgeInsets.only(bottom: MediaQuery.of(context).viewInsets.bottom),
        child: BottomActionBar(
          child: PrimaryButton(label: 'Start trip', loading: _sending, onPressed: _ready ? _start : null),
        ),
      ),
    );
  }
}
