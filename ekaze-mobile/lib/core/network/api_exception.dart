import 'package:dio/dio.dart';

/// Error shown to the user. Uses the server's own message when there is one.
class ApiException implements Exception {
  ApiException(this.message, {this.statusCode, this.data});

  final String message;
  final int? statusCode;
  final Map<String, dynamic>? data;

  factory ApiException.fromDio(DioException e) {
    final res = e.response;
    final body = res?.data;
    if (body is Map && body['message'] is String) {
      return ApiException(body['message'] as String,
          statusCode: res?.statusCode, data: Map<String, dynamic>.from(body));
    }
    switch (e.type) {
      case DioExceptionType.connectionTimeout:
      case DioExceptionType.receiveTimeout:
      case DioExceptionType.sendTimeout:
        return ApiException('The server is taking too long. Check your internet and try again.');
      case DioExceptionType.connectionError:
        return ApiException('No internet connection. Ekaze needs internet to work.');
      default:
        return ApiException('Something went wrong (${res?.statusCode ?? 'network'}). Please try again.',
            statusCode: res?.statusCode);
    }
  }

  @override
  String toString() => message;
}

/// Message to show the user for any error.
String errorMessage(Object e) => e is ApiException ? e.message : 'Something went wrong. Please try again.';
