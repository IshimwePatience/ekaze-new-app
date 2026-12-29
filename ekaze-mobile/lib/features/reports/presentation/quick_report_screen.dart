import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:geolocator/geolocator.dart';

import '../../../core/network/api_exception.dart';
import '../../../core/services/location_service.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/utils/validators.dart';
import '../../../shared/camera/plate_camera_screen.dart';
import '../../../shared/widgets/fields.dart';
import '../../../shared/widgets/page_header.dart';
import '../../../shared/widgets/primary_button.dart';
import '../../../shared/widgets/state_views.dart';
import '../data/reports_repository.dart';

/// Police quick report: capture the plate (or type it), add a note, send.
class QuickReportScreen extends ConsumerStatefulWidget {
  const QuickReportScreen({super.key});

  @override
  ConsumerState<QuickReportScreen> createState() => _QuickReportScreenState();
}

class _QuickReportScreenState extends ConsumerState<QuickReportScreen> {
  final _plate = TextEditingController();
  final _note = TextEditingController();
  final _place = TextEditingController();
  late final Future<Position?> _position = LocationService.current();
  String? _photo;
  bool _sending = false;

  String get _plateValue => Validators.normalizePlate(_plate.text);
  bool get _ready => _photo != null || Validators.isValidPlate(_plateValue);

  @override
  void dispose() {
    _plate.dispose();
    _note.dispose();
    _place.dispose();
    super.dispose();
  }

  Future<void> _capture() async {
    final shot = await PlateCameraScreen.open(context, title: 'Capture the car plate');
    if (shot == null) return;
    setState(() {
      _photo = shot.path;
      if (shot.plate != null) _plate.text = shot.plate!;
    });
  }

  Future<void> _send() async {
    final plate = _plateValue;
    if (plate.isNotEmpty && !Validators.isValidPlate(plate)) {
      AppSnack.show(context, 'Check the plate number.', error: true);
      return;
    }
    FocusScope.of(context).unfocus();
    setState(() => _sending = true);
    try {
      final pos = await _position;
      final msg = await ref.read(reportsRepositoryProvider).create(
            photoPath: _photo,
            plate: plate,
            note: _note.text.trim(),
            location: _place.text.trim(),
            lat: pos?.latitude,
            lng: pos?.longitude,
          );
      if (!mounted) return;
      AppSnack.show(context, msg);
      Navigator.of(context).pop(true);
    } catch (e) {
      if (mounted) AppSnack.show(context, errorMessage(e), error: true);
    } finally {
      if (mounted) setState(() => _sending = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(),
      body: ListView(
        padding: const EdgeInsets.only(bottom: 24),
        children: [
          const PageHeader(title: 'Report a car', subtitle: 'Take a photo of the plate or type it. All police will see it.'),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 24),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Material(
                  color: AppColors.surfaceMuted,
                  borderRadius: BorderRadius.circular(22),
                  clipBehavior: Clip.antiAlias,
                  child: InkWell(
                    onTap: _capture,
                    child: SizedBox(
                      height: 170,
                      width: double.infinity,
                      child: _photo == null
                          ? const Column(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: [
                                Icon(Icons.photo_camera_outlined, size: 44, color: AppColors.primary),
                                SizedBox(height: 8),
                                Text('Capture plate', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w600)),
                              ],
                            )
                          : Image.file(File(_photo!), fit: BoxFit.cover, cacheWidth: 900),
                    ),
                  ),
                ),
                const SizedBox(height: 8),
                LineField(
                  controller: _plate,
                  label: 'Plate number',
                  textCapitalization: TextCapitalization.characters,
                  inputFormatters: [FilteringTextInputFormatter.allow(RegExp(r'[A-Za-z0-9 ]')), LengthLimitingTextInputFormatter(12)],
                  onChanged: (_) => setState(() {}),
                ),
                LineField(controller: _note, label: 'What did you see? (optional)', maxLines: 3),
                LineField(controller: _place, label: 'Place (optional)'),
                const SizedBox(height: 10),
                const Text('Your GPS position is added when available.', style: TextStyle(fontSize: 13, color: AppColors.textMuted)),
              ],
            ),
          ),
        ],
      ),
      bottomNavigationBar: Padding(
        padding: EdgeInsets.only(bottom: MediaQuery.of(context).viewInsets.bottom),
        child: BottomActionBar(child: PrimaryButton(label: 'Send report', loading: _sending, onPressed: _ready ? _send : null)),
      ),
    );
  }
}
