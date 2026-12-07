import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/config/constants.dart';
import '../../../core/config/interview_meta.dart';
import '../../../core/providers.dart';
import '../../../core/router/routes.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/utils/format.dart';
import '../../../core/widgets/app_card.dart';
import '../../../core/widgets/states.dart';
import '../data/interview_models.dart';
import '../providers/live_interview_controller.dart';
import '../services/assistant_config.dart';
import '../widgets/coding_panel.dart';
import '../widgets/transcript_bubbles.dart';
import '../widgets/voice_orb.dart';

final sessionDetailProvider = FutureProvider.autoDispose.family<SessionDetail, String>(
  (ref, id) => ref.watch(interviewApiProvider).getSession(id),
);

class InterviewScreen extends ConsumerStatefulWidget {
  const InterviewScreen({super.key, required this.sessionId});

  final String sessionId;

  @override
  ConsumerState<InterviewScreen> createState() => _InterviewScreenState();
}

class _InterviewScreenState extends ConsumerState<InterviewScreen> {
  final _scroll = ScrollController();
  bool _hydrated = false;

  @override
  void dispose() {
    _scroll.dispose();
    super.dispose();
  }

  void _scrollToEnd() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!_scroll.hasClients) return;
      _scroll.animateTo(_scroll.position.maxScrollExtent, duration: const Duration(milliseconds: 300), curve: Curves.easeOut);
    });
  }

  Future<bool> _confirmLeave() async {
    final live = ref.read(liveInterviewProvider(widget.sessionId));
    if (!live.isActive && live.phase != CallPhase.connecting) return true;
    final leave = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('End the interview?'),
        content: const Text('Leaving now ends the call. Your answers so far are saved and scored.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Stay')),
          FilledButton(
            style: FilledButton.styleFrom(backgroundColor: Theme.of(context).colorScheme.error),
            onPressed: () => Navigator.pop(context, true),
            child: const Text('End & leave'),
          ),
        ],
      ),
    );
    if (leave == true) await ref.read(liveInterviewProvider(widget.sessionId).notifier).end();
    return leave == true;
  }

  @override
  Widget build(BuildContext context) {
    final detail = ref.watch(sessionDetailProvider(widget.sessionId));
    final live = ref.watch(liveInterviewProvider(widget.sessionId));
    final ctrl = ref.read(liveInterviewProvider(widget.sessionId).notifier);

    ref.listen(liveInterviewProvider(widget.sessionId).select((s) => s.segments.length), (_, _) => _scrollToEnd());
    ref.listen(sessionDetailProvider(widget.sessionId), (_, next) {
      final d = next.value;
      if (d != null && !_hydrated) {
        _hydrated = true;
        ctrl.hydrate(d);
      }
    });
    if (!_hydrated && detail.hasValue) {
      _hydrated = true;
      Future.microtask(() => ctrl.hydrate(detail.value!));
    }

    return PopScope(
      canPop: !live.isActive && live.phase != CallPhase.connecting,
      onPopInvokedWithResult: (didPop, _) async {
        if (didPop) return;
        if (await _confirmLeave() && context.mounted) context.pop();
      },
      child: Scaffold(
        appBar: AppBar(
          title: Text(detail.value == null ? 'Interview' : InterviewTypes.label(detail.value!.session.type)),
          actions: [
            if (detail.hasValue)
              Padding(padding: const EdgeInsets.only(right: 14), child: Center(child: StatusBadge(live.status))),
          ],
        ),
        body: detail.when(
          loading: () => const LoadingList(count: 3, height: 140),
          error: (e, _) => ErrorView(message: e.toString(), onRetry: () => ref.invalidate(sessionDetailProvider(widget.sessionId))),
          data: (d) => _body(context, d, live, ctrl),
        ),
      ),
    );
  }

  Widget _body(BuildContext context, SessionDetail d, LiveInterviewState live, LiveInterviewController ctrl) {
    final palette = AppPalette.of(context);
    final s = d.session;
    final topics = s.questionPlan.map((q) => q.topic).whereType<String>().toSet().join(', ');

    return ListView(
      controller: _scroll,
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 32),
      children: [
        Row(
          children: [
            IconChip(InterviewMeta.typeIcon(s.type), size: 44, color: AppColors.primary, background: AppColors.primary.withValues(alpha: 0.1)),
            const SizedBox(width: 12),
            Expanded(
              child: Row(
                children: [
                  Icon(InterviewMeta.personaIcon(s.persona), size: 16, color: AppColors.forPersona(s.persona)),
                  const SizedBox(width: 5),
                  Flexible(
                    child: Text('${Personas.label(s.persona)} interviewer · ${Difficulty.label(s.difficulty)}',
                        style: TextStyle(color: palette.mutedForeground)),
                  ),
                ],
              ),
            ),
          ],
        ),
        if (s.hasPlan) ...[
          const SizedBox(height: 12),
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: palette.card,
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: palette.border),
            ),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Icon(Icons.auto_awesome, size: 17, color: AppColors.primary),
                const SizedBox(width: 10),
                Expanded(
                  child: Text.rich(
                    TextSpan(children: [
                      TextSpan(
                        text: '${s.questionPlan.length} questions selected by the fine-tuned ${InterviewTypes.label(s.type)} model',
                        style: const TextStyle(fontWeight: FontWeight.w600),
                      ),
                      TextSpan(
                        text: topics.isEmpty ? '. ' : ' covering $topics. ',
                        style: TextStyle(color: palette.mutedForeground),
                      ),
                      TextSpan(
                        text: 'Your answers are scored against reference answers after the interview.',
                        style: TextStyle(color: palette.mutedForeground),
                      ),
                    ]),
                    style: const TextStyle(fontSize: 13, height: 1.4),
                  ),
                ),
              ],
            ),
          ),
        ],
        const SizedBox(height: 14),
        AppCard(
          glow: true,
          padding: const EdgeInsets.symmetric(vertical: 24, horizontal: 16),
          child: Column(
            children: [
              VoiceOrb(active: live.isActive, speaking: live.speaking),
              const SizedBox(height: 10),
              Semantics(
                liveRegion: true,
                child: _StatusLine(live: live),
              ),
              if (live.error != null) ...[
                const SizedBox(height: 8),
                Text(live.error!, textAlign: TextAlign.center, style: TextStyle(color: Theme.of(context).colorScheme.error, fontSize: 13)),
              ],
              const SizedBox(height: 16),
              _Controls(session: s, live: live, ctrl: ctrl),
            ],
          ),
        ),
        const SizedBox(height: 14),
        CodingPanel(
          sessionId: s.id,
          type: s.type,
          initialSubmissions: d.codeSubmissions,
          onReviewed: (sub) => ctrl.notifyInterviewer(
            buildCodeReviewMessage(
              language: CodeLanguages.labels[sub.language] ?? sub.language,
              question: sub.question,
              score: sub.score,
              feedback: sub.feedback,
            ),
          ),
        ),
        const SizedBox(height: 18),
        Text('Live Transcript', style: Theme.of(context).textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w600)),
        const SizedBox(height: 8),
        if (live.segments.isEmpty)
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(borderRadius: BorderRadius.circular(12), border: Border.all(color: palette.border)),
            child: Text(
              live.isActive ? 'Listening for the first question…' : 'Nothing said yet.',
              style: TextStyle(color: palette.mutedForeground),
            ),
          )
        else
          for (final seg in live.segments)
            Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: TranscriptBubble(isAssistant: seg.role == 'assistant', text: seg.text),
            ),
      ],
    );
  }
}

