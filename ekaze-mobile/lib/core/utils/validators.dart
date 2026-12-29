/// Rwanda phone numbers and car plates, matching the server rules.
class Validators {
  Validators._();

  /// 0788123456, 788123456, 250788123456, +250 788 123 456 -> +250788123456 (or null)
  static String? normalizeRwandaPhone(String raw) {
    var digits = raw.replaceAll(RegExp(r'\D'), '');
    if (digits.startsWith('250')) digits = digits.substring(3);
    if (digits.startsWith('0')) digits = digits.substring(1);
    return RegExp(r'^7[2389]\d{7}$').hasMatch(digits) ? '+250$digits' : null;
  }

  /// Any country: Rwanda numbers follow the Rwanda rule; other countries need
  /// 6 to 14 digits after the country code (E.164 allows 15 digits in total).
  /// A number typed with its own code (+33..., 0033...) is kept as typed.
  static String? normalizeIntlPhone(String dialCode, String raw) {
    final typed = raw.trim();
    var digits = typed.replaceAll(RegExp(r'\D'), '');
    if (typed.startsWith('+') || digits.startsWith('00')) {
      if (digits.startsWith('00')) digits = digits.substring(2);
      if (digits.startsWith('250')) return normalizeRwandaPhone(digits);
      return RegExp(r'^[1-9]\d{7,14}$').hasMatch(digits) ? '+$digits' : null;
    }
    if (dialCode == '250') return normalizeRwandaPhone(digits);
    if (digits.startsWith(dialCode) && digits.length > dialCode.length + 6) digits = digits.substring(dialCode.length);
    digits = digits.replaceFirst(RegExp(r'^0+'), '');
    final full = '$dialCode$digits';
    return digits.length >= 6 && full.length <= 15 ? '+$full' : null;
  }

  /// "rab 123-a" -> "RAB123A"
  static String normalizePlate(String raw) => raw.toUpperCase().replaceAll(RegExp(r'[^A-Z0-9]'), '');

  static bool isValidPlate(String plate) => RegExp(r'^[A-Z0-9]{4,10}$').hasMatch(plate);

  /// A full Rwanda-style plate: letters + 3 or 4 digits + optional letters (RAB123A, GR123A, RNP123B).
  static bool isFullPlate(String plate) => RegExp(r'^[A-Z]{2,3}\d{3,4}[A-Z]{0,2}$').hasMatch(plate);
}
