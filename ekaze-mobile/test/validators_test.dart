import 'package:ekaze_mobile/core/utils/validators.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('Rwanda phone numbers', () {
    expect(Validators.normalizeRwandaPhone('0788123456'), '+250788123456');
    expect(Validators.normalizeRwandaPhone('788123456'), '+250788123456');
    expect(Validators.normalizeRwandaPhone('+250 788 123 456'), '+250788123456');
    expect(Validators.normalizeRwandaPhone('0612345678'), isNull);
  });

  test('plates', () {
    expect(Validators.normalizePlate('rab 123-a'), 'RAB123A');
    expect(Validators.isFullPlate('RAB123A'), isTrue);
    expect(Validators.isFullPlate('RAB12'), isFalse);
  });
}