class _StatusLine extends StatefulWidget {
  const _StatusLine({required this.live});
  final LiveInterviewState live;

  @override
  State<_StatusLine> createState() => _StatusLineState();
}

class _StatusLineState extends State<_StatusLine> {
  Timer? _timer;

  @override
  void initState() {
    super.initState();
    _timer = Timer.periodic(const Duration(seconds: 1), (_) {
      if (widget.live.isActive && mounted) setState(() {});
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final live = widget.live;
    final palette = AppPalette.of(context);
    final String text;
    if (live.phase == CallPhase.connecting) {
      text = 'Connecting…';
    } else if (live.phase == CallPhase.saving) {
      text = 'Saving your interview…';
    } else if (live.isActive) {
      final elapsed = live.callStartedAt == null ? 0 : DateTime.now().difference(live.callStartedAt!).inSeconds;
      text = '${live.speaking ? 'Interviewer speaking' : 'Listening'} · ${formatClock(elapsed)} / ${formatClock(interviewMaxDurationSeconds)}';
    } else if (live.isEnded) {
      text = 'Interview ended';
    } else {
      text = 'Ready when you are';
    }
    return Text(text,
        style: TextStyle(color: palette.mutedForeground, fontWeight: FontWeight.w500, fontFeatures: const [FontFeature.tabularFigures()]));
  }
}

class _Controls extends StatelessWidget {
  const _Controls({required this.session, required this.live, required this.ctrl});

  final InterviewSession session;
  final LiveInterviewState live;
  final LiveInterviewController ctrl;

  @override
  Widget build(BuildContext context) {
    if (live.phase == CallPhase.saving) {
      return const SizedBox(width: 26, height: 26, child: CircularProgressIndicator(strokeWidth: 2.5));
    }
    if (live.isActive) {
      return Wrap(
        alignment: WrapAlignment.center,
        spacing: 10,
        runSpacing: 10,
        children: [
          OutlinedButton.icon(
            onPressed: ctrl.toggleMute,
            icon: Icon(live.muted ? Icons.mic_off_rounded : Icons.mic_rounded, size: 18),
            label: Text(live.muted ? 'Unmute' : 'Mute'),
          ),
          OutlinedButton.icon(
            onPressed: ctrl.toggleSpeaker,
            icon: Icon(live.speakerphone ? Icons.volume_up_rounded : Icons.phone_in_talk_rounded, size: 18),
            label: Text(live.speakerphone ? 'Speaker' : 'Earpiece'),
          ),
          FilledButton.icon(
            style: FilledButton.styleFrom(backgroundColor: Theme.of(context).colorScheme.error),
            onPressed: ctrl.end,
            icon: const Icon(Icons.call_end_rounded, size: 18),
            label: const Text('End Interview'),
          ),
        ],
      );
    }
    if (live.isEnded) {
      return Wrap(
        alignment: WrapAlignment.center,
        spacing: 10,
        runSpacing: 10,
        children: [
          FilledButton.icon(
            onPressed: () => context.pushReplacement(Routes.report(session.id)),
            icon: const Icon(Icons.description_outlined, size: 18),
            label: const Text('View Report Card'),
          ),
          OutlinedButton.icon(
            onPressed: () => context.pushReplacement(Routes.replay(session.id)),
            icon: const Icon(Icons.play_circle_outline_rounded, size: 18),
            label: const Text('Replay'),
          ),
        ],
      );
    }
    return FilledButton.icon(
      key: const Key('begin-interview'),
      style: FilledButton.styleFrom(minimumSize: const Size(200, 50)),
      onPressed: live.phase == CallPhase.connecting ? null : () => ctrl.begin(session),
      icon: live.phase == CallPhase.connecting
          ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
          : const Icon(Icons.mic_rounded),
      label: Text(live.phase == CallPhase.connecting ? 'Connecting…' : 'Begin Interview'),
    );
  }
}
