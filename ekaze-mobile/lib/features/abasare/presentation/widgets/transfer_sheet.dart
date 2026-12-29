import 'package:flutter/material.dart';

import '../../../../core/network/api_exception.dart';
import '../../../../shared/models/named_ref.dart';
import '../../../../shared/widgets/fields.dart';
import '../../../../shared/widgets/option_sheet.dart';
import '../../../../shared/widgets/primary_button.dart';
import '../../../../shared/widgets/state_views.dart';

class TransferRequest {
  const TransferRequest({required this.toBarId, this.reason});

  final int toBarId;
  final String? reason;
}

/// Pick the Bar the driver moves to.
Future<TransferRequest?> showTransferSheet(
  BuildContext context, {
  required String driverName,
  required int? currentBarId,
  required Future<List<NamedRef>> Function() loadBars,
}) =>
    showContentSheet<TransferRequest>(
      context,
      title: 'Transfer $driverName',
      child: _TransferForm(currentBarId: currentBarId, loadBars: loadBars),
    );

class _TransferForm extends StatefulWidget {
  const _TransferForm({required this.currentBarId, required this.loadBars});

  final int? currentBarId;
  final Future<List<NamedRef>> Function() loadBars;

  @override
  State<_TransferForm> createState() => _TransferFormState();
}

class _TransferFormState extends State<_TransferForm> {
  late final Future<List<NamedRef>> _bars = widget.loadBars();
  final _reason = TextEditingController();
  int? _selected;

  @override
  void dispose() {
    _reason.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<List<NamedRef>>(
      future: _bars,
      builder: (context, snap) {
        if (snap.hasError) return ErrorView(message: errorMessage(snap.error!));
        if (!snap.hasData) return const SizedBox(height: 160, child: LoadingView());
        final bars = snap.data!.where((b) => b.id != widget.currentBarId).toList();
        if (bars.isEmpty) return const EmptyView(title: 'No other Bar to transfer to');
        return Column(
          children: [
            for (final b in bars)
              Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: OptionCard(label: b.name, selected: _selected == b.id, onTap: () => setState(() => _selected = b.id)),
              ),
            LineField(controller: _reason, label: 'Reason (optional)'),
            const SizedBox(height: 24),
            PrimaryButton(
              label: 'Transfer',
              onPressed: _selected == null
                  ? null
                  : () => Navigator.of(context).pop(TransferRequest(toBarId: _selected!, reason: _reason.text.trim())),
            ),
            const SizedBox(height: 8),
          ],
        );
      },
    );
  }
}
