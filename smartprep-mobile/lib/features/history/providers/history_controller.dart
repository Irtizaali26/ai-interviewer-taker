import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/api/api_client.dart';
import '../../../core/providers.dart';
import '../../interview/data/interview_models.dart';

class HistoryState {
  const HistoryState({
    this.type,
    this.status,
    this.sort = 'newest',
    this.sessions = const [],
    this.total = 0,
    this.page = 0,
    this.pages = 1,
    this.loading = false,
    this.error,
  });

  final String? type;
  final String? status;
  final String sort;
  final List<InterviewSession> sessions;
  final int total;
  final int page;
  final int pages;
  final bool loading;
  final String? error;

  bool get hasMore => page < pages;
  bool get filtered => type != null || status != null;
  bool get initialLoading => loading && sessions.isEmpty;

  HistoryState copyWith({
    String? Function()? type,
    String? Function()? status,
    String? sort,
    List<InterviewSession>? sessions,
    int? total,
    int? page,
    int? pages,
    bool? loading,
    String? Function()? error,
  }) =>
      HistoryState(
        type: type != null ? type() : this.type,
        status: status != null ? status() : this.status,
        sort: sort ?? this.sort,
        sessions: sessions ?? this.sessions,
        total: total ?? this.total,
        page: page ?? this.page,
        pages: pages ?? this.pages,
        loading: loading ?? this.loading,
        error: error != null ? error() : this.error,
      );
}

/// Paged, filterable session history (GET /interviews?type&status&sort&page).
/// Pages are appended as the list scrolls (infinite scroll).
class HistoryController extends Notifier<HistoryState> {
  static const pageSize = 10;
  int _request = 0;

  @override
  HistoryState build() {
    Future.microtask(refresh);
    return const HistoryState(loading: true);
  }

  Future<void> refresh() => _load(reset: true);

  Future<void> loadMore() async {
    if (state.loading || !state.hasMore) return;
    await _load(reset: false);
  }

  void setType(String? type) {
    state = state.copyWith(type: () => type);
    refresh();
  }

  void setStatus(String? status) {
    state = state.copyWith(status: () => status);
    refresh();
  }

  void setSort(String sort) {
    state = state.copyWith(sort: sort);
    refresh();
  }

  void clearFilters() {
    state = state.copyWith(type: () => null, status: () => null);
    refresh();
  }

  Future<void> delete(String id) async {
    await ref.read(interviewApiProvider).deleteSession(id);
    state = state.copyWith(
      sessions: state.sessions.where((s) => s.id != id).toList(),
      total: state.total > 0 ? state.total - 1 : 0,
    );
  }

  Future<void> _load({required bool reset}) async {
    final request = ++_request;
    final nextPage = reset ? 1 : state.page + 1;
    state = state.copyWith(loading: true, error: () => null, sessions: reset ? const [] : null);
    try {
      final result = await ref.read(interviewApiProvider).listSessions(
            type: state.type,
            status: state.status,
            sort: state.sort,
            page: nextPage,
            limit: pageSize,
          );
      if (request != _request) return; // a newer filter change superseded this load
      state = state.copyWith(
        sessions: reset ? result.sessions : [...state.sessions, ...result.sessions],
        total: result.total,
        page: result.page,
        pages: result.pages,
        loading: false,
      );
    } on ApiException catch (e) {
      if (request != _request) return;
      state = state.copyWith(loading: false, error: () => e.message);
    }
  }
}

final historyControllerProvider = NotifierProvider.autoDispose<HistoryController, HistoryState>(HistoryController.new);
