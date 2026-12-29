import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/network/api_exception.dart';
import '../../../core/services/location_service.dart';
import '../../../shared/widgets/filters.dart';
import '../../../core/theme/app_colors.dart';
import '../../../shared/widgets/car_header.dart';
import '../../../shared/widgets/paged_list.dart';
import '../../../shared/widgets/state_views.dart';
import '../application/trips_providers.dart';
import '../data/models/trip.dart';
import '../data/trips_repository.dart';
import 'widgets/trip_row.dart';

/// Trips list. A driver sees only their own trips; Police see every Abasare trip.
class TripsScreen extends ConsumerStatefulWidget {
  const TripsScreen({super.key, this.ownTrips = false});

  final bool ownTrips;

  @override
  ConsumerState<TripsScreen> createState() => _TripsScreenState();
}

class _TripsScreenState extends ConsumerState<TripsScreen> {
  String _status = '';
  String _period = '';
  String _search = '';

  static const _statuses = {'': 'All', 'active': 'In progress', 'finished': 'Finished'};
  static const _periods = {'': 'Any time', 'today': 'Today', 'week': 'This Week', 'month': 'This Month'};

  int _version = 0;

  /// True when finished; the row then shows the celebration.
  Future<bool> _finish(Trip trip) async {
    try {
      final pos = await LocationService.current().timeout(const Duration(seconds: 3), onTimeout: () => null);
      await ref.read(tripsRepositoryProvider).finish(trip.id, lat: pos?.latitude, lng: pos?.longitude);
      ref.invalidate(driverHomeProvider);
      return true;
    } catch (e) {
      if (mounted) AppSnack.show(context, errorMessage(e), error: true);
      return false;
    } finally {
      if (mounted) {
        setState(() => _version++);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final home = widget.ownTrips ? ref.watch(driverHomeProvider).value : null;
    final homeKey = home == null ? '' : '${home.activeTrip?.id}-${home.counts['total']}';
    final repo = ref.watch(tripsRepositoryProvider);
    return Scaffold(
      appBar: AppBar(toolbarHeight: 0, backgroundColor: AppColors.sand),
      body: PagedList<Trip>(
        // a driver's list reloads when a trip starts or ends (home data changes)
        key: ValueKey('$_status|$_period|$_search|$_version|$homeKey'),
        padding: const EdgeInsets.only(bottom: 100),
        grouped: true,
        header: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            CarHeader(
              title: widget.ownTrips ? 'My trips' : 'Abasare trips',
              subtitle: widget.ownTrips ? 'Every trip you recorded' : 'Trips recorded by Abasare drivers',
            ),
            Container(
              color: AppColors.sand,
              child: Container(
                width: double.infinity,
                decoration: BoxDecoration(
                  color: AppColors.surface,
                  borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
                ),
                padding: const EdgeInsets.only(top: 20, bottom: 4),
                child: Column(
                  children: [
                    if (!widget.ownTrips) ...[
                      SearchBox(hint: 'Plate, client phone or driver', onChanged: (v) => setState(() => _search = v)),
                      const SizedBox(height: 12),
                    ],
                    FilterPills<String>(options: _statuses, value: _status, onChanged: (v) => setState(() => _status = v)),
                    const SizedBox(height: 8),
                    FilterPills<String>(options: _periods, value: _period, onChanged: (v) => setState(() => _period = v)),
                    const SizedBox(height: 12),
                  ],
                ),
              ),
            ),
          ],
        ),
        fetch: (page) => repo.list(status: _status, period: _period, search: _search, page: page),
        itemBuilder: (_, t) => Padding(
          padding: const EdgeInsets.symmetric(horizontal: 20),
          child: TripRow(
            boxed: true,
            trip: t,
            showDriver: !widget.ownTrips,
            onFinish: widget.ownTrips && t.active ? () => _finish(t) : null,
          ),
        ),
        empty: const EmptyView(title: 'No trips', icon: Icons.local_taxi_outlined),
      ),
    );
  }
}

