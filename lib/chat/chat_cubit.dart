import 'package:flutter_bloc/flutter_bloc.dart';

import 'chat_api.dart';
import 'chat_message.dart';

class ChatState {
  final List<ChatMessage> messages;
  final bool isLoading;
  final String? error;

  const ChatState({this.messages = const [], this.isLoading = false, this.error});

  ChatState copyWith({List<ChatMessage>? messages, bool? isLoading, String? error, bool clearError = false}) {
    return ChatState(
      messages: messages ?? this.messages,
      isLoading: isLoading ?? this.isLoading,
      error: clearError ? null : (error ?? this.error),
    );
  }
}

class ChatCubit extends Cubit<ChatState> {
  final ChatApi _api;
  ChatCubit(this._api) : super(const ChatState());

  Future<void> sendMessage(String text) async {
    final trimmed = text.trim();
    if (trimmed.isEmpty || state.isLoading) return;

    final updated = [...state.messages, ChatMessage(role: 'user', text: trimmed)];
    emit(state.copyWith(messages: updated, isLoading: true, clearError: true));
    await _requestReply(updated);
  }

  /// Повторить последний запрос после ошибки (сообщение пользователя уже в списке)
  Future<void> retry() async {
    if (state.isLoading || state.messages.isEmpty) return;
    emit(state.copyWith(isLoading: true, clearError: true));
    await _requestReply(state.messages);
  }

  Future<void> _requestReply(List<ChatMessage> history) async {
    try {
      final reply = await _api.send(history);
      emit(state.copyWith(
        messages: [...history, ChatMessage(role: 'assistant', text: reply)],
        isLoading: false,
      ));
    } on ChatException catch (e) {
      emit(state.copyWith(isLoading: false, error: e.message));
    } catch (e) {
      emit(state.copyWith(isLoading: false, error: 'Ошибка: $e'));
    }
  }
}
