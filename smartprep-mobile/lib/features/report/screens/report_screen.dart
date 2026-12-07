import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/api/api_client.dart';
import '../../../core/config/constants.dart';
import '../../../core/providers.dart';
import '../../../core/router/routes.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/utils/format.dart';
import '../../../core/widgets/app_card.dart';
import '../../../core/widgets/score_widgets.dart';
import '../../../core/widgets/states.dart';
import '../data/report_models.dart';

class ReportController extends AsyncNotifier<ReportResult> {
  ReportController(this.sessionId);
  final String sessionId;

  @override
  Future<ReportResult> build() => ref.read(interviewApiProvider).getReport(sessionId);

  /// Re-score: keeps the current report visible while it recalculates.
  Future<void> regenerate() async {
    final result = await ref.read(interviewApiProvider).regenerateReport(sessionId);
    state = AsyncData(result);
  }
}

final reportProvider =
    AsyncNotifierProvider.autoDispose.family<ReportController, ReportResult, String>(ReportController.new);

class ReportScreen extends ConsumerStatefulWidget {
  const ReportScreen({super.key, required this.sessionId});
  final String sessionId;

  @override
  ConsumerState<ReportScreen> createState() => _ReportScreenState();
}

class _ReportScreenState extends ConsumerState<ReportScreen> {
  bool _rescoring = false;

  Future<void> _rescore() async {
    setState(() => _rescoring = true);
    try {
      await ref.read(reportProvider(widget.sessionId).notifier).regenerate();
      if (mounted) showMessage(context, 'Report re-scored');
    } on ApiException catch (e) {
      if (mounted) showMessage(context, e.message, error: true);
    } finally {
      if (mounted) setState(() => _rescoring = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final report = ref.watch(reportProvider(widget.sessionId));
    final hasReport = report.value?.report != null;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Report Card'),
        actions: [
          if (hasReport) ...[
            IconButton(
              tooltip: 'Replay interview',
              onPressed: () => context.push(Routes.replay(widget.sessionId)),
              icon: const Icon(Icons.play_circle_outline_rounded),
            ),
            IconButton(
              tooltip: 'Re-score',
              onPressed: _rescoring ? null : _rescore,
              icon: _rescoring
                  ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2))
                  : const Icon(Icons.refresh_rounded),
            ),
          ],
        ],
      ),
      body: report.when(
        loading: () => Column(
          children: [
            const Expanded(child: LoadingList(count: 3, height: 150)),
            Padding(
              padding: const EdgeInsets.only(bottom: 24),
              child: Text('Scoring your answers…', style: TextStyle(color: AppPalette.of(context).mutedForeground)),
            ),
          ],
        ),
        error: (e, _) => ErrorView(message: e.toString(), onRetry: () => ref.invalidate(reportProvider(widget.sessionId))),
        data: (r) => RefreshIndicator(
          onRefresh: () => ref.refresh(reportProvider(widget.sessionId).future),
          child: r.report == null ? _NoReport(result: r) : _ReportBody(result: r, report: r.report!),
        ),
      ),
    );
  }
}

class _Header extends StatelessWidget {
  const _Header({required this.result});
  final ReportResult result;

  @override
  Widget build(BuildContext context) {
    final s = result.session;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('${InterviewTypes.label(s.type)} Interview',
            style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w700)),
        const SizedBox(height: 3),
        Text(
          '${Personas.label(s.persona)} interviewer · ${Difficulty.label(s.difficulty)} · ${formatDateTime(s.createdAt)}',
          style: TextStyle(color: AppPalette.of(context).mutedForeground, fontSize: 13),
        ),
      ],
    );
  }
}

class _NoReport extends StatelessWidget {
  const _NoReport({required this.result});
  final ReportResult result;

  @override
  Widget build(BuildContext context) {
    final notFinished = result.reason == 'not_finished';
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        _Header(result: result),
        const SizedBox(height: 16),
        AppCard(
          child: EmptyState(
            icon: Icons.speed_rounded,
            message: notFinished
                ? "This interview hasn't finished yet. Complete or end it to generate its report card."
                : 'No answers were recorded, so there is nothing to score.',
            action: notFinished
                ? FilledButton(
                    onPressed: () => context.pushReplacement(Routes.interview(result.session.id)),
                    child: const Text('Go to interview'),
                  )
                : null,
          ),
        ),
      ],
    );
  }
}

