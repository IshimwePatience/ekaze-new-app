import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../config/app_config.dart';
import '../storage/session_storage.dart';
import 'api_exception.dart';

final sessionStorageProvider = Provider<SessionStorage>((ref) => SessionStorage());

/// Called when the server says the login expired (401), so the app can sign out.
typedef UnauthorizedHandler = void Function();

class ApiClient {
  ApiClient(this._storage) {
    _dio = Dio(BaseOptions(
      baseUrl: AppConfig.apiBaseUrl,
      connectTimeout: AppConfig.requestTimeout,
      receiveTimeout: AppConfig.requestTimeout,
      sendTimeout: const Duration(seconds: 90), // photo uploads
      headers: {'Accept': 'application/json', 'X-Client': 'ekaze-mobile'},
    ));
    _dio.interceptors.add(InterceptorsWrapper(
      onRequest: (options, handler) async {
        final token = await _storage.readToken();
        if (token != null && token.isNotEmpty) {
          options.headers['Authorization'] = 'Bearer $token';
        }
        handler.next(options);
      },
      onError: (e, handler) {
        final path = e.requestOptions.path;
        if (e.response?.statusCode == 401 && !path.startsWith('/auth/')) {
          onUnauthorized?.call();
        }
        handler.next(e);
      },
    ));
  }

  final SessionStorage _storage;
  late final Dio _dio;
  UnauthorizedHandler? onUnauthorized;

  Future<Map<String, dynamic>> get(String path, {Map<String, dynamic>? query}) =>
      _send(() => _dio.get(path, queryParameters: _clean(query)));

  Future<Map<String, dynamic>> post(String path, {Object? data}) => _send(() => _dio.post(path, data: data));

  Future<Map<String, dynamic>> put(String path, {Object? data}) => _send(() => _dio.put(path, data: data));

  Future<Map<String, dynamic>> delete(String path) => _send(() => _dio.delete(path));

  Future<Map<String, dynamic>> _send(Future<Response<dynamic>> Function() call) async {
    try {
      final res = await call();
      final body = res.data;
      if (body is Map) return Map<String, dynamic>.from(body);
      return {'data': body};
    } on DioException catch (e) {
      throw ApiException.fromDio(e);
    }
  }

  static Map<String, dynamic>? _clean(Map<String, dynamic>? q) {
    if (q == null) return null;
    return Map.fromEntries(q.entries.where((e) => e.value != null && e.value.toString().isNotEmpty));
  }
}

final apiClientProvider = Provider<ApiClient>((ref) => ApiClient(ref.watch(sessionStorageProvider)));
