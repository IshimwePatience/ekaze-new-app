import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_colors.dart';
import '../../../core/utils/formatters.dart';
import '../../../shared/widgets/filters.dart';
import '../../../shared/widgets/option_sheet.dart';
import '../../../shared/widgets/paged_list.dart';
import '../../../shared/widgets/round_icon_button.dart';
import '../../../shared/widgets/rows.dart';
import '../../../shared/widgets/state_views.dart';
import '../../../shared/widgets/status_badge.dart';
import '../../abasare/application/abasare_providers.dart';
import '../../abasare/data/abasare_repository.dart';
import '../../abasare/data/models/abasare_driver.dart';
import '../../abasare/presentation/widgets/driver_tile.dart';
import '../../auth/application/auth_controller.dart';
import '../../auth/data/app_user.dart';
import '../../reports/data/models/street_report.dart';
import '../../reports/data/reports_repository.dart';
import '../../reports/presentation/widgets/report_card.dart';
import '../../trips/data/models/trip.dart';
import '../../trips/data/trips_repository.dart';
import '../../trips/presentation/widgets/trip_row.dart';

enum _Kind { drivers, trips, reports }

/// One search for each role:
/// driver → own trips; Bar → own Abasare; Police → Abasare, trips and street reports.
class SearchScreen extends ConsumerStatefulWidget {
  const SearchScreen({super.key});

  @override
  ConsumerState<SearchScreen> createState() => _SearchScreenState();
}

class _SearchScreenState extends ConsumerState<SearchScreen> {
  final _controller = TextEditingController();
  Timer? _debounce;
  String _query = '';
  _Kind? _kind;

  static List<_Kind> _kindsFor(AppRole? role) => switch (role) {
        AppRole.driver => const [_Kind.trips],
        AppRole.bar => const [_Kind.drivers],
        _ => const [_Kind.drivers, _Kind.trips, _Kind.reports],
      };

  static String _label(_Kind k) => switch (k) {
        _Kind.drivers => 'Abasare',
        _Kind.trips => 'Trips',
        _Kind.reports => 'Street reports',
      };

  String _hint(AppRole? role, _Kind kind) => switch (kind) {
        _Kind.trips => role == AppRole.driver ? 'Search your trips' : 'Search trips',
        _Kind.drivers => 'Search Abasare',
        _Kind.reports => 'Search street reports',
      };

  String _help(AppRole? role, _Kind kind) => switch (kind) {
        _Kind.trips => role == AppRole.driver
            ? 'Type a plate number or the client phone number.'
            : 'Type a plate number, client phone, driver name or licence.',
        _Kind.drivers => 'Type a name, phone number, national ID or licence number.',
        _Kind.reports => 'Type a plate number or a place.',
      };

  @override
  void dispose() {
    _debounce?.cancel();
    _controller.dispose();
    super.dispose();
  }

  void _onChanged(String v) {
    _debounce?.cancel();
    _debounce = Timer(const Duration(milliseconds: 400), () {
      if (mounted) setState(() => _query = v.trim());
    });
  }

  @override
  Widget build(BuildContext context) {
    final role = ref.watch(authControllerProvider.select((s) => s.user?.role));
    final kinds = _kindsFor(role);
    final kind = _kind ?? kinds.first;

    return Scaffold(
      body: SafeArea(
        child: Column(
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 8, 16, 12),
              child: Row(
                children: [
                  RoundIconButton(icon: Icons.arrow_back, onTap: () => context.pop()),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Container(
                      height: 48,
                      padding: const EdgeInsets.symmetric(horizontal: 16),
                      decoration: BoxDecoration(color: AppColors.chip, borderRadius: BorderRadius.circular(24)),
                      child: Row(
                        children: [
                          Icon(Icons.search_rounded, color: AppColors.textMuted),
                          const SizedBox(width: 10),
                          Expanded(
                            child: TextField(
                              controller: _controller,
                              autofocus: true,
                              textInputAction: TextInputAction.search,
                              onChanged: _onChanged,
                              onSubmitted: (v) => setState(() => _query = v.trim()),
                              style: TextStyle(fontSize: 15, color: AppColors.text),
                              decoration: InputDecoration(
                                hintText: _hint(role, kind),
                                hintStyle: TextStyle(color: AppColors.textMuted),
                                filled: false,
                                isCollapsed: true,
                                border: InputBorder.none,
                                enabledBorder: InputBorder.none,
                                focusedBorder: InputBorder.none,
                              ),
                            ),
                          ),
                          if (_controller.text.isNotEmpty)
                            GestureDetector(
                              onTap: () => setState(() {
                                _controller.clear();
                                _query = '';
                              }),
                              child: Icon(Icons.close, size: 20, color: AppColors.textMuted),
                            ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
            if (kinds.length > 1) ...[
              FilterPills<_Kind>(
                options: {for (final k in kinds) k: _label(k)},
                value: kind,
                onChanged: (k) => setState(() => _kind = k),
              ),
              const SizedBox(height: 8),
            ],
            Expanded(
              child: _query.isEmpty
                  ? Padding(
                      padding: const EdgeInsets.fromLTRB(28, 40, 28, 0),
                      child: Text(_help(role, kind),
                          textAlign: TextAlign.center, style: TextStyle(fontSize: 14, color: AppColors.textMuted)),
                    )
                  : _results(role, kind),
            ),
          ],
        ),
      ),
    );
  }

  Widget _results(AppRole? role, _Kind kind) {
    final key = ValueKey('$kind|$_query');
    const pad = EdgeInsets.fromLTRB(20, 0, 20, 40);
    final empty = EmptyView(title: 'Nothing found for "$_query"', icon: Icons.search_off);
    switch (kind) {
      case _Kind.trips:
        final repo = ref.read(tripsRepositoryProvider);
        return PagedList<Trip>(
          key: key,
          padding: pad,
          fetch: (page) => repo.list(search: _query, page: page),
          itemBuilder: (_, t) => TripRow(trip: t, showDriver: role != AppRole.driver),
          empty: empty,
        );
      case _Kind.drivers:
        final repo = ref.read(abasareRepositoryProvider);
        final scope = ref.read(abasareScopeProvider);
        return PagedList<AbasareDriver>(
          key: key,
          padding: pad,
          fetch: (page) => repo.drivers(scope, search: _query, page: page),
          itemBuilder: (context, d) => ListRow(
            leading: DriverAvatar(name: d.name, photo: d.photo, radius: 22),
            title: d.name,
            subtitle: [if (scope == AbasareScope.police) d.bar?.name, d.phone].whereType<String>().join(' · '),
            trailing: StatusBadge(blocked: d.blocked),
            onTap: () {
              FocusScope.of(context).unfocus();
              context.push('/drivers/${d.id}');
            },
          ),
          empty: empty,
        );
      case _Kind.reports:
        final repo = ref.read(reportsRepositoryProvider);
        return PagedList<StreetReport>(
          key: key,
          padding: pad,
          fetch: (page) => repo.list(search: _query, page: page),
          itemBuilder: (context, r) => ListRow(
            leading: CircleAvatar(
              radius: 22,
              backgroundColor: AppColors.primarySoft,
              child: const Icon(Icons.report_outlined, color: AppColors.primary),
            ),
            title: r.plate ?? 'No plate',
            subtitle: [Formatters.dateTime(r.createdAt), r.location].whereType<String>().join(' · '),
            onTap: () {
              FocusScope.of(context).unfocus(); // close the keyboard first
              showContentSheet<void>(context, title: 'Street report', child: ReportCard(report: r));
            },
          ),
          empty: empty,
        );
    }
  }
}

