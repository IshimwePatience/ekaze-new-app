import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/network/api_exception.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/utils/formatters.dart';
import '../../../shared/widgets/rows.dart';
import '../../settings/presentation/settings_screen.dart';
import '../../../shared/widgets/state_views.dart';
import '../application/abasare_providers.dart';
import '../data/abasare_repository.dart';
import '../data/models/abasare_driver.dart';
import 'widgets/block_sheet.dart';
import 'widgets/driver_tile.dart';
import 'widgets/transfer_sheet.dart';

/// One Abasare: Green/Red status, Block / Lift block / Transfer, and history.
class DriverDetailScreen extends ConsumerStatefulWidget {
  const DriverDetailScreen({super.key, required this.driverId});

  final int driverId;

  @override
  ConsumerState<DriverDetailScreen> createState() => _DriverDetailScreenState();
}

class _DriverDetailScreenState extends ConsumerState<DriverDetailScreen> {
  bool _busy = false;

  AbasareRepository get _repo => ref.read(abasareRepositoryProvider);
  AbasareScope get _scope => ref.read(abasareScopeProvider);

  Future<void> _run(Future<String> Function() action) async {
    setState(() => _busy = true);
    try {
      final msg = await action();
      if (mounted) AppSnack.show(context, msg);
      ref.invalidate(driverDetailProvider(widget.driverId));
      ref.read(driversVersionProvider.notifier).bump();
    } catch (e) {
      if (mounted) AppSnack.show(context, errorMessage(e), error: true);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _block(AbasareDriver d) async {
    final req = await showBlockSheet(context, d.name);
    if (req == null) return;
    await _run(() => _repo.block(_scope, d.id, reason: req.reason, unit: req.unit, value: req.value));
  }

  Future<void> _unblock(AbasareDriver d) => _run(() => _repo.unblock(_scope, d.id));

  Future<void> _transfer(AbasareDriver d) async {
    final req = await showTransferSheet(
      context,
      driverName: d.name,
      currentBarId: d.bar?.id,
      loadBars: () => _repo.bars(_scope),
    );
    if (req == null) return;
    await _run(() => _repo.transfer(_scope, d.id, toBarId: req.toBarId, reason: req.reason));
  }

  @override
  Widget build(BuildContext context) {
    final detail = ref.watch(driverDetailProvider(widget.driverId));
    return Scaffold(
      appBar: AppBar(),
      body: detail.when(
        loading: () => const LoadingView(),
        error: (e, _) => ErrorView(message: errorMessage(e), onRetry: () => ref.invalidate(driverDetailProvider(widget.driverId))),
        data: (dd) {
          final d = dd.driver;
          final status = d.blocked
              ? 'Blocked by ${Formatters.byRole(d.blockedByRole)} · ${Formatters.blockUntil(d.blockedUntil)}'
              : 'Allowed to work';
          return ListView(
            padding: const EdgeInsets.fromLTRB(20, 0, 20, 32),
            children: [
              Row(
                children: [
                  DriverStatusAvatar(driver: d, size: 60),
                  const SizedBox(width: 16),
                  Expanded(child: Text(d.name, style: const TextStyle(fontSize: 19, fontWeight: FontWeight.w700))),
                ],
              ),
              const SizedBox(height: 20),
              // Details: same rows as a trip's details
              SettingsGroup(children: [
                StepRow(
                  label: 'Status',
                  value: status,
                  state: d.blocked ? StepStatus.current : StepStatus.done,
                  boxed: true,
                ),
                if (d.blocked && d.blockReason != null && d.blockReason!.isNotEmpty)
                  StepRow(label: 'Reason', value: d.blockReason, state: StepStatus.done, boxed: true),
                StepRow(label: 'Bar', value: d.bar?.name ?? 'No Bar', state: StepStatus.done, boxed: true),
                if (d.phone != null) StepRow(label: 'Phone', value: d.phone, state: StepStatus.done, boxed: true),
                if (d.nationalId != null) StepRow(label: 'National ID', value: d.nationalId, state: StepStatus.done, boxed: true),
                if (d.licence != null) StepRow(label: 'Driving licence', value: d.licence, state: StepStatus.done, boxed: true),
              ]),
              const SizedBox(height: 20),
              // Actions as words, like Settings
              SettingsGroup(children: [
                if (d.blocked)
                  SettingsTile(
                    title: 'Lift block',
                    subtitle: 'Allow this driver to work again',
                    icon: Icons.check_circle_outline,
                    color: AppColors.surfaceMuted,
                    onTap: _busy ? null : () => _unblock(d),
                  )
                else
                  SettingsTile(
                    title: 'Block',
                    subtitle: 'Stop this driver from working',
                    icon: Icons.block,
                    danger: true,
                    color: AppColors.surfaceMuted,
                    onTap: _busy ? null : () => _block(d),
                  ),
                SettingsTile(
                  title: 'Transfer to another Bar',
                  subtitle: d.blocked ? 'A blocked driver cannot be transferred' : null,
                  icon: Icons.swap_horiz,
                  color: AppColors.surfaceMuted,
                  onTap: _busy || d.blocked ? null : () => _transfer(d),
                ),
              ]),
              const SizedBox(height: 28),
              const Text('Block & transfer history', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
              const SizedBox(height: 12),
              if (dd.history.isEmpty)
                Text('Nothing yet.', style: TextStyle(color: AppColors.textMuted))
              else
                SettingsGroup(children: [for (final h in dd.history) _HistoryItem(log: h)]),
            ],
          );
        },
      ),
    );
  }
}

class _HistoryItem extends StatelessWidget {
  const _HistoryItem({required this.log});

  final StatusLog log;

  @override
  Widget build(BuildContext context) {
    final (icon, color, title) = switch (log.action) {
      'block' => (Icons.block, AppColors.red, 'Blocked · ${Formatters.blockUntil(log.blockedUntil)}'),
      'unblock' => (Icons.check_circle_outline, AppColors.green, 'Block lifted'),
      _ => (Icons.swap_horiz, AppColors.primary, 'Transferred ${log.from?.name ?? ''} → ${log.to?.name ?? ''}'),
    };
    final by = '${Formatters.byRole(log.byRole)}${log.byName != null ? ' · ${log.byName}' : ''} · ${Formatters.dateTime(log.createdAt)}';
    return SettingsTile(
      title: title,
      subtitle: log.reason != null && log.reason!.isNotEmpty ? '${log.reason}\n$by' : by,
      leading: Icon(icon, color: color),
      color: AppColors.surfaceMuted,
    );
  }
}
