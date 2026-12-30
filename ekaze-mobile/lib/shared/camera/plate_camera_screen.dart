import 'dart:io';

import 'package:camera/camera.dart';
import 'package:flutter/material.dart';
import '../../core/theme/app_theme.dart';

import '../../core/services/plate_scanner.dart';
import '../../core/theme/app_colors.dart';
import '../widgets/classic_refresh.dart';
import '../widgets/info_card.dart';
import '../widgets/primary_button.dart';

/// Photo of a car plate plus the plate number read from it (null if it had to be typed).
class PlateCapture {
  const PlateCapture({required this.path, this.plate});

  final String path;
  final String? plate;
}

/// Normal full-screen camera. After the photo is taken the phone tries to read the
/// plate from the whole photo; if it cannot, the photo is still kept and the plate is typed.
class PlateCameraScreen extends StatefulWidget {
  const PlateCameraScreen({super.key, this.title = 'Take a photo of the plate'});

  final String title;

  static Future<PlateCapture?> open(BuildContext context, {String? title}) =>
      Navigator.of(context).push<PlateCapture>(MaterialPageRoute(
        fullscreenDialog: true,
        builder: (_) => PlateCameraScreen(title: title ?? 'Take a photo of the plate'),
      ));

  @override
  State<PlateCameraScreen> createState() => _PlateCameraScreenState();
}

enum _Stage { camera, checking, found, notFound }

