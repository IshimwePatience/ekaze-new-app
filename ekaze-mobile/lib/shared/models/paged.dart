import 'json.dart';

/// One page of a server list (items, pagination and optional counts).
class Paged<T> {
  const Paged({required this.items, required this.page, required this.lastPage, required this.total, this.counts = const {}});

  final List<T> items;
  final int page;
  final int lastPage;
  final int total;
  final Map<String, int> counts;

  bool get hasMore => page < lastPage;

  static Paged<T> fromJson<T>(Map<String, dynamic> data, String key, T Function(Map<String, dynamic>) parse) {
    final p = asMap(data['pagination']);
    return Paged<T>(
      items: asList(data[key]).map(parse).toList(),
      page: asInt(p['current_page'] ?? 1),
      lastPage: asInt(p['last_page'] ?? 1),
      total: asInt(p['total'] ?? 0),
      counts: {for (final e in asMap(data['counts']).entries) e.key: asInt(e.value)},
    );
  }
}
