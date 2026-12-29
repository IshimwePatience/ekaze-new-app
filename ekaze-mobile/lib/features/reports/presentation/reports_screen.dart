import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/utils/formatters.dart';
import '../../../shared/widgets/filters.dart';
import '../../../shared/widgets/network_photo.dart';
import '../../../shared/widgets/option_sheet.dart';
import '../../../shared/widgets/paged_list.dart';
import '../../../shared/widgets/peep_header.dart';
import '../../../shared/widgets/rows.dart';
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
      backgroundColor: AppColors.surface,
      body: PagedList<StreetReport>(
        key: ValueKey('$_period|$_search|$_version'),
        padding: const EdgeInsets.only(bottom: 100),
        header: Column(
          children: [
            const PeepHeader(
              title: 'Street reports',
              subtitle: 'Cars reported by police. All police see these.',
              peeps: [6],
              badge: Icons.photo_camera_outlined,
            ),
            SheetTop(
              child: Column(
                children: [
                  SearchBox(hint: 'Plate, note or place', onChanged: (v) => setState(() => _search = v)),
                  const SizedBox(height: 12),
                  FilterPills<String>(options: _periods, value: _period, onChanged: (v) => setState(() => _period = v)),
                ],
              ),
            ),
          ],
        ),
        fetch: (page) => repo.list(period: _period, search: _search, page: page),
        itemBuilder: (context, r) => Padding(
          padding: const EdgeInsets.symmetric(horizontal: 20),
          child: ListRow(
            leading: NetworkPhoto(path: r.photo, width: 56, height: 44),
            title: r.plate ?? 'No plate',
            subtitle: [
              Formatters.dateTime(r.createdAt),
              if (r.location != null && r.location!.isNotEmpty) r.location!,
              if (r.reportedBy != null) 'by ${r.reportedBy}',
            ].join(' · '),
            onTap: () => showContentSheet<void>(context, title: 'Street report', child: ReportCard(report: r)),
          ),
        ),
        empty: const EmptyView(title: 'No reports', icon: Icons.report_outlined),
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: _newReport,
        icon: const Icon(Icons.add_a_photo_outlined),
        label: const Text('Report a car'),
      ),
    );
  }
}