class _PlateCameraScreenState extends State<PlateCameraScreen> with WidgetsBindingObserver {
  final _scanner = PlateScanner();
  CameraController? _controller;
  String? _error;
  _Stage _stage = _Stage.camera;
  String? _photo;
  String? _plate;
  FlashMode _flash = FlashMode.off;
  Offset? _focusAt;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _startCamera();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _controller?.dispose();
    _scanner.dispose();
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    final c = _controller;
    if (c == null || !c.value.isInitialized) return;
    if (state == AppLifecycleState.inactive) {
      c.dispose();
      _controller = null;
    } else if (state == AppLifecycleState.resumed) {
      _startCamera();
    }
  }

  Future<void> _startCamera() async {
    try {
      final cams = await availableCameras();
      if (cams.isEmpty) throw CameraException('none', 'No camera found on this phone.');
      final back = cams.firstWhere((c) => c.lensDirection == CameraLensDirection.back, orElse: () => cams.first);
      final c = CameraController(back, ResolutionPreset.veryHigh, enableAudio: false);
      await c.initialize();
      try {
        await c.setFocusMode(FocusMode.auto);
        await c.setFlashMode(_flash);
      } catch (_) {}
      if (!mounted) {
        await c.dispose();
        return;
      }
      setState(() {
        _controller = c;
        _error = null;
      });
    } on CameraException catch (e) {
      setState(() => _error = e.code.contains('Denied')
          ? 'Allow Ekaze to use the camera in your phone settings, then try again.'
          : (e.description ?? 'The camera could not start.'));
    }
  }

  Future<void> _capture() async {
    final c = _controller;
    if (c == null || !c.value.isInitialized || c.value.isTakingPicture) return;
    try {
      final shot = await c.takePicture();
      setState(() {
        _photo = shot.path;
        _stage = _Stage.checking;
      });
      final plate = await _scanner.readPlate(shot.path);
      if (!mounted) return;
      setState(() {
        _plate = plate;
        _stage = plate == null ? _Stage.notFound : _Stage.found;
      });
    } catch (_) {
      if (mounted) setState(() => _stage = _Stage.notFound);
    }
  }

  Future<void> _toggleFlash() async {
    final c = _controller;
    if (c == null) return;
    final next = _flash == FlashMode.off ? FlashMode.torch : FlashMode.off;
    try {
      await c.setFlashMode(next);
      setState(() => _flash = next);
    } catch (_) {}
  }

  Future<void> _focus(TapDownDetails d, BoxConstraints box) async {
    final c = _controller;
    if (c == null) return;
    final p = Offset(d.localPosition.dx / box.maxWidth, d.localPosition.dy / box.maxHeight);
    setState(() => _focusAt = d.localPosition);
    try {
      await c.setFocusPoint(p);
      await c.setExposurePoint(p);
    } catch (_) {}
    Future.delayed(const Duration(milliseconds: 900), () {
      if (mounted) setState(() => _focusAt = null);
    });
  }

  void _retake() => setState(() {
        _photo = null;
        _plate = null;
        _stage = _Stage.camera;
      });

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.black,
      appBar: AppBar(
        systemOverlayStyle: AppTheme.overlayOnDark,
        backgroundColor: Colors.black,
        foregroundColor: Colors.white,
        title: Text(widget.title, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600, color: Colors.white)),
      ),
      body: _error != null
          ? Center(
              child: Padding(
                padding: const EdgeInsets.all(32),
                child: Text(_error!, textAlign: TextAlign.center, style: const TextStyle(color: Colors.white, fontSize: 14)),
              ),
            )
          : _stage == _Stage.camera
              ? _cameraView()
              : _resultView(),
    );
  }

  Widget _cameraView() {
    final c = _controller;
    if (c == null || !c.value.isInitialized) return Center(child: ClassicSpinner(color: Colors.white));
    return LayoutBuilder(
      builder: (context, box) => Stack(
        fit: StackFit.expand,
        children: [
          GestureDetector(
            onTapDown: (d) => _focus(d, box),
            child: ClipRect(
              child: FittedBox(
                fit: BoxFit.cover,
                child: SizedBox(
                  width: c.value.previewSize?.height ?? 1,
                  height: c.value.previewSize?.width ?? 1,
                  child: CameraPreview(c),
                ),
              ),
            ),
          ),
          if (_focusAt != null)
            Positioned(
              left: _focusAt!.dx - 34,
              top: _focusAt!.dy - 34,
              child: IgnorePointer(
                child: Container(
                  width: 68,
                  height: 68,
                  decoration: BoxDecoration(shape: BoxShape.circle, border: Border.all(color: Colors.white, width: 2)),
                ),
              ),
            ),
          const Positioned(
            left: 24,
            right: 24,
            top: 16,
            child: IgnorePointer(
              child: Text(
                'Tap the screen to focus',
                textAlign: TextAlign.center,
                style: TextStyle(color: Colors.white70, fontSize: 13),
              ),
            ),
          ),
          Positioned(
            left: 0,
            right: 0,
            bottom: 36,
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceEvenly,
              children: [
                IconButton(
                  onPressed: _toggleFlash,
                  iconSize: 28,
                  color: Colors.white,
                  icon: Icon(_flash == FlashMode.off ? Icons.flash_off_rounded : Icons.flash_on_rounded),
                ),
                GestureDetector(
                  onTap: _capture,
                  child: Container(
                    width: 78,
                    height: 78,
                    decoration: BoxDecoration(shape: BoxShape.circle, border: Border.all(color: Colors.white, width: 5)),
                    padding: const EdgeInsets.all(5),
                    child: const DecoratedBox(decoration: BoxDecoration(color: Colors.white, shape: BoxShape.circle)),
                  ),
                ),
                const SizedBox(width: 48),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _resultView() {
    final checking = _stage == _Stage.checking;
    final found = _stage == _Stage.found;
    return Column(
      children: [
        Expanded(child: _photo == null ? const SizedBox() : Image.file(File(_photo!), fit: BoxFit.contain, cacheWidth: 1200)),
        Container(
          width: double.infinity,
          decoration: BoxDecoration(
            color: AppColors.surface,
            borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
          ),
          padding: const EdgeInsets.fromLTRB(20, 24, 20, 16),
          child: SafeArea(
            top: false,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                if (checking) ...[
                  Row(children: [
                    ClassicSpinner(radius: 11),
                    SizedBox(width: 14),
                    Text('Checking the plate…', style: TextStyle(fontSize: 15.5, fontWeight: FontWeight.w600)),
                  ]),
                  const SizedBox(height: 12),
                ] else if (found) ...[
                  const Text('Plate found', style: TextStyle(fontSize: 19, fontWeight: FontWeight.w800)),
                  const SizedBox(height: 12),
                  PlateText(_plate!, large: true),
                  const SizedBox(height: 20),
                  PrimaryButton(label: 'Use this photo', onPressed: () => Navigator.of(context).pop(PlateCapture(path: _photo!, plate: _plate))),
                  const SizedBox(height: 8),
                  Center(child: TextButton(onPressed: _retake, child: const Text('Retake'))),
                ] else ...[
                  const Text('Photo taken', style: TextStyle(fontSize: 19, fontWeight: FontWeight.w800)),
                  const SizedBox(height: 8),
                  Text('Type the plate number on the next step.', style: TextStyle(fontSize: 13.5, color: AppColors.textMuted)),
                  const SizedBox(height: 20),
                  PrimaryButton(label: 'Use this photo', onPressed: () => Navigator.of(context).pop(PlateCapture(path: _photo!))),
                  const SizedBox(height: 8),
                  Center(child: TextButton(onPressed: _retake, child: const Text('Retake'))),
                ],
              ],
            ),
          ),
        ),
      ],
    );
  }
}
