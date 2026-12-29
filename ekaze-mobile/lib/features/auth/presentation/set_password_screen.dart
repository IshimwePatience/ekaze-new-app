import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/network/api_exception.dart';
import '../../../shared/widgets/fields.dart';
import '../../../shared/widgets/page_header.dart';
import '../../../shared/widgets/primary_button.dart';
import '../../../shared/widgets/state_views.dart';
import '../application/auth_controller.dart';

/// First login: replace the temporary password with the person's own password.
class SetPasswordScreen extends ConsumerStatefulWidget {
  const SetPasswordScreen({super.key});

  @override
  ConsumerState<SetPasswordScreen> createState() => _SetPasswordScreenState();
}

class _SetPasswordScreenState extends ConsumerState<SetPasswordScreen> {
  final _password = TextEditingController();
  final _confirm = TextEditingController();
  bool _loading = false;

  @override
  void dispose() {
    _password.dispose();
    _confirm.dispose();
    super.dispose();
  }

  String? get _problem {
    if (_password.text.length < 6) return 'At least 6 characters';
    if (_confirm.text != _password.text) return 'The two passwords must match';
    return null;
  }

  Future<void> _submit() async {
    setState(() => _loading = true);
    try {
      await ref.read(authControllerProvider.notifier).setPassword(_password.text);
      if (mounted) AppSnack.show(context, 'Your password is set.');
    } on ApiException catch (e) {
      if (mounted) AppSnack.show(context, e.message, error: true);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        automaticallyImplyLeading: false,
        actions: [
          TextButton(onPressed: () => ref.read(authControllerProvider.notifier).signOut(), child: const Text('Sign out')),
        ],
      ),
      body: ListView(
        children: [
          const PageHeader(
            title: 'Create your password',
            subtitle: 'You signed in with a temporary password. Choose your own password to secure your account.',
          ),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 24),
            child: Column(children: [
              LineField(controller: _password, label: 'New password', obscure: true, onChanged: (_) => setState(() {})),
              LineField(controller: _confirm, label: 'Confirm password', obscure: true, onChanged: (_) => setState(() {})),
              const SizedBox(height: 12),
              if (_password.text.isNotEmpty && _problem != null)
                Align(alignment: Alignment.centerLeft, child: Text(_problem!, style: const TextStyle(color: Colors.redAccent))),
            ]),
          ),
        ],
      ),
      bottomNavigationBar: Padding(
        padding: EdgeInsets.only(bottom: MediaQuery.of(context).viewInsets.bottom),
        child: BottomActionBar(
          child: PrimaryButton(label: 'Save password', loading: _loading, onPressed: _problem == null ? _submit : null),
        ),
      ),
    );
  }
}
