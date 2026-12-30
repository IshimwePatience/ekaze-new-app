import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_colors.dart';
import '../../../shared/widgets/filters.dart';
import '../../../shared/widgets/paged_list.dart';
import '../../../shared/widgets/peep_header.dart';
import '../../../shared/widgets/rows.dart';
import '../../../shared/widgets/state_views.dart';
import '../application/abasare_providers.dart';
import '../data/abasare_repository.dart';
import '../data/models/abasare_driver.dart';
import 'widgets/driver_tile.dart';

/// Abasare drivers with All / Allowed / Blocked and search.
class DriversScreen extends ConsumerStatefulWidget {
  const DriversScreen({super.key});

  @override
  ConsumerState<DriversScreen> createState() => _DriversScreenState();
}

class _DriversScreenState extends ConsumerState<DriversScreen> {
  String _status = '';
  String _search = '';
  Map<String, int> _counts = const {};

  @override
  Widget build(BuildContext context) {
    final scope = ref.watch(abasareScopeProvider);
    final isPolice = scope == AbasareScope.police;
    final version = ref.watch(driversVersionProvider);
    final repo = ref.watch(abasareRepositoryProvider);
    String label(String name, String key) => _counts.containsKey(key) ? '$name ${_counts[key]}' : name;
    return Scaffold(
      backgroundColor: AppColors.surface,
      body: PagedList<AbasareDriver>(
        key: ValueKey('$scope|$_status|$_search|$version'),
        padding: const EdgeInsets.only(bottom: 100),
        header: Column(
          children: [
            PeepHeader(
              title: isPolice ? 'Abasare' : 'My Abasare',
              subtitle: isPolice ? 'Every VIP Cars driver and if they may work' : 'Your drivers and if they may work',
              peeps: const [4, 3, 9],
            ),
            SheetTop(
              child: Column(
                children: [
                  SearchBox(hint: 'Name, phone, ID or licence', onChanged: (v) => setState(() => _search = v)),
                  const SizedBox(height: 12),
                  FilterPills<String>(
                    options: {'': label('All', 'all'), 'allowed': label('Allowed', 'allowed'), 'blocked': label('Blocked', 'blocked')},
                    value: _status,
                    onChanged: (v) => setState(() => _status = v),
                  ),
                  const SizedBox(height: 12),
                ],
              ),
            ),
          ],
        ),
        fetch: (page) => repo.drivers(scope, status: _status, search: _search, page: page),
        onLoaded: (p) {
          if (p.page == 1 && mounted) setState(() => _counts = p.counts);
        },
        grouped: true,
        itemBuilder: (context, d) => Padding(
          padding: const EdgeInsets.symmetric(horizontal: 20),
          child: StepRow(
            label: [d.blocked ? 'Blocked' : 'Allowed', if (isPolice) d.bar?.name, d.phone].whereType<String>().join(' · '),
            value: d.name,
            state: StepStatus.done,
            leading: DriverStatusAvatar(driver: d),
            boxed: true,
            onTap: () => context.push('/drivers/${d.id}'),
          ),
        ),
        empty: const EmptyView(title: 'No Abasare found', icon: Icons.person_search_outlined),
      ),
    );
  }
}
