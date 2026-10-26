import 'package:dio/dio.dart';

/// Error with a human-readable message — the only error type screens see.
class ApiException implements Exception {
  ApiException(this.message, {this.statusCode});

  final String message;
  final int? statusCode;

  bool get isUnauthorized => statusCode == 401;
  bool get isNotFound => statusCode == 404;

  @override
  String toString() => message;
}

/// HTTP client for the SmartPrep REST API (same contract as the website's
/// src/api/client.js):
///  - attaches `Authorization: Bearer <token>` when logged in,
///  - unwraps the `{ success, data }` envelope so callers get `data`,
///  - turns every failure into an [ApiException] with a clean message,
///  - reports 401s so the app can log out.
class ApiClient {
  ApiClient({
    required String Function() baseUrl,
    required String? Function() token,
    void Function()? onUnauthorized,
    Dio? dio,
  })  : _baseUrl = baseUrl,
        _token = token,
        _onUnauthorized = onUnauthorized,
        _dio = dio ?? Dio() {
    _dio.options
      ..connectTimeout = const Duration(seconds: 10)
      ..receiveTimeout = const Duration(seconds: 90) // scoring can take a while
      ..sendTimeout = const Duration(seconds: 30)
      ..headers['Accept'] = 'application/json';
    _dio.interceptors.add(
      InterceptorsWrapper(
        onRequest: (options, handler) {
          options.baseUrl = _baseUrl();
          final t = _token();
          if (t != null && t.isNotEmpty) options.headers['Authorization'] = 'Bearer $t';
          handler.next(options);
        },
      ),
    );
  }

  final String Function() _baseUrl;
  final String? Function() _token;
  final void Function()? _onUnauthorized;
  final Dio _dio;

  Future<dynamic> get(String path, {Map<String, dynamic>? query}) =>
      _send(() => _dio.get(path, queryParameters: query));

  Future<dynamic> post(String path, [Object? body]) => _send(() => _dio.post(path, data: body));

  Future<dynamic> put(String path, [Object? body]) => _send(() => _dio.put(path, data: body));

  Future<dynamic> delete(String path) => _send(() => _dio.delete(path));

  Future<dynamic> _send(Future<Response<dynamic>> Function() request) async {
    try {
      final res = await request();
      return unwrapEnvelope(res.data);
    } on DioException catch (e) {
      final status = e.response?.statusCode;
      if (status == 401) _onUnauthorized?.call();
      throw ApiException(messageForDioError(e), statusCode: status);
    }
  }
}

/// `{ success: true, data: X }` → X. Anything else is returned unchanged.
dynamic unwrapEnvelope(dynamic body) {
  if (body is Map && body['success'] == true && body.containsKey('data')) return body['data'];
  if (body is Map && body['success'] == false) {
    throw ApiException(body['error']?.toString() ?? 'Something went wrong. Please try again.');
  }
  return body;
}

String messageForDioError(DioException e) {
  final data = e.response?.data;
  if (data is Map && data['error'] is String) return data['error'] as String;
  return switch (e.type) {
    DioExceptionType.connectionTimeout ||
    DioExceptionType.connectionError =>
      'Cannot reach the SmartPrep server. Check that it is running and the server address is correct.',
    DioExceptionType.receiveTimeout || DioExceptionType.sendTimeout => 'The server took too long to respond. Please try again.',
    _ => 'Something went wrong. Please try again.',
  };
}
