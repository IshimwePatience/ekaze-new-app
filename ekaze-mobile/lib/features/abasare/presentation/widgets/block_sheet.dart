import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../../../../core/theme/app_colors.dart';
import '../../../../shared/widgets/fields.dart';
import '../../../../shared/widgets/option_sheet.dart';
import '../../../../shared/widgets/primary_button.dart';

class BlockRequest {
  const BlockRequest({required this.reason, required this.unit, this.value});

  final String reason;
  final String unit;
  final int? value;
}

/// Ask for the block reason and how long it lasts.
Future<BlockRequest?> showBlockSheet(BuildContext context, String driverName) =>
    showContentSheet<BlockRequest>(context, title: 'Block $driverName', child: const _BlockForm());

class _BlockForm extends StatefulWidget {
  const _BlockForm();

  @override
  State<_BlockForm> createState() => _BlockFormState();
}

class _BlockFormState extends State<_BlockForm> {
  final _reason = TextEditingController();
  final _value = TextEditingController(text: '1');
  String _unit = 'days';

  static const _units = {'hours': 'Hours', 'days': 'Days', 'weeks': 'Weeks', 'months': 'Months', 'indefinite': 'Until lifted'};

  int? get _amount => int.tryParse(_value.text);
  bool get _ready => _reason.text.trim().isNotEmpty && (_unit == 'indefinite' || (_amount ?? 0) > 0);

  @override
  void dispose() {
    _reason.dispose();
    _value.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 8),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          LineField(controller: _reason, label: 'Reason', maxLines: 2, autofocus: true, onChanged: (_) => setState(() {})),
          const SizedBox(height: 20),
          const Text('How long?', style: TextStyle(fontSize: 13.5, color: AppColors.textMuted)),
          const SizedBox(height: 10),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              for (final e in _units.entries)
                ChoiceChip(
                  label: Text(e.value),
                  selected: _unit == e.key,
                  showCheckmark: false,
                  selectedColor: AppColors.primarySoft,
                  onSelected: (_) => setState(() => _unit = e.key),
                ),
            ],
          ),
          if (_unit != 'indefinite')
            LineField(
              controller: _value,
              label: 'Number of ${_units[_unit]!.toLowerCase()}',
              keyboardType: TextInputType.number,
              inputFormatters: [FilteringTextInputFormatter.digitsOnly, LengthLimitingTextInputFormatter(3)],
              onChanged: (_) => setState(() {}),
            ),
          const SizedBox(height: 24),
          PrimaryButton(
            label: 'Block driver',
            color: AppColors.red,
            onPressed: _ready
                ? () => Navigator.of(context).pop(BlockRequest(reason: _reason.text.trim(), unit: _unit, value: _amount))
                : null,
          ),
          const SizedBox(height: 8),
        ],
      ),
    );
  }
}
