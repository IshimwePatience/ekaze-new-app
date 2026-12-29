import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../shared/widgets/filters.dart';
import '../../../shared/widgets/page_header.dart';
import '../../../shared/widgets/paged_list.dart';
import '../../../shared/widgets/state_views.dart';
import '../data/models/street_report.dart';
import '../data/reports_repository.dart';
import 'widgets/report_card.dart';

/// Every street report from every police officer.
class ReportsScreen extends ConsumerStatefulWidget {
  const ReportsScreen({super.key});

  @override
  ConsumerState<ReportsScreen> createState() => _ReportsScreenState();
}

class _ReportsScreenState extends ConsumerState<ReportsScreen> {
  String _period = 'today';
  String _search = '';
  int _version = 0;

  static const _periods = {'today': 'Today', 'week': 'This Week', 'month': 'This Month', '': 'All'};

  Future<void> _newReport() async {
    final sent = await context.push<bool>('/reports/new');
    if (sent == true) setState(() => _version++);
  }

  @override
  Widget build(BuildContext context) {
    final repo = ref.watch(reportsRepositoryProvider);
    return Scaffold(
      body: SafeArea(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const PageHeader(title: 'Street reports', subtitle: 'Cars reported by police. All police see these.'),
            SearchBox(hint: 'Plate, note or place', onChanged: (v) => setState(() => _search = v)),
            const SizedBox(height: 12),
            FilterPills<String>(options: _periods, value: _period, onChanged: (v) => setState(() => _period = v)),
            const SizedBox(height: 12),
            Expanded(
              child: PagedList<StreetReport>(
                key: ValueKey('$_period|$_search|$_version'),
                fetch: (page) => repo.list(period: _period, search: _search, page: page),
                itemBuilder: (_, r) => ReportCard(report: r),
                empty: const EmptyView(title: 'No reports', icon: Icons.report_outlined),
              ),
            ),
          ],
        ),
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: _newReport,
        icon: const Icon(Icons.add_a_photo_outlined),
        label: const Text('Report a car'),
      ),
    );
  }
}
