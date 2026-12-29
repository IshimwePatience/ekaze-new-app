import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/network/api_exception.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/utils/validators.dart';
import '../../../shared/widgets/fields.dart';
import '../../../shared/widgets/page_header.dart';
import '../../../shared/widgets/primary_button.dart';
import '../../../shared/widgets/state_views.dart';
import '../application/auth_controller.dart';

class LoginScreen extends ConsumerStatefulWidget {
  const LoginScreen({super.key});

  @override
  ConsumerState<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends ConsumerState<LoginScreen> {
  final _phone = TextEditingController();
  final _password = TextEditingController();
  bool _hide = true;
  bool _loading = false;

  bool get _ready => Validators.normalizeRwandaPhone(_phone.text) != null && _password.text.isNotEmpty;

  @override
  void dispose() {
    _phone.dispose();
    _password.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    FocusScope.of(context).unfocus();
    setState(() => _loading = true);
    try {
      await ref.read(authControllerProvider.notifier).login(Validators.normalizeRwandaPhone(_phone.text)!, _password.text);
    } on ApiException catch (e) {
      if (mounted) AppSnack.show(context, e.message, error: true);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(),
      body: ListView(
        children: [
          const PageHeader(title: 'Enter phone number', subtitle: 'Sign in to your Ekaze account'),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 24),
            child: Column(
              children: [
                PhoneField(controller: _phone, autofocus: true, onChanged: (_) => setState(() {})),
                const SizedBox(height: 16),
                TextField(
                  controller: _password,
                  obscureText: _hide,
                  onChanged: (_) => setState(() {}),
                  onSubmitted: (_) => _ready ? _submit() : null,
                  style: const TextStyle(fontSize: 15.5),
                  decoration: InputDecoration(
                    labelText: 'Password',
                    suffixIcon: IconButton(
                      icon: Icon(_hide ? Icons.visibility_outlined : Icons.visibility_off_outlined, color: AppColors.textMuted),
                      onPressed: () => setState(() => _hide = !_hide),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
      bottomNavigationBar: Padding(
        padding: EdgeInsets.only(bottom: MediaQuery.of(context).viewInsets.bottom),
        child: BottomActionBar(
          child: PrimaryButton(label: 'Log in', loading: _loading, onPressed: _ready ? _submit : null),
        ),
      ),
    );
  }
}
