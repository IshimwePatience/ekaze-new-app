import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../shared/widgets/filters.dart';
import '../../../shared/widgets/page_header.dart';
import '../../../shared/widgets/paged_list.dart';
import '../../../shared/widgets/state_views.dart';
import '../data/models/trip.dart';
import '../data/trips_repository.dart';
import 'widgets/trip_card.dart';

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

  @override
  Widget build(BuildContext context) {
    final repo = ref.watch(tripsRepositoryProvider);
    return Scaffold(
      body: SafeArea(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            PageHeader(title: widget.ownTrips ? 'My trips' : 'Abasare trips'),
            if (!widget.ownTrips) ...[
              SearchBox(hint: 'Plate, client phone or driver', onChanged: (v) => setState(() => _search = v)),
              const SizedBox(height: 12),
            ],
            FilterPills<String>(options: _statuses, value: _status, onChanged: (v) => setState(() => _status = v)),
            const SizedBox(height: 8),
            FilterPills<String>(options: _periods, value: _period, onChanged: (v) => setState(() => _period = v)),
            const SizedBox(height: 12),
            Expanded(
              child: PagedList<Trip>(
                key: ValueKey('$_status|$_period|$_search'),
                fetch: (page) => repo.list(status: _status, period: _period, search: _search, page: page),
                itemBuilder: (_, t) => TripCard(trip: t, showDriver: !widget.ownTrips),
                empty: const EmptyView(title: 'No trips', icon: Icons.local_taxi_outlined),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
