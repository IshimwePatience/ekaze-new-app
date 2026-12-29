import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/network/api_exception.dart';
import '../../../core/services/location_service.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/utils/formatters.dart';
import '../../../shared/widgets/info_card.dart';
import '../../../shared/widgets/primary_button.dart';
import '../../../shared/widgets/stat_tile.dart';
import '../../../shared/widgets/state_views.dart';
import '../application/trips_providers.dart';
import '../data/models/trip.dart';
import '../data/trips_repository.dart';

/// Abasare driver home: Green / Red status, the trip in progress, and Start trip.
class DriverHomeScreen extends ConsumerStatefulWidget {
  const DriverHomeScreen({super.key});

  @override
  ConsumerState<DriverHomeScreen> createState() => _DriverHomeScreenState();
}

class _DriverHomeScreenState extends ConsumerState<DriverHomeScreen> {
  bool _finishing = false;
  Timer? _tick;

  @override
  void initState() {
    super.initState();
    // keeps the trip time up to date
    _tick = Timer.periodic(const Duration(seconds: 30), (_) {
      if (mounted) setState(() {});
    });
  }

  @override
  void dispose() {
    _tick?.cancel();
    super.dispose();
  }

  Future<void> _finish(Trip trip) async {
    setState(() => _finishing = true);
    try {
      final pos = await LocationService.current().timeout(const Duration(seconds: 3), onTimeout: () => null);
      await ref.read(tripsRepositoryProvider).finish(trip.id, lat: pos?.latitude, lng: pos?.longitude);
      if (mounted) AppSnack.show(context, 'Trip finished.');
      ref.invalidate(driverHomeProvider);
    } catch (e) {
      if (mounted) AppSnack.show(context, errorMessage(e), error: true);
    } finally {
      if (mounted) setState(() => _finishing = false);
    }
  }

  Future<void> _startTrip() async {
    final started = await context.push<bool>('/trip/start');
    if (started == true) ref.invalidate(driverHomeProvider);
  }

  @override
  Widget build(BuildContext context) {
    final home = ref.watch(driverHomeProvider);
    final data = home.value;
    return Scaffold(
      body: SafeArea(
        child: home.when(
          loading: () => const LoadingView(),
          error: (e, _) => ErrorView(message: errorMessage(e), onRetry: () => ref.invalidate(driverHomeProvider)),
          data: (h) => RefreshIndicator(
            onRefresh: () => ref.refresh(driverHomeProvider.future),
            child: ListView(
              padding: const EdgeInsets.fromLTRB(20, 16, 20, 24),
              children: [
                Text('Hello, ${h.name.split(' ').first}',
                    style: const TextStyle(fontSize: 30, fontWeight: FontWeight.w800, letterSpacing: -0.6)),
                if (h.bar != null)
                  Padding(
                    padding: const EdgeInsets.only(top: 4),
                    child: Text(h.bar!.name, style: const TextStyle(fontSize: 16, color: AppColors.textMuted)),
                  ),
                const SizedBox(height: 20),
                _WorkStatusCard(home: h),
                const SizedBox(height: 16),
                if (h.activeTrip != null) _ActiveTripCard(trip: h.activeTrip!, finishing: _finishing, onFinish: () => _finish(h.activeTrip!)),
                const SizedBox(height: 8),
                const Text('My trips', style: TextStyle(fontSize: 20, fontWeight: FontWeight.w800)),
                const SizedBox(height: 12),
                GridView.count(
                  crossAxisCount: 2,
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  mainAxisSpacing: 12,
                  crossAxisSpacing: 12,
                  childAspectRatio: 1.6,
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
      bottomNavigationBar: data == null || data.activeTrip != null
          ? null
          : BottomActionBar(
              child: PrimaryButton(label: data.blocked ? 'Blocked: cannot start trips' : 'Start trip', onPressed: data.blocked ? null : _startTrip),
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
                style: const TextStyle(color: Colors.white, fontSize: 24, fontWeight: FontWeight.w800)),
          ]),
          const SizedBox(height: 8),
          if (!blocked)
            const Text('You can work as Umusare and record trips.', style: TextStyle(color: Colors.white, fontSize: 15))
          else ...[
            Text('By ${Formatters.byRole(home.blockedByRole)} · ${Formatters.blockUntil(home.blockedUntil)}',
                style: const TextStyle(color: Colors.white, fontSize: 15, fontWeight: FontWeight.w600)),
            if (home.blockReason != null && home.blockReason!.isNotEmpty)
              Padding(
                padding: const EdgeInsets.only(top: 6),
                child: Text('Reason: ${home.blockReason}', style: const TextStyle(color: Colors.white, fontSize: 15)),
              ),
          ],
        ],
      ),
    );
  }
}

class _ActiveTripCard extends StatelessWidget {
  const _ActiveTripCard({required this.trip, required this.finishing, required this.onFinish});

  final Trip trip;
  final bool finishing;
  final VoidCallback onFinish;

  @override
  Widget build(BuildContext context) {
    final started = DateTime.tryParse(trip.startedAt);
    final minutes = started == null ? null : DateTime.now().difference(started).inMinutes;
    return InfoCard(
      color: AppColors.primarySoft,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text('Trip in progress', style: TextStyle(fontSize: 20, fontWeight: FontWeight.w800)),
          const SizedBox(height: 12),
          PlateText(trip.plate, large: true),
          const SizedBox(height: 6),
          InfoLine(icon: Icons.phone_outlined, text: 'Client ${trip.clientPhone}', bold: true),
          if (trip.code != null) InfoLine(icon: Icons.pin_outlined, text: 'Trip code ${trip.code}'),
          InfoLine(icon: Icons.schedule, text: 'Started ${Formatters.time(trip.startedAt)} · ${Formatters.duration(minutes)}'),
          const SizedBox(height: 16),
          PrimaryButton(label: 'Finish trip', loading: finishing, onPressed: onFinish),
        ],
      ),
    );
  }
}
