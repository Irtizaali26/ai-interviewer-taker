// Tolerant JSON readers: the API is JavaScript, so numbers may arrive as int
// or double and optional fields may be missing or null.

String str(dynamic v, [String fallback = '']) => v == null ? fallback : v.toString();

String? strOrNull(dynamic v) => v?.toString();

int intOr(dynamic v, [int fallback = 0]) => v is num ? v.round() : int.tryParse('$v') ?? fallback;

int? intOrNull(dynamic v) => v is num ? v.round() : (v == null ? null : int.tryParse('$v'));

double doubleOr(dynamic v, [double fallback = 0]) => v is num ? v.toDouble() : double.tryParse('$v') ?? fallback;

double? doubleOrNull(dynamic v) => v is num ? v.toDouble() : (v == null ? null : double.tryParse('$v'));

bool boolOr(dynamic v, [bool fallback = false]) => v is bool ? v : fallback;

DateTime? dateOrNull(dynamic v) => v == null ? null : DateTime.tryParse(v.toString())?.toLocal();

List<String> strList(dynamic v) => v is List ? v.map((e) => e.toString()).toList() : const [];

List<T> listOf<T>(dynamic v, T Function(Map<String, dynamic>) parse) =>
    v is List ? v.whereType<Map>().map((e) => parse(Map<String, dynamic>.from(e))).toList() : <T>[];

Map<String, dynamic> mapOf(dynamic v) => v is Map ? Map<String, dynamic>.from(v) : <String, dynamic>{};
