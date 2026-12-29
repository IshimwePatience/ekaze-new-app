import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../../core/theme/app_colors.dart';
import '../../core/utils/countries.dart';
import 'option_sheet.dart';

/// Phone field with the Rwanda flag and +250 prefix.
class PhoneField extends StatelessWidget {
  const PhoneField({
    super.key,
    required this.controller,
    this.label = 'Phone number',
    this.autofocus = false,
    this.onChanged,
    this.country = rwanda,
    this.onCountryChanged,
  });

  final TextEditingController controller;
  final String label;
  final bool autofocus;
  final ValueChanged<String>? onChanged;

  /// Country code shown before the number (Rwanda by default).
  final Country country;

  /// Set it to let the person pick another country (e.g. a foreign client).
  final ValueChanged<Country>? onCountryChanged;

  Future<void> _pickCountry(BuildContext context) async {
    final picked = await showContentSheet<Country>(context, title: 'Country', child: const _CountryPicker());
    if (picked != null) onCountryChanged?.call(picked);
  }

  @override
  Widget build(BuildContext context) {
    final isRwanda = country.iso == 'RW';
    final prefix = Container(
      margin: const EdgeInsets.all(8),
      padding: const EdgeInsets.symmetric(horizontal: 10),
      decoration: BoxDecoration(color: AppColors.surfaceMuted, borderRadius: BorderRadius.circular(10)),
      child: Row(mainAxisSize: MainAxisSize.min, children: [
        Text(country.flag, style: const TextStyle(fontSize: 17)),
        const SizedBox(width: 6),
        Text('+${country.dialCode}', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: AppColors.text)),
        if (onCountryChanged != null) Icon(Icons.arrow_drop_down, size: 20, color: AppColors.textMuted),
      ]),
    );
    return TextField(
      controller: controller,
      autofocus: autofocus,
      keyboardType: TextInputType.phone,
      inputFormatters: [
        FilteringTextInputFormatter.allow(RegExp(isRwanda && onCountryChanged == null ? r'[0-9]' : r'[0-9+]')),
        LengthLimitingTextInputFormatter(isRwanda && onCountryChanged == null ? 10 : 16),
      ],
      style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w500),
      onChanged: onChanged,
      decoration: InputDecoration(
        labelText: label,
        hintText: isRwanda ? '788 123 456' : 'Phone number',
        prefixIcon: onCountryChanged == null
            ? prefix
            : InkWell(borderRadius: BorderRadius.circular(10), onTap: () => _pickCountry(context), child: prefix),
        suffixIcon: ValueListenableBuilder(
          valueListenable: controller,
          builder: (_, v, __) => v.text.isEmpty
              ? const SizedBox.shrink()
              : IconButton(
                  icon: Icon(Icons.cancel, color: AppColors.textFaint),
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

/// Search box and list of all countries with their codes.
class _CountryPicker extends StatefulWidget {
  const _CountryPicker();

  @override
  State<_CountryPicker> createState() => _CountryPickerState();
}

class _CountryPickerState extends State<_CountryPicker> {
  String _q = '';

  @override
  Widget build(BuildContext context) {
    final q = _q.trim().toLowerCase().replaceAll('+', '');
    final list = q.isEmpty
        ? countries
        : countries.where((c) => c.name.toLowerCase().contains(q) || c.dialCode.startsWith(q) || c.iso.toLowerCase() == q).toList();
    return Column(
      children: [
        TextField(
          autofocus: true,
          onChanged: (v) => setState(() => _q = v),
          decoration: const InputDecoration(hintText: 'Search country or code', prefixIcon: Icon(Icons.search)),
        ),
        const SizedBox(height: 8),
        SizedBox(
          height: MediaQuery.sizeOf(context).height * 0.45,
          child: list.isEmpty
              ? Center(child: Text('No country found', style: TextStyle(color: AppColors.textMuted)))
              : ListView.builder(
                  keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
                  itemCount: list.length,
                  itemBuilder: (context, i) {
                    final c = list[i];
                    return ListTile(
                      leading: Text(c.flag, style: const TextStyle(fontSize: 22)),
                      title: Text(c.name),
                      trailing: Text('+${c.dialCode}', style: TextStyle(color: AppColors.textMuted, fontWeight: FontWeight.w600)),
                      onTap: () => Navigator.of(context).pop(c),
                    );
                  },
                ),
        ),
      ],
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
        border: UnderlineInputBorder(borderSide: BorderSide(color: AppColors.divider)),
        enabledBorder: UnderlineInputBorder(borderSide: BorderSide(color: AppColors.divider, width: 1.2)),
        focusedBorder: UnderlineInputBorder(borderSide: BorderSide(color: AppColors.text, width: 2)),
      ),
    );
  }
}
