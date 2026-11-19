import 'dart:async';
import 'dart:convert';


import 'package:http/http.dart' as http;

import 'chat_message.dart';

class ChatException implements Exception {
  final String message;
  ChatException(this.message);
  @override
  String toString() => message;
}

class ChatApi {
  // Android-эмулятор видит localhost компьютера как 10.0.2.2.
  // Для телефона/Chrome: flutter run --dart-define=API_URL=http://IP_КОМПЬЮТЕРА:3000
  static const baseUrl =
      String.fromEnvironment('API_URL', defaultValue: 'http://10.0.2.2:3000');

  Future<String> send(List<ChatMessage> history) async {
    try {
      final response = await http
          .post(
            Uri.parse('$baseUrl/chat'),
            headers: {'Content-Type': 'application/json'},
            body: jsonEncode({'messages': history.map((m) => m.toJson()).toList()}),
          )
          .timeout(const Duration(seconds: 30));

      final body = jsonDecode(utf8.decode(response.bodyBytes));

      if (response.statusCode == 200) {
        return (body['reply'] as String).trim();
      }
      throw ChatException(body['error']?.toString() ?? 'Ошибка сервера (${response.statusCode})');
    } on TimeoutException {
      throw ChatException('Сервер не ответил вовремя. Попробуйте ещё раз.');
    } on http.ClientException {
      throw ChatException('Нет соединения с сервером. Проверьте, что backend запущен.');
    } on FormatException {
      throw ChatException('Сервер вернул некорректный ответ.');
    }
  }
}
