import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/network/api_exception.dart';
import '../../../core/theme/app_colors.dart';
import '../../../shared/widgets/peep_header.dart';
import '../../../shared/widgets/rows.dart';
import '../../../shared/widgets/stat_tile.dart';
import '../../../shared/widgets/state_views.dart';
import '../application/abasare_providers.dart';
import '../data/abasare_repository.dart';
import '../data/models/abasare_stats.dart';
import '../../../shared/widgets/classic_refresh.dart';

/// Abasare in the streets: Today / This Week / This Month.
class AbasareDashboardScreen extends ConsumerStatefulWidget {
  const AbasareDashboardScreen({super.key});

  @override
  ConsumerState<AbasareDashboardScreen> createState() => _AbasareDashboardScreenState();
}

class _AbasareDashboardScreenState extends ConsumerState<AbasareDashboardScreen> {
  String _period = 'today';

  @override
  Widget build(BuildContext context) {
    final isPolice = ref.watch(abasareScopeProvider) == AbasareScope.police;
    final stats = ref.watch(abasareStatsProvider(_period));
    return Scaffold(
      backgroundColor: AppColors.surface,
      body: ClassicRefresh(
        onRefresh: () => ref.refresh(abasareStatsProvider(_period).future),
        child: ListView(
          padding: const EdgeInsets.only(bottom: 24),
          children: [
            PeepHeader(
              title: 'Dashboard',
              subtitle: isPolice ? 'Abasare in the streets' : 'Your Abasare in the streets',
              peeps: const [4],
              badge: isPolice ? Icons.local_police_outlined : Icons.storefront_outlined,
            ),
            SheetTop(child: PeriodSelector(value: _period, onChanged: (p) => setState(() => _period = p))),
            stats.when(
              loading: () => const SizedBox(height: 300, child: LoadingView()),
              error: (e, _) => ErrorView(message: errorMessage(e), onRetry: () => ref.invalidate(abasareStatsProvider(_period))),
              data: (s) => _StatsBody(stats: s, isPolice: isPolice),
            ),
          ],
        ),
      ),
    );
  }
}

class _StatsBody extends StatelessWidget {
  const _StatsBody({required this.stats, required this.isPolice});

  final AbasareStats stats;
  final bool isPolice;

  Widget _title(String t) => Padding(
        padding: const EdgeInsets.fromLTRB(4, 24, 4, 4),
        child: Text(t, style: TextStyle(fontSize: 15.5, fontWeight: FontWeight.w800, color: AppColors.text)),
      );

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          _StatRow(
            icon: Icons.groups_outlined,
            color: AppColors.primary,
            label: 'Abasare',
            value: stats.total('drivers'),
            note: '+${stats.total('registered_in_period')} new',
          ),
          _StatRow(icon: Icons.check_circle_outline, color: AppColors.green, label: 'Allowed (Green)', value: stats.total('allowed')),
          _StatRow(
            icon: Icons.block,
            color: AppColors.red,
            label: 'Blocked (Red)',
            value: stats.total('blocked'),
            note: 'Police ${stats.total('blocked_by_police')} · Bar ${stats.total('blocked_by_bar')}',
          ),
          if (isPolice)
            _StatRow(icon: Icons.storefront_outlined, color: AppColors.primary, label: 'Bars', value: stats.total('bars'))
          else
            _StatRow(icon: Icons.swap_horiz, color: AppColors.primary, label: 'Transfers', value: stats.period('transfers')),
          _title('Activity'),
          _StatRow(
            icon: Icons.block,
            color: AppColors.red,
            label: 'Blocks',
            value: stats.period('blocks'),
            note: 'Police ${stats.period('police_blocks')} · Bar ${stats.period('bar_blocks')}',
          ),
          _StatRow(icon: Icons.lock_open, color: AppColors.green, label: 'Blocks lifted', value: stats.period('unblocks')),
          if (isPolice) _StatRow(icon: Icons.swap_horiz, color: AppColors.primary, label: 'Transfers', value: stats.period('transfers')),
          if (stats.hasTrips) ...[
            _StatRow(icon: Icons.local_taxi_outlined, color: AppColors.primary, label: 'Trips', value: stats.trips('trips_in_period')),
            _StatRow(icon: Icons.schedule, color: AppColors.primary, label: 'Trips now', value: stats.trips('active_trips')),
            _StatRow(icon: Icons.photo_camera_outlined, color: AppColors.primary, label: 'Street reports', value: stats.trips('reports_in_period')),
          ],
          if (isPolice && stats.bars.isNotEmpty) ...[
            _title('Bars'),
            for (final b in stats.bars)
              ListRow(
                leading: CircleAvatar(radius: 22, backgroundColor: AppColors.primarySoft, child: const Icon(Icons.storefront_outlined, color: AppColors.primary)),
                title: b.name,
                subtitle: '${b.drivers} Abasare',
                trailing: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    _Count(value: b.allowed, color: AppColors.green),
                    const SizedBox(width: 8),
                    _Count(value: b.blocked, color: AppColors.red),
                  ],
                ),
              ),
          ],
        ],
      ),
    );
  }
}

/// Clean row: round icon, small grey label, big number, optional note on the right.
class _StatRow extends StatelessWidget {
  const _StatRow({required this.icon, required this.color, required this.label, required this.value, this.note});

  final IconData icon;
  final Color color;
  final String label;
  final int value;
  final String? note;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 14),
      decoration: BoxDecoration(border: Border(bottom: BorderSide(color: AppColors.divider))),
      child: Row(
        children: [
          CircleAvatar(radius: 22, backgroundColor: color.withValues(alpha: 0.12), child: Icon(icon, color: color, size: 22)),
          const SizedBox(width: 16),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(label, style: TextStyle(fontSize: 13, color: AppColors.textMuted)),
                const SizedBox(height: 2),
                Text('$value', style: TextStyle(fontSize: 19, fontWeight: FontWeight.w800, color: AppColors.text)),
              ],
            ),
          ),
          if (note != null) Text(note!, style: TextStyle(fontSize: 12.5, color: AppColors.textMuted)),
        ],
      ),
    );
  }
}

class _Count extends StatelessWidget {
  const _Count({required this.value, required this.color});

  final int value;
  final Color color;

  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
        decoration: BoxDecoration(color: color.withValues(alpha: 0.12), borderRadius: BorderRadius.circular(999)),
        child: Text('$value', style: TextStyle(color: color, fontWeight: FontWeight.w800)),
      );
}
