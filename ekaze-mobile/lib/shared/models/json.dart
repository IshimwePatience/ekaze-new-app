/// Small helpers to read loosely-typed JSON from the server.
int asInt(dynamic v) => v is num ? v.toInt() : int.tryParse('$v') ?? 0;

String? asStr(dynamic v) => v?.toString();

Map<String, dynamic> asMap(dynamic v) => v is Map ? Map<String, dynamic>.from(v) : <String, dynamic>{};

List<Map<String, dynamic>> asList(dynamic v) => [for (final e in (v is List ? v : const [])) asMap(e)];
