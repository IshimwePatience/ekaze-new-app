import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/network/api_exception.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/utils/formatters.dart';
import '../../../shared/widgets/car_header.dart';
import '../../../shared/widgets/stat_tile.dart';
import '../../../shared/widgets/state_views.dart';
import '../../shell/home_tab.dart';
import '../application/trips_providers.dart';
import '../data/models/trip.dart';
import '../../../shared/widgets/classic_refresh.dart';

/// Abasare driver home: Green / Red status, the trip in progress, and Start trip.
class DriverHomeScreen extends ConsumerStatefulWidget {
  const DriverHomeScreen({super.key});

  @override
  ConsumerState<DriverHomeScreen> createState() => _DriverHomeScreenState();
}

class _DriverHomeScreenState extends ConsumerState<DriverHomeScreen> {
  void _openTrip() => ref.read(homeTabProvider.notifier).go(driverTripsTab);

  Future<void> _startTrip() async {
    final started = await context.push<bool>('/trip/start');
    if (started == true) ref.invalidate(driverHomeProvider);
  }

  @override
  Widget build(BuildContext context) {
    final home = ref.watch(driverHomeProvider);
    return Scaffold(
      body: SafeArea(
        child: home.when(
          loading: () => const LoadingView(),
          error: (e, _) => ErrorView(message: errorMessage(e), onRetry: () => ref.invalidate(driverHomeProvider)),
          data: (h) => ClassicRefresh(
            onRefresh: () => ref.refresh(driverHomeProvider.future),
            child: ListView(
              padding: const EdgeInsets.fromLTRB(20, 16, 20, 24),
              children: [
                Text('Hello, ${h.name.split(' ').first}',
                    style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w800, letterSpacing: -0.6)),
                if (h.bar != null)
                  Padding(
                    padding: const EdgeInsets.only(top: 4),
                    child: Text(h.bar!.name, style: const TextStyle(fontSize: 14, color: AppColors.textMuted)),
                  ),
                const SizedBox(height: 20),
                _WorkStatusCard(home: h),
                const SizedBox(height: 16),
                if (h.activeTrip != null)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 12),
                    child: CarActionCard(
                      title: 'Trip in progress',
                      subtitle: '${h.activeTrip!.plate} · since ${Formatters.time(h.activeTrip!.startedAt)}',
                      actionLabel: 'Open trip',
                      onTap: _openTrip,
                    ),
                  )
                else
                  Padding(
                    padding: const EdgeInsets.only(bottom: 12),
                    child: CarActionCard(
                      title: 'Start trip',
                      subtitle: h.blocked ? 'You are blocked and cannot start trips.' : 'Plate photo and client phone number',
                      onTap: h.blocked ? null : _startTrip,
                    ),
                  ),
                const SizedBox(height: 8),
                const Text('My trips', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w800)),
                const SizedBox(height: 12),
                StatGrid(
                  children: [
                    StatTile(label: 'Today', value: '${h.counts['today'] ?? 0}'),
                    StatTile(label: 'This Week', value: '${h.counts['week'] ?? 0}'),
                    StatTile(label: 'This Month', value: '${h.counts['month'] ?? 0}'),
                    StatTile(label: 'All trips', value: '${h.counts['total'] ?? 0}'),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _WorkStatusCard extends StatelessWidget {
  const _WorkStatusCard({required this.home});

  final DriverHome home;

  @override
  Widget build(BuildContext context) {
    final blocked = home.blocked;
    final color = blocked ? AppColors.red : AppColors.green;
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(color: color, borderRadius: BorderRadius.circular(24)),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(children: [
            Icon(blocked ? Icons.block : Icons.check_circle, color: Colors.white, size: 30),
            const SizedBox(width: 10),
            Text(blocked ? 'Blocked' : 'Allowed to work',
                style: const TextStyle(color: Colors.white, fontSize: 19, fontWeight: FontWeight.w800)),
          ]),
          const SizedBox(height: 8),
          if (!blocked)
            const Text('You can work as Umusare and record trips.', style: TextStyle(color: Colors.white, fontSize: 13.5))
          else ...[
            Text('By ${Formatters.byRole(home.blockedByRole)} · ${Formatters.blockUntil(home.blockedUntil)}',
                style: const TextStyle(color: Colors.white, fontSize: 13.5, fontWeight: FontWeight.w600)),
            if (home.blockReason != null && home.blockReason!.isNotEmpty)
              Padding(
                padding: const EdgeInsets.only(top: 6),
                child: Text('Reason: ${home.blockReason}', style: const TextStyle(color: Colors.white, fontSize: 13.5)),
              ),
          ],
        ],
      ),
    );
  }
}
