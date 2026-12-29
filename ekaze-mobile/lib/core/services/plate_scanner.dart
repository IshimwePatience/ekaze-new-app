import 'package:google_mlkit_text_recognition/google_mlkit_text_recognition.dart';

import '../utils/validators.dart';

/// Reads the plate number from a photo on the phone (Google ML Kit, works offline).
class PlateScanner {
  PlateScanner() : _recognizer = TextRecognizer(script: TextRecognitionScript.latin);

  final TextRecognizer _recognizer;

  /// Returns the full plate found in the photo, or null when the plate is not fully readable.
  Future<String?> readPlate(String imagePath) async {
    final result = await _recognizer.processImage(InputImage.fromFilePath(imagePath));
    final lines = <String>[
      for (final block in result.blocks)
        for (final line in block.lines) Validators.normalizePlate(line.text),
    ].where((l) => l.isNotEmpty).toList();

    final candidates = <String>[
      ...lines,
      // a plate is sometimes split in two lines ("RAB" / "123A")
      for (var i = 0; i + 1 < lines.length; i++) '${lines[i]}${lines[i + 1]}',
    ];

    String? best;
    for (final c in candidates) {
      if (!Validators.isFullPlate(c)) continue;
      // prefer Rwanda car plates (RAA123A)
      if (RegExp(r'^R[A-Z]{2}\d{3}[A-Z]$').hasMatch(c)) return c;
      best ??= c;
    }
    return best;
  }

  Future<void> dispose() => _recognizer.close();
}
