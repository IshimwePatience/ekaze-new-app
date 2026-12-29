import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/network/api_exception.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/utils/formatters.dart';
import '../../../shared/widgets/info_card.dart';
import '../../../shared/widgets/primary_button.dart';
import '../../../shared/widgets/status_badge.dart';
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
          return ListView(
            padding: const EdgeInsets.fromLTRB(20, 0, 20, 24),
            children: [
              Row(
                children: [
                  DriverAvatar(name: d.name, photo: d.photo, radius: 32),
                  const SizedBox(width: 16),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(d.name, style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w800)),
                        const SizedBox(height: 6),
                        StatusBadge(blocked: d.blocked, large: true),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 20),
              InfoCard(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    InfoLine(icon: Icons.storefront_outlined, text: d.bar?.name ?? 'No Bar', bold: true),
                    if (d.phone != null) InfoLine(icon: Icons.phone_outlined, text: d.phone!),
                    if (d.nationalId != null) InfoLine(icon: Icons.badge_outlined, text: 'ID ${d.nationalId}'),
                    if (d.licence != null) InfoLine(icon: Icons.credit_card_outlined, text: 'Licence ${d.licence}'),
                  ],
                ),
              ),
              if (d.blocked)
                InfoCard(
                  color: AppColors.redSoft,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('Blocked by ${Formatters.byRole(d.blockedByRole)}',
                          style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: AppColors.red)),
                      InfoLine(icon: Icons.event_outlined, text: Formatters.blockUntil(d.blockedUntil), color: AppColors.red),
                      if (d.blockReason != null) InfoLine(icon: Icons.notes, text: d.blockReason!, color: AppColors.red),
                    ],
                  ),
                ),
              const SizedBox(height: 8),
              if (d.blocked)
                PrimaryButton(label: 'Lift block', color: AppColors.green, loading: _busy, onPressed: () => _unblock(d))
              else
                PrimaryButton(label: 'Block', color: AppColors.red, loading: _busy, onPressed: () => _block(d)),
              const SizedBox(height: 10),
              PrimaryButton(
                label: 'Transfer to another Bar',
                color: AppColors.surfaceMuted,
                textColor: AppColors.text,
                onPressed: _busy || d.blocked ? null : () => _transfer(d),
              ),
              if (d.blocked)
                const Padding(
                  padding: EdgeInsets.only(top: 6),
                  child: Text('A blocked driver cannot be transferred.', style: TextStyle(fontSize: 13, color: AppColors.textMuted)),
                ),
              const SizedBox(height: 24),
              const Text('Block & transfer history', style: TextStyle(fontSize: 20, fontWeight: FontWeight.w800)),
              const SizedBox(height: 12),
              if (dd.history.isEmpty)
                const Text('Nothing yet.', style: TextStyle(color: AppColors.textMuted))
              else
                for (final h in dd.history) _HistoryItem(log: h),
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
    return InfoCard(
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, color: color),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title, style: const TextStyle(fontSize: 15.5, fontWeight: FontWeight.w600)),
                if (log.reason != null && log.reason!.isNotEmpty)
                  Padding(padding: const EdgeInsets.only(top: 3), child: Text(log.reason!)),
                Padding(
                  padding: const EdgeInsets.only(top: 3),
                  child: Text(
                    '${Formatters.byRole(log.byRole)}${log.byName != null ? ' · ${log.byName}' : ''} · ${Formatters.dateTime(log.createdAt)}',
                    style: const TextStyle(fontSize: 13, color: AppColors.textMuted),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
