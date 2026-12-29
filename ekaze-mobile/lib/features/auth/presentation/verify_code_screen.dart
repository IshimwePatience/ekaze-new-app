import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/network/api_exception.dart';
import '../../../core/theme/app_colors.dart';
import '../../../shared/widgets/page_header.dart';
import '../../../shared/widgets/primary_button.dart';
import '../../../shared/widgets/state_views.dart';
import '../application/auth_controller.dart';

/// 6-digit login code sent by SMS / email.
class VerifyCodeScreen extends ConsumerStatefulWidget {
  const VerifyCodeScreen({super.key});

  @override
  ConsumerState<VerifyCodeScreen> createState() => _VerifyCodeScreenState();
}

class _VerifyCodeScreenState extends ConsumerState<VerifyCodeScreen> {
  final _code = TextEditingController();
  bool _loading = false;
  int _wait = 30;
  Timer? _timer;

  @override
  void initState() {
    super.initState();
    _startTimer();
  }

  @override
  void dispose() {
    _timer?.cancel();
    _code.dispose();
    super.dispose();
  }

  void _startTimer() {
    _wait = 30;
    _timer?.cancel();
    _timer = Timer.periodic(const Duration(seconds: 1), (t) {
      if (!mounted) return;
      setState(() => _wait--);
      if (_wait <= 0) t.cancel();
    });
  }

  Future<void> _submit() async {
    if (_code.text.length != 6 || _loading) return;
    setState(() => _loading = true);
    try {
      await ref.read(authControllerProvider.notifier).verifyCode(_code.text);
    } on ApiException catch (e) {
      _code.clear();
      if (mounted) AppSnack.show(context, e.message, error: true);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _resend() async {
    try {
      await ref.read(authControllerProvider.notifier).resendCode();
      if (mounted) AppSnack.show(context, 'A new code was sent.');
      setState(_startTimer);
    } on ApiException catch (e) {
      if (mounted) AppSnack.show(context, e.message, error: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final message = ref.watch(authControllerProvider).codeMessage;
    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) ref.read(authControllerProvider.notifier).cancelCode();
      },
      child: Scaffold(
        appBar: AppBar(
          leading: BackButton(onPressed: () => ref.read(authControllerProvider.notifier).cancelCode()),
        ),
        body: ListView(
          children: [
            PageHeader(title: 'Enter the code', subtitle: message ?? 'We sent a 6-digit code to your phone.'),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 24),
              child: TextField(
                controller: _code,
                autofocus: true,
                keyboardType: TextInputType.number,
                textAlign: TextAlign.center,
                inputFormatters: [FilteringTextInputFormatter.digitsOnly, LengthLimitingTextInputFormatter(6)],
                style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w700, letterSpacing: 14),
                decoration: const InputDecoration(hintText: '······'),
                onChanged: (v) {
                  setState(() {});
                  if (v.length == 6) _submit();
                },
              ),
            ),
            const SizedBox(height: 16),
            Center(
              child: _wait > 0
                  ? Text('Send a new code in $_wait s', style: const TextStyle(color: AppColors.textMuted))
                  : TextButton(onPressed: _resend, child: const Text('Send a new code')),
            ),
          ],
        ),
        bottomNavigationBar: Padding(
          padding: EdgeInsets.only(bottom: MediaQuery.of(context).viewInsets.bottom),
          child: BottomActionBar(
            child: PrimaryButton(label: 'Confirm', loading: _loading, onPressed: _code.text.length == 6 ? _submit : null),
          ),
        ),
      ),
    );
  }
}
