import 'json.dart';

/// { id, name } reference, e.g. a Bar.
class NamedRef {
  const NamedRef(this.id, this.name);

  final int id;
  final String name;

  static NamedRef? fromJson(dynamic j) {
    if (j is! Map) return null;
    return NamedRef(asInt(j['id']), (j['name'] ?? j['company_name'] ?? '').toString());
  }
}
