import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/network/api_exception.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/utils/validators.dart';
import '../../../shared/widgets/fields.dart';
import '../../../shared/widgets/filters.dart';
import '../../../shared/widgets/info_card.dart';
import '../../../shared/widgets/option_sheet.dart';
import '../../../shared/widgets/page_header.dart';
import '../../../shared/widgets/primary_button.dart';
import '../../../shared/widgets/state_views.dart';
import '../application/officers_providers.dart';
import '../data/models/police_officer.dart';
import '../data/officers_repository.dart';
import '../../../shared/widgets/classic_refresh.dart';

/// Police admin: add, edit, suspend and delete police (names, phone, email only).
class OfficersScreen extends ConsumerStatefulWidget {
  const OfficersScreen({super.key});

  @override
  ConsumerState<OfficersScreen> createState() => _OfficersScreenState();
}

enum _Action { edit, suspend, activate, delete }

class _OfficersScreenState extends ConsumerState<OfficersScreen> {
  bool _active = true;

  OfficersRepository get _repo => ref.read(officersRepositoryProvider);

  Future<void> _run(Future<String> Function() action) async {
    try {
      final msg = await action();
      if (mounted) AppSnack.show(context, msg);
      ref.invalidate(officersProvider);
    } catch (e) {
      if (mounted) AppSnack.show(context, errorMessage(e), error: true);
    }
  }

  Future<void> _form([PoliceOfficer? o]) async {
    final r = await showContentSheet<_OfficerInput>(
      context,
      title: o == null ? 'Add police' : 'Edit police',
      child: _OfficerForm(officer: o),
    );
    if (r == null) return;
    await _run(() => o == null
        ? _repo.create(name: r.name, phone: r.phone, email: r.email)
        : _repo.update(o.id, name: r.name, phone: r.phone, email: r.email ?? ''));
  }

  Future<void> _actions(PoliceOfficer o) async {
    final a = await showOptionSheet<_Action>(context, title: o.name, options: [
      const SheetOption(value: _Action.edit, label: 'Edit', icon: Icons.edit_outlined),
      if (o.active)
        const SheetOption(value: _Action.suspend, label: 'Suspend', icon: Icons.pause_circle_outline)
      else
        const SheetOption(value: _Action.activate, label: 'Activate', icon: Icons.play_circle_outline),
      const SheetOption(value: _Action.delete, label: 'Delete', icon: Icons.delete_outline, danger: true),
    ]);
    if (!mounted || a == null) return;
    switch (a) {
      case _Action.edit:
        await _form(o);
      case _Action.suspend:
        await _run(() => _repo.update(o.id, status: 'suspended'));
      case _Action.activate:
        await _run(() => _repo.update(o.id, status: 'active'));
      case _Action.delete:
        final ok = await showDialog<bool>(
          context: context,
          builder: (ctx) => AlertDialog(
            title: Text('Delete ${o.name}?'),
            content: const Text('This cannot be undone.'),
            actions: [
              TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
              TextButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Delete', style: TextStyle(color: AppColors.red))),
            ],
          ),
        );
        if (ok == true) await _run(() => _repo.delete(o.id));
    }
  }

  @override
  Widget build(BuildContext context) {
    final officers = ref.watch(officersProvider);
    return Scaffold(
      appBar: AppBar(),
      body: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const PageHeader(title: 'Police officers'),
          FilterPills<bool>(options: const {true: 'Active', false: 'Suspended'}, value: _active, onChanged: (v) => setState(() => _active = v)),
          const SizedBox(height: 12),
          Expanded(
            child: officers.when(
              loading: () => const LoadingView(),
              error: (e, _) => ErrorView(message: errorMessage(e), onRetry: () => ref.invalidate(officersProvider)),
              data: (list) {
                final shown = list.where((o) => o.active == _active).toList();
                if (shown.isEmpty) return const EmptyView(title: 'No police officers', icon: Icons.local_police_outlined);
                return ClassicRefresh(
                  onRefresh: () => ref.refresh(officersProvider.future),
                  child: ListView(
                    padding: const EdgeInsets.fromLTRB(20, 0, 20, 100),
                    children: [
                      for (final o in shown)
                        InfoCard(
                          onTap: o.isAdmin ? null : () => _actions(o),
                          child: Row(
                            children: [
                              const CircleAvatar(
                                radius: 22,
                                backgroundColor: AppColors.primarySoft,
                                child: Icon(Icons.local_police_outlined, color: AppColors.primary),
                              ),
                              const SizedBox(width: 14),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(o.name, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600)),
                                    const SizedBox(height: 3),
                                    Text([o.phone, o.email].whereType<String>().where((s) => s.isNotEmpty).join(' · '),
                                        style: const TextStyle(fontSize: 12.5, color: AppColors.textMuted)),
                                  ],
                                ),
                              ),
                              if (o.isAdmin)
                                const Text('Admin', style: TextStyle(color: AppColors.primary, fontWeight: FontWeight.w700))
                              else
                                const Icon(Icons.more_vert, color: AppColors.textMuted),
                            ],
                          ),
                        ),
                    ],
                  ),
                );
              },
            ),
          ),
        ],
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => _form(),
        icon: const Icon(Icons.person_add_alt_1_outlined),
        label: const Text('Add police'),
      ),
    );
  }
}

class _OfficerInput {
  const _OfficerInput(this.name, this.phone, this.email);

  final String name;
  final String phone;
  final String? email;
}

class _OfficerForm extends StatefulWidget {
  const _OfficerForm({this.officer});

  final PoliceOfficer? officer;

  @override
  State<_OfficerForm> createState() => _OfficerFormState();
}

class _OfficerFormState extends State<_OfficerForm> {
  late final _name = TextEditingController(text: widget.officer?.name ?? '');
  late final _phone = TextEditingController(text: _localPhone(widget.officer?.phone));
  late final _email = TextEditingController(text: widget.officer?.email ?? '');

  static String _localPhone(String? p) {
    if (p == null) return '';
    final n = Validators.normalizeRwandaPhone(p);
    return n == null ? p : '0${n.substring(4)}';
  }

  String? get _phoneValue => Validators.normalizeRwandaPhone(_phone.text);
  bool get _emailOk => _email.text.trim().isEmpty || RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$').hasMatch(_email.text.trim());
  bool get _ready => _name.text.trim().isNotEmpty && _phoneValue != null && _emailOk;

  @override
  void dispose() {
    _name.dispose();
    _phone.dispose();
    _email.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 8),
      child: Column(
        children: [
          LineField(controller: _name, label: 'Names', textCapitalization: TextCapitalization.words, onChanged: (_) => setState(() {})),
          const SizedBox(height: 16),
          PhoneField(controller: _phone, onChanged: (_) => setState(() {})),
          LineField(controller: _email, label: 'Email', keyboardType: TextInputType.emailAddress, onChanged: (_) => setState(() {})),
          const SizedBox(height: 12),
          if (widget.officer == null)
            const Text('A password is created for them. They set their own password on first login.',
                style: TextStyle(fontSize: 12, color: AppColors.textMuted)),
          const SizedBox(height: 20),
          PrimaryButton(
            label: 'Save',
            onPressed: _ready
                ? () => Navigator.of(context).pop(_OfficerInput(_name.text.trim(), _phoneValue!, _email.text.trim().isEmpty ? null : _email.text.trim()))
                : null,
          ),
          const SizedBox(height: 8),
        ],
      ),
    );
  }
}