class _ReportBody extends StatelessWidget {
  const _ReportBody({required this.result, required this.report});
  final ReportResult result;
  final ReportCard report;

  @override
  Widget build(BuildContext context) {
    final palette = AppPalette.of(context);
    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 32),
      children: [
        _Header(result: result),
        const SizedBox(height: 14),
        AppCard(
          glow: true,
          child: Column(
            children: [
              ScoreGauge(score: report.overall),
              const SizedBox(height: 18),
              ScoreBar(label: 'Relevance', value: report.relevance, hint: 'How closely your answers match the expected content'),
              const SizedBox(height: 12),
              ScoreBar(label: 'Keyword coverage', value: report.keyword, hint: 'Key concepts you mentioned'),
              const SizedBox(height: 12),
              ScoreBar(label: 'Fluency', value: report.fluency, hint: 'Pace, filler words and completeness'),
            ],
          ),
        ),
        const SizedBox(height: 10),
        Wrap(
          spacing: 8,
          runSpacing: 6,
          crossAxisAlignment: WrapCrossAlignment.center,
          children: [
            Pill(ScoringEngines.labels[report.engine] ?? ScoringEngines.labels[ScoringEngines.modelService]!),
            if (report.modelUsed) const Pill('Fine-tuned model used', icon: Icons.auto_awesome, color: AppColors.primary),
            Text('${plural(report.perQuestion.length, 'question')} scored',
                style: TextStyle(color: palette.mutedForeground, fontSize: 12.5)),
          ],
        ),
        const SizedBox(height: 14),
        AppCard(
          title: 'Areas to improve',
          titleIcon: Icons.warning_amber_rounded,
          titleIconColor: AppColors.scoreWeak,
          description: report.weakAreas.isEmpty ? 'No major weak areas detected.' : 'Focus your next practice session here.',
          child: report.weakAreas.isEmpty ? null : _Tags(report.weakAreas),
        ),
        const SizedBox(height: 12),
        AppCard(
          title: 'Strengths',
          titleIcon: Icons.thumb_up_alt_outlined,
          titleIconColor: AppColors.scoreStrong,
          description: report.strengths.isEmpty ? 'Strengths appear once answers score 80+.' : 'Keep doing this.',
          child: report.strengths.isEmpty ? null : _Tags(report.strengths),
        ),
        const SizedBox(height: 18),
        Text('Question-by-question breakdown', style: Theme.of(context).textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w600)),
        const SizedBox(height: 8),
        for (var i = 0; i < report.perQuestion.length; i++)
          Padding(padding: const EdgeInsets.only(bottom: 12), child: _QuestionCard(item: report.perQuestion[i], index: i)),
      ],
    );
  }
}

class _Tags extends StatelessWidget {
  const _Tags(this.tags);
  final List<String> tags;

  @override
  Widget build(BuildContext context) => Wrap(
        spacing: 6,
        runSpacing: 6,
        children: [
          for (final t in tags)
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
              decoration: BoxDecoration(color: AppPalette.of(context).muted, borderRadius: BorderRadius.circular(99)),
              child: Text(t, style: const TextStyle(fontSize: 12.5)),
            ),
        ],
      );
}

class _QuestionCard extends StatefulWidget {
  const _QuestionCard({required this.item, required this.index});
  final QuestionScore item;
  final int index;

  @override
  State<_QuestionCard> createState() => _QuestionCardState();
}

class _QuestionCardState extends State<_QuestionCard> {
  bool _open = false;

