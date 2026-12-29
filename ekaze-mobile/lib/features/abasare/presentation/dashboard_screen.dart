import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/network/api_exception.dart';
import '../../../core/theme/app_colors.dart';
import '../../../shared/widgets/ekaze_logo.dart';
import '../../../shared/widgets/info_card.dart';
import '../../../shared/widgets/stat_tile.dart';
import '../../../shared/widgets/state_views.dart';
import '../application/abasare_providers.dart';
import '../data/abasare_repository.dart';
import '../data/models/abasare_stats.dart';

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
      body: SafeArea(
        child: RefreshIndicator(
          onRefresh: () => ref.refresh(abasareStatsProvider(_period).future),
          child: ListView(
            padding: const EdgeInsets.only(bottom: 24),
            children: [
              const Padding(padding: EdgeInsets.fromLTRB(24, 12, 24, 4), child: Align(alignment: Alignment.centerLeft, child: EkazeLogo(height: 30))),
              const Padding(
                padding: EdgeInsets.fromLTRB(24, 12, 24, 16),
                child: Text('Dashboard', style: TextStyle(fontSize: 30, fontWeight: FontWeight.w800, letterSpacing: -0.6)),
              ),
              PeriodSelector(value: _period, onChanged: (p) => setState(() => _period = p)),
              const SizedBox(height: 16),
              stats.when(
                loading: () => const SizedBox(height: 300, child: LoadingView()),
                error: (e, _) => ErrorView(message: errorMessage(e), onRetry: () => ref.invalidate(abasareStatsProvider(_period))),
                data: (s) => _StatsBody(stats: s, isPolice: isPolice),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _StatsBody extends StatelessWidget {
  const _StatsBody({required this.stats, required this.isPolice});

  final AbasareStats stats;
  final bool isPolice;

  Widget _grid(List<Widget> tiles) => GridView.count(
        crossAxisCount: 2,
        shrinkWrap: true,
        physics: const NeverScrollableScrollPhysics(),
        padding: const EdgeInsets.symmetric(horizontal: 20),
        mainAxisSpacing: 12,
        crossAxisSpacing: 12,
        childAspectRatio: 1.45,
        children: tiles,
      );

  Widget _title(String t) => Padding(
        padding: const EdgeInsets.fromLTRB(24, 24, 24, 12),
        child: Text(t, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w800)),
      );

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _grid([
          StatTile(label: 'Abasare', value: '${stats.total('drivers')}', caption: '+${stats.total('registered_in_period')} new'),
          StatTile(label: 'Allowed (Green)', value: '${stats.total('allowed')}', color: AppColors.green),
          StatTile(
            label: 'Blocked (Red)',
            value: '${stats.total('blocked')}',
            color: AppColors.red,
            caption: 'Police ${stats.total('blocked_by_police')} · Bar ${stats.total('blocked_by_bar')}',
          ),
          if (isPolice)
            StatTile(label: 'Bars', value: '${stats.total('bars')}')
          else
            StatTile(label: 'Transfers', value: '${stats.period('transfers')}'),
        ]),
        _title('Activity'),
        _grid([
          StatTile(label: 'Blocks', value: '${stats.period('blocks')}', caption: 'Police ${stats.period('police_blocks')} · Bar ${stats.period('bar_blocks')}'),
          StatTile(label: 'Blocks lifted', value: '${stats.period('unblocks')}'),
          if (isPolice) StatTile(label: 'Transfers', value: '${stats.period('transfers')}'),
          if (stats.hasTrips) ...[
            StatTile(label: 'Trips', value: '${stats.trips('trips_in_period')}'),
            StatTile(label: 'Trips now', value: '${stats.trips('active_trips')}', color: AppColors.primary),
            StatTile(label: 'Street reports', value: '${stats.trips('reports_in_period')}'),
          ],
        ]),
        if (isPolice && stats.bars.isNotEmpty) ...[
          _title('Bars'),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 20),
            child: Column(
              children: [
                for (final b in stats.bars)
                  InfoCard(
                    child: Row(
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(b.name, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w600)),
                              const SizedBox(height: 4),
                              Text('${b.drivers} Abasare', style: const TextStyle(color: AppColors.textMuted)),
                            ],
                          ),
                        ),
                        _Count(value: b.allowed, color: AppColors.green),
                        const SizedBox(width: 8),
                        _Count(value: b.blocked, color: AppColors.red),
                      ],
                    ),
                  ),
              ],
            ),
          ),
        ],
      ],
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
