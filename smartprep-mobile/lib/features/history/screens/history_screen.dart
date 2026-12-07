import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/api/api_client.dart';
import '../../../core/config/constants.dart';
import '../../../core/router/routes.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/utils/format.dart';
import '../../../core/widgets/brand_app_bar.dart';
import '../../../core/widgets/states.dart';
import '../../interview/data/interview_models.dart';
import '../providers/history_controller.dart';
import '../widgets/session_tile.dart';

class HistoryScreen extends ConsumerStatefulWidget {
  const HistoryScreen({super.key});

  @override
  ConsumerState<HistoryScreen> createState() => _HistoryScreenState();
}

class _HistoryScreenState extends ConsumerState<HistoryScreen> {
  final _scroll = ScrollController();

  @override
  void initState() {
    super.initState();
    _scroll.addListener(() {
      if (_scroll.position.pixels > _scroll.position.maxScrollExtent - 300) {
        ref.read(historyControllerProvider.notifier).loadMore();
      }
    });
  }

  @override
  void dispose() {
    _scroll.dispose();
    super.dispose();
  }

  Future<void> _confirmDelete(InterviewSession s) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Delete this interview?'),
        content: Text(
          '${InterviewTypes.label(s.type)} from ${formatDateTime(s.createdAt)} will be removed with its transcript, '
          'report card and code submissions. This cannot be undone.',
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Cancel')),
          FilledButton(
            style: FilledButton.styleFrom(backgroundColor: Theme.of(context).colorScheme.error),
            onPressed: () => Navigator.pop(context, true),
            child: const Text('Delete'),
          ),
        ],
      ),
    );
    if (ok != true || !mounted) return;
    try {
      await ref.read(historyControllerProvider.notifier).delete(s.id);
      if (mounted) showMessage(context, 'Interview deleted');
    } on ApiException catch (e) {
      if (mounted) showMessage(context, e.message, error: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(historyControllerProvider);
    final ctrl = ref.read(historyControllerProvider.notifier);
    final palette = AppPalette.of(context);

    return Scaffold(
      appBar: const BrandAppBar(title: 'History'),
      body: RefreshIndicator(
        onRefresh: ctrl.refresh,
        child: CustomScrollView(
          controller: _scroll,
          physics: const AlwaysScrollableScrollPhysics(),
          slivers: [
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(16, 16, 16, 4),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('Interview History', style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w700)),
                    const SizedBox(height: 4),
                    Text('Every practice session. Open a report, replay the conversation, or clean up old sessions.',
                        style: TextStyle(color: palette.mutedForeground, height: 1.35)),
                    const SizedBox(height: 14),
                    _FilterRow(
                      children: [
                        SelectPill(label: 'All types', selected: state.type == null, onTap: () => ctrl.setType(null)),
                        for (final t in InterviewTypes.all)
                          SelectPill(
                            label: InterviewTypes.label(t),
                            dotColor: AppColors.forType(t),
                            selected: state.type == t,
                            onTap: () => ctrl.setType(t),
                          ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    _FilterRow(
                      children: [
                        SelectPill(label: 'Any status', selected: state.status == null, onTap: () => ctrl.setStatus(null)),
                        for (final s in SessionStatus.all)
                          SelectPill(label: SessionStatus.label(s), selected: state.status == s, onTap: () => ctrl.setStatus(s)),
                      ],
                    ),
                    const SizedBox(height: 8),
                    Row(
                      children: [
                        SelectPill(label: 'Newest', selected: state.sort == 'newest', onTap: () => ctrl.setSort('newest')),
                        const SizedBox(width: 6),
                        SelectPill(label: 'Oldest', selected: state.sort == 'oldest', onTap: () => ctrl.setSort('oldest')),
                        const Spacer(),
                        if (!state.initialLoading)
                          Text(
                            '${plural(state.total, 'session')}${state.filtered ? ' match' : ''}',
                            style: TextStyle(color: palette.mutedForeground, fontSize: 12.5),
                          ),
                      ],
                    ),
                  ],
                ),
              ),
            ),
            if (state.error != null && state.sessions.isEmpty)
              SliverFillRemaining(hasScrollBody: false, child: ErrorView(message: state.error!, onRetry: ctrl.refresh))
            else if (state.initialLoading)
              SliverPadding(
                padding: const EdgeInsets.all(16),
                sliver: SliverList.separated(
                  itemCount: 5,
                  separatorBuilder: (_, _) => const SizedBox(height: 10),
                  itemBuilder: (_, _) => const Skeleton(height: 64),
                ),
              )
            else if (state.sessions.isEmpty)
              SliverPadding(
                padding: const EdgeInsets.all(16),
                sliver: SliverToBoxAdapter(
                  child: EmptyState(
                    icon: Icons.history_rounded,
                    message: state.filtered ? 'No sessions match these filters.' : 'No interviews yet — start your first one.',
                    action: state.filtered
                        ? OutlinedButton(onPressed: ctrl.clearFilters, child: const Text('Clear filters'))
                        : OutlinedButton(onPressed: () => context.go(Routes.newInterview), child: const Text('Start New Interview')),
                  ),
                ),
              )
            else ...[
              SliverPadding(
                padding: const EdgeInsets.fromLTRB(12, 8, 12, 0),
                sliver: SliverList.separated(
                  itemCount: state.sessions.length,
                  separatorBuilder: (_, _) => const Divider(indent: 56),
                  itemBuilder: (context, i) => _HistoryItem(
                    session: state.sessions[i],
                    onDelete: () => _confirmDelete(state.sessions[i]),
                  ),
                ),
              ),
              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.symmetric(vertical: 20),
                  child: Center(
                    child: state.loading
                        ? const SizedBox(width: 22, height: 22, child: CircularProgressIndicator(strokeWidth: 2.4))
                        : state.error != null
                            ? TextButton(onPressed: ctrl.loadMore, child: const Text('Couldn\'t load more — tap to retry'))
                            : state.hasMore
                                ? const SizedBox.shrink()
                                : Text('That\'s everything', style: TextStyle(color: palette.mutedForeground, fontSize: 12.5)),
                  ),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class _FilterRow extends StatelessWidget {
  const _FilterRow({required this.children});

  final List<Widget> children;

  @override
  Widget build(BuildContext context) => SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        child: Row(children: [for (final c in children) Padding(padding: const EdgeInsets.only(right: 6), child: c)]),
      );
}

/// A session row with an actions menu: Report, Replay, Open, Delete.
class _HistoryItem extends StatelessWidget {
  const _HistoryItem({required this.session, required this.onDelete});

  final InterviewSession session;
  final VoidCallback onDelete;

  @override
  Widget build(BuildContext context) {
    final s = session;
    return SessionTile(
      session: s,
      trailing: PopupMenuButton<String>(
        tooltip: 'Session actions',
        icon: Icon(Icons.more_vert_rounded, color: AppPalette.of(context).mutedForeground),
        onSelected: (v) => switch (v) {
          'report' => context.push(Routes.report(s.id)),
          'replay' => context.push(Routes.replay(s.id)),
          'open' => context.push(Routes.interview(s.id)),
          _ => onDelete(),
        },
        itemBuilder: (_) => [
          if (s.isEnded) ...[
            const PopupMenuItem(value: 'report', child: ListTile(leading: Icon(Icons.description_outlined), title: Text('Report'))),
            const PopupMenuItem(value: 'replay', child: ListTile(leading: Icon(Icons.play_circle_outline), title: Text('Replay'))),
          ] else
            const PopupMenuItem(value: 'open', child: ListTile(leading: Icon(Icons.mic_none_rounded), title: Text('Open'))),
          PopupMenuItem(
            value: 'delete',
            child: ListTile(
              leading: Icon(Icons.delete_outline_rounded, color: Theme.of(context).colorScheme.error),
              title: Text('Delete', style: TextStyle(color: Theme.of(context).colorScheme.error)),
            ),
          ),
        ],
      ),
    );
  }
}
