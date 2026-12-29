import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../../core/theme/app_colors.dart';

/// Phone field with the Rwanda flag and +250 prefix.
class PhoneField extends StatelessWidget {
  const PhoneField({super.key, required this.controller, this.label = 'Phone number', this.autofocus = false, this.onChanged});

  final TextEditingController controller;
  final String label;
  final bool autofocus;
  final ValueChanged<String>? onChanged;

  @override
  Widget build(BuildContext context) {
    return TextField(
      controller: controller,
      autofocus: autofocus,
      keyboardType: TextInputType.phone,
      inputFormatters: [FilteringTextInputFormatter.digitsOnly, LengthLimitingTextInputFormatter(10)],
      style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w500),
      onChanged: onChanged,
      decoration: InputDecoration(
        labelText: label,
        hintText: '788 123 456',
        prefixIcon: Container(
          margin: const EdgeInsets.all(8),
          padding: const EdgeInsets.symmetric(horizontal: 10),
          decoration: BoxDecoration(color: AppColors.surfaceMuted, borderRadius: BorderRadius.circular(10)),
          child: const Row(mainAxisSize: MainAxisSize.min, children: [
            Text('🇷🇼', style: TextStyle(fontSize: 17)),
            SizedBox(width: 6),
            Text('+250', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600)),
          ]),
        ),
        suffixIcon: ValueListenableBuilder(
          valueListenable: controller,
          builder: (_, v, __) => v.text.isEmpty
              ? const SizedBox.shrink()
              : IconButton(
                  icon: const Icon(Icons.cancel, color: AppColors.textFaint),
                  onPressed: () {
                    controller.clear();
                    onChanged?.call('');
                  },
                ),
        ),
      ),
    );
  }
}

/// Plain underlined field (like the licence information form).
class LineField extends StatelessWidget {
  const LineField({
    super.key,
    required this.controller,
    required this.label,
    this.keyboardType,
    this.obscure = false,
    this.textCapitalization = TextCapitalization.none,
    this.maxLines = 1,
    this.onChanged,
    this.inputFormatters,
    this.autofocus = false,
  });

  final TextEditingController controller;
  final String label;
  final TextInputType? keyboardType;
  final bool obscure;
  final TextCapitalization textCapitalization;
  final int maxLines;
  final ValueChanged<String>? onChanged;
  final List<TextInputFormatter>? inputFormatters;
  final bool autofocus;

  @override
  Widget build(BuildContext context) {
    return TextField(
      controller: controller,
      keyboardType: keyboardType,
      obscureText: obscure,
      autofocus: autofocus,
      textCapitalization: textCapitalization,
      maxLines: maxLines,
      onChanged: onChanged,
      inputFormatters: inputFormatters,
      style: const TextStyle(fontSize: 15.5),
      decoration: InputDecoration(
        labelText: label,
        filled: false,
        contentPadding: const EdgeInsets.symmetric(vertical: 16),
        border: const UnderlineInputBorder(borderSide: BorderSide(color: AppColors.divider)),
        enabledBorder: const UnderlineInputBorder(borderSide: BorderSide(color: AppColors.divider, width: 1.2)),
        focusedBorder: const UnderlineInputBorder(borderSide: BorderSide(color: AppColors.text, width: 2)),
      ),
    );
  }
}