  @override
  Widget build(BuildContext context) {
    final palette = AppPalette.of(context);
    final q = widget.item;
    return AppCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('Question ${widget.index + 1}${q.topic != null ? ' · ${q.topic}' : ''}',
                        style: TextStyle(color: palette.mutedForeground, fontSize: 12)),
                    const SizedBox(height: 4),
                    Text(q.question, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 15, height: 1.35)),
                  ],
                ),
              ),
              const SizedBox(width: 10),
              ScoreText(q.overall, fontSize: 24),
            ],
          ),
          const SizedBox(height: 12),
          Container(
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(color: palette.muted, borderRadius: BorderRadius.circular(10)),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Your answer', style: TextStyle(color: palette.mutedForeground, fontSize: 12, fontWeight: FontWeight.w500)),
                const SizedBox(height: 3),
                Text(q.answer.isEmpty ? 'No answer recorded.' : q.answer,
                    style: TextStyle(height: 1.4, color: q.answer.isEmpty ? palette.mutedForeground : null)),
              ],
            ),
          ),
          const SizedBox(height: 12),
          ScoreBar(label: 'Relevance', value: q.relevance),
          const SizedBox(height: 8),
          ScoreBar(label: 'Keywords', value: q.keyword),
          const SizedBox(height: 8),
          ScoreBar(label: 'Fluency', value: q.fluency),
          if (q.notes.isNotEmpty) ...[
            const SizedBox(height: 12),
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Icon(Icons.lightbulb_outline_rounded, size: 17, color: AppColors.primary),
                const SizedBox(width: 8),
                Expanded(child: Text(q.notes, style: TextStyle(color: palette.mutedForeground, height: 1.4))),
              ],
            ),
          ],
          if (q.modelScore != null || q.aiScore != null) ...[
            const SizedBox(height: 10),
            Align(
              alignment: Alignment.centerLeft,
              child: Pill(
                q.modelScore != null
                    ? 'Fine-tuned model grade: ${_g(q.modelScore!)}/10'
                    : 'AI grade: ${_g(q.aiScore!)}/10',
                icon: Icons.auto_awesome,
              ),
            ),
          ],
          if (q.hasDetails) ...[
            const SizedBox(height: 6),
            Align(
              alignment: Alignment.centerLeft,
              child: TextButton.icon(
                onPressed: () => setState(() => _open = !_open),
                icon: Icon(_open ? Icons.expand_less_rounded : Icons.expand_more_rounded),
                label: Text('${_open ? 'Hide' : 'Show'} ${q.idealAnswer != null ? 'reference answer & key points' : 'key points'}'),
              ),
            ),
            AnimatedCrossFade(
              duration: const Duration(milliseconds: 200),
              crossFadeState: _open ? CrossFadeState.showSecond : CrossFadeState.showFirst,
              firstChild: const SizedBox(width: double.infinity),
              secondChild: Container(
                width: double.infinity,
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(borderRadius: BorderRadius.circular(10), border: Border.all(color: palette.border)),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    if (q.coveredKeywords.isNotEmpty) ...[
                      Text('Covered', style: TextStyle(color: palette.mutedForeground, fontSize: 12, fontWeight: FontWeight.w500)),
                      const SizedBox(height: 5),
                      Wrap(spacing: 5, runSpacing: 5, children: [for (final k in q.coveredKeywords) Pill(k, filled: true)]),
                      const SizedBox(height: 10),
                    ],
                    if (q.missingKeywords.isNotEmpty) ...[
                      Text('Missing', style: TextStyle(color: palette.mutedForeground, fontSize: 12, fontWeight: FontWeight.w500)),
                      const SizedBox(height: 5),
                      Wrap(spacing: 5, runSpacing: 5, children: [for (final k in q.missingKeywords) Pill(k, color: AppColors.scoreWeak)]),
                      const SizedBox(height: 10),
                    ],
                    if (q.idealAnswer != null && q.idealAnswer!.isNotEmpty) ...[
                      Text('Reference answer', style: TextStyle(color: palette.mutedForeground, fontSize: 12, fontWeight: FontWeight.w500)),
                      const SizedBox(height: 4),
                      Text(q.idealAnswer!, style: const TextStyle(height: 1.4)),
                    ],
                  ],
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }

  String _g(double v) => v == v.roundToDouble() ? v.toInt().toString() : v.toStringAsFixed(1);
}
