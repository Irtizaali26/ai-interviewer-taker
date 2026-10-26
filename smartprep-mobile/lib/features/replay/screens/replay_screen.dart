import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/scheduler.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:just_audio/just_audio.dart';

import '../../../core/config/constants.dart';
import '../../../core/providers.dart';
import '../../../core/router/routes.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/utils/format.dart';
import '../../../core/widgets/app_card.dart';
import '../../../core/widgets/score_widgets.dart';
import '../../../core/widgets/states.dart';
import '../../interview/data/interview_models.dart';
import '../../interview/widgets/transcript_bubbles.dart';
import '../services/replay_math.dart';

final replayProvider = FutureProvider.autoDispose.family<ReplayData, String>(
  (ref, id) => ref.watch(interviewApiProvider).getReplay(id),
);

class ReplayScreen extends ConsumerWidget {
  const ReplayScreen({super.key, required this.sessionId});
  final String sessionId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final replay = ref.watch(replayProvider(sessionId));
    return Scaffold(
      appBar: AppBar(
        title: const Text('Replay'),
        actions: [
          IconButton(
            tooltip: 'Report card',
            onPressed: () => context.push(Routes.report(sessionId)),
            icon: const Icon(Icons.description_outlined),
          ),
        ],
      ),
      body: replay.when(
        loading: () => const LoadingList(count: 2, height: 200),
        error: (e, _) => ErrorView(message: e.toString(), onRetry: () => ref.invalidate(replayProvider(sessionId))),
        data: (data) => data.turns.isEmpty
            ? Padding(
                padding: const EdgeInsets.all(16),
                child: EmptyState(icon: Icons.subscriptions_outlined, message: 'This interview has no recorded conversation.'),
              )
            : _ReplayPlayer(data: data),
      ),
    );
  }
}

class _ReplayPlayer extends StatefulWidget {
  const _ReplayPlayer({required this.data});
  final ReplayData data;

  @override
  State<_ReplayPlayer> createState() => _ReplayPlayerState();
}

class _ReplayPlayerState extends State<_ReplayPlayer> with SingleTickerProviderStateMixin {
  static const _rates = [1.0, 1.25, 1.5, 2.0];
  static const _skip = 10.0;

  late final Ticker _ticker = createTicker(_onTick);
  AudioPlayer? _audio;
  StreamSubscription<PlayerState>? _audioState;
  Duration _lastTick = Duration.zero;

  double _time = 0;
  bool _playing = false;
  double _rate = 1;
  bool _audioFailed = false;
  bool _audioLoading = false;
  double _audioDuration = 0;
  bool _follow = true;

  final _itemKeys = <int, GlobalKey>{};
  int _lastActive = -1;

  ReplayData get data => widget.data;
  bool get _usesAudio => data.recordingUrl != null && !_audioFailed;
  double get _duration => [data.durationSec, if (_usesAudio) _audioDuration].reduce((a, b) => a > b ? a : b);

  @override
  void initState() {
    super.initState();
    if (data.recordingUrl != null) _initAudio(data.recordingUrl!);
  }

  Future<void> _initAudio(String url) async {
    final player = AudioPlayer();
    _audio = player;
    setState(() => _audioLoading = true);
    try {
      final d = await player.setUrl(url);
      if (!mounted) return;
      _audioDuration = (d?.inMilliseconds ?? 0) / 1000;
      _audioState = player.playerStateStream.listen((s) {
        if (s.processingState == ProcessingState.completed && mounted) {
          _pause();
          setState(() => _time = _duration);
        }
      });
    } catch (_) {
      // Expired or unreachable recording link — replay the text timeline instead.
      _audioFailed = true;
      await player.dispose();
      _audio = null;
    } finally {
      if (mounted) setState(() => _audioLoading = false);
    }
  }

  @override
  void dispose() {
    _ticker.dispose();
    _audioState?.cancel();
    _audio?.dispose();
    super.dispose();
  }

  void _onTick(Duration elapsed) {
    final delta = (elapsed - _lastTick).inMicroseconds / 1e6;
    _lastTick = elapsed;
    double next;
    if (_usesAudio && _audio != null) {
      next = _audio!.position.inMilliseconds / 1000;
    } else {
      next = _time + delta * _rate;
      if (next >= _duration) {
        next = _duration;
        _pause();
      }
    }
    setState(() => _time = next);
    _followActive();
  }

  Future<void> _play() async {
    if (_time >= _duration - 0.05) await _seek(0);
    if (_usesAudio && _audio != null) {
      try {
        await _audio!.setSpeed(_rate);
        unawaited(_audio!.play());
      } catch (_) {
        setState(() => _audioFailed = true);
      }
    }
    _lastTick = Duration.zero;
    if (!_ticker.isActive) _ticker.start();
    setState(() => _playing = true);
  }

  void _pause() {
    _audio?.pause();
    if (_ticker.isActive) _ticker.stop();
    if (mounted) setState(() => _playing = false);
  }

  Future<void> _seek(double sec) async {
    final next = sec.clamp(0.0, _duration);
    if (_usesAudio && _audio != null) await _audio!.seek(Duration(milliseconds: (next * 1000).round()));
    setState(() => _time = next);
    _lastActive = -1;
    _followActive(force: true);
  }

  Future<void> _setRate(double r) async {
    setState(() => _rate = r);
    if (_usesAudio) await _audio?.setSpeed(r);
  }

  void _followActive({bool force = false}) {
    if (!_follow) return;
    final i = activeTurnIndex(data.turns, _time);
    if (i < 0 || (i == _lastActive && !force)) return;
    _lastActive = i;
    final ctx = _itemKeys[i]?.currentContext;
    if (ctx != null) {
      Scrollable.ensureVisible(ctx, alignment: 0.35, duration: const Duration(milliseconds: 300), curve: Curves.easeOut);
    }
  }

  @override
  Widget build(BuildContext context) {
    final palette = AppPalette.of(context);
    final s = data.session;
    final active = activeTurnIndex(data.turns, _time);
    final activeTurn = active >= 0 ? data.turns[active] : null;
    final answers = data.turns.where((t) => !t.isAssistant).length;

    return CustomScrollView(
      slivers: [
        SliverPadding(
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 0),
          sliver: SliverToBoxAdapter(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text('${InterviewTypes.label(s.type)} Interview',
                    style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w700)),
                const SizedBox(height: 3),
                Text('${Personas.label(s.persona)} interviewer · ${Difficulty.label(s.difficulty)} · ${formatDateTime(s.createdAt)}',
                    style: TextStyle(color: palette.mutedForeground, fontSize: 13)),
                const SizedBox(height: 14),
                AppCard(
                  glow: true,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Row(
                        children: [
                          Flexible(
                            child: Pill(
                              _usesAudio ? 'Audio replay' : 'Transcript replay',
                              icon: _usesAudio ? Icons.headphones_rounded : Icons.graphic_eq_rounded,
                            ),
                          ),
                          const Spacer(),
                          if (data.reportScore != null) ...[
                            Text('Score ', style: TextStyle(color: palette.mutedForeground, fontSize: 13)),
                            ScoreText(data.reportScore, fontSize: 15),
                          ],
                        ],
                      ),
                      const SizedBox(height: 6),
                      Text(ReplaySources.labels[data.source] ?? '', style: TextStyle(color: palette.mutedForeground, fontSize: 12.5)),
                      if (_audioFailed)
                        Padding(
                          padding: const EdgeInsets.only(top: 4),
                          child: Text('The call recording is no longer available, so the transcript is replayed on its own timeline.',
                              style: TextStyle(color: palette.mutedForeground, fontSize: 12.5)),
                        ),
                      const SizedBox(height: 12),
                      Container(
                        constraints: const BoxConstraints(minHeight: 84),
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: palette.card,
                          borderRadius: BorderRadius.circular(12),
                          border: Border.all(color: palette.border),
                        ),
                        child: Semantics(
                          liveRegion: true,
                          child: activeTurn == null
                              ? Text('Press play to replay the interview.', style: TextStyle(color: palette.mutedForeground))
                              : Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(activeTurn.isAssistant ? 'Interviewer' : 'You',
                                        style: TextStyle(
                                          fontSize: 12,
                                          fontWeight: FontWeight.w600,
                                          color: activeTurn.isAssistant ? AppColors.primary : palette.mutedForeground,
                                        )),
                                    const SizedBox(height: 3),
                                    Text(activeTurn.text, maxLines: 5, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 15.5, height: 1.4)),
                                  ],
                                ),
                        ),
                      ),
                      const SizedBox(height: 14),
                      _Timeline(turns: data.turns, time: _time, duration: _duration, onSeek: _seek),
                      const SizedBox(height: 10),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          IconButton.outlined(
                            tooltip: 'Back ${_skip.toInt()} seconds',
                            onPressed: () => _seek(_time - _skip),
                            icon: const Icon(Icons.replay_10_rounded),
                          ),
                          const SizedBox(width: 14),
                          SizedBox(
                            width: 64,
                            height: 64,
                            child: IconButton.filled(
                              tooltip: _playing ? 'Pause' : 'Play',
                              iconSize: 34,
                              onPressed: _audioLoading ? null : (_playing ? _pause : _play),
                              icon: _audioLoading
                                  ? const SizedBox(width: 24, height: 24, child: CircularProgressIndicator(strokeWidth: 2.5, color: Colors.white))
                                  : Icon(_playing ? Icons.pause_rounded : Icons.play_arrow_rounded),
                            ),
                          ),
                          const SizedBox(width: 14),
                          IconButton.outlined(
                            tooltip: 'Forward ${_skip.toInt()} seconds',
                            onPressed: () => _seek(_time + _skip),
                            icon: const Icon(Icons.forward_10_rounded),
                          ),
                        ],
                      ),
                      const SizedBox(height: 10),
                      Wrap(
                        alignment: WrapAlignment.center,
                        spacing: 6,
                        runSpacing: 6,
                        children: [
                          for (final r in _rates)
                            SelectPill(label: '${r == r.roundToDouble() ? r.toInt() : r}×', selected: _rate == r, onTap: () => _setRate(r)),
                        ],
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 16),
                Row(
                  children: [
                    Expanded(
                      child: Text.rich(
                        TextSpan(children: [
                          TextSpan(text: 'Transcript', style: Theme.of(context).textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w600)),
                          TextSpan(text: ' · ${plural(answers, 'answer')}', style: TextStyle(color: palette.mutedForeground, fontSize: 13)),
                        ]),
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                    Text('Follow', style: TextStyle(color: palette.mutedForeground, fontSize: 13)),
                    Switch(value: _follow, onChanged: (v) => setState(() => _follow = v)),
                  ],
                ),
                const SizedBox(height: 4),
              ],
            ),
          ),
        ),
        SliverPadding(
          padding: const EdgeInsets.fromLTRB(16, 0, 16, 32),
          sliver: SliverList.separated(
            itemCount: data.turns.length,
            separatorBuilder: (_, _) => const SizedBox(height: 8),
            itemBuilder: (context, i) {
              final turn = data.turns[i];
              final key = _itemKeys.putIfAbsent(i, GlobalKey.new);
              return TranscriptBubble(
                key: key,
                isAssistant: turn.isAssistant,
                text: turn.text,
                caption: formatClock(turn.startSec),
                highlighted: i == active,
                dimmed: active >= 0 && i != active,
                speaking: i == active && _playing && isSpeaking(turn, _time),
                onTap: () => _seek(turn.startSec),
              );
            },
          ),
        ),
      ],
    );
  }
}

/// Segmented timeline (interviewer grey, candidate blue) with a draggable
/// playhead. A transparent Slider on top makes it accessible and seekable.
class _Timeline extends StatelessWidget {
  const _Timeline({required this.turns, required this.time, required this.duration, required this.onSeek});

  final List<ReplayTurn> turns;
  final double time;
  final double duration;
  final ValueChanged<double> onSeek;

  @override
  Widget build(BuildContext context) {
    final palette = AppPalette.of(context);
    return Column(
      children: [
        SizedBox(
          height: 32,
          child: Stack(
            alignment: Alignment.center,
            children: [
              Positioned.fill(
                child: CustomPaint(
                  painter: _TimelinePainter(
                    turns: turns,
                    time: time,
                    duration: duration,
                    track: palette.muted,
                    assistant: palette.mutedForeground.withValues(alpha: 0.45),
                  ),
                ),
              ),
              SliderTheme(
                data: SliderThemeData(
                  trackHeight: 0,
                  activeTrackColor: Colors.transparent,
                  inactiveTrackColor: Colors.transparent,
                  thumbColor: AppColors.primary,
                  overlayColor: AppColors.primary.withValues(alpha: 0.12),
                  thumbShape: const RoundSliderThumbShape(enabledThumbRadius: 8),
                  padding: EdgeInsets.zero,
                ),
                child: Slider(
                  value: duration > 0 ? time.clamp(0, duration) : 0,
                  max: duration > 0 ? duration : 1,
                  semanticFormatterCallback: (v) => '${formatClock(v)} of ${formatClock(duration)}',
                  onChanged: onSeek,
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 4),
        Row(
          children: [
            Text(formatClock(time), style: TextStyle(fontSize: 12, color: palette.mutedForeground)),
            Expanded(
              child: Wrap(
                alignment: WrapAlignment.center,
                spacing: 10,
                children: [
                  _legend(palette.mutedForeground.withValues(alpha: 0.45), 'Interviewer', palette),
                  _legend(AppColors.primary.withValues(alpha: 0.65), 'You', palette),
                ],
              ),
            ),
            Text(formatClock(duration), style: TextStyle(fontSize: 12, color: palette.mutedForeground)),
          ],
        ),
      ],
    );
  }

  Widget _legend(Color c, String label, AppPalette palette) => Row(mainAxisSize: MainAxisSize.min, children: [
        Container(width: 8, height: 8, decoration: BoxDecoration(color: c, shape: BoxShape.circle)),
        const SizedBox(width: 4),
        Text(label, style: TextStyle(fontSize: 12, color: palette.mutedForeground)),
      ]);
}

class _TimelinePainter extends CustomPainter {
  _TimelinePainter({required this.turns, required this.time, required this.duration, required this.track, required this.assistant});

  final List<ReplayTurn> turns;
  final double time;
  final double duration;
  final Color track;
  final Color assistant;

  @override
  void paint(Canvas canvas, Size size) {
    const h = 8.0;
    final top = (size.height - h) / 2;
    final rrect = RRect.fromRectAndRadius(Rect.fromLTWH(0, top, size.width, h), const Radius.circular(4));
    canvas.save();
    canvas.clipRRect(rrect);
    canvas.drawRRect(rrect, Paint()..color = track);
    for (final t in turns) {
      final left = timelineFraction(t.startSec, duration) * size.width;
      final right = timelineFraction(t.endSec, duration) * size.width;
      canvas.drawRect(
        Rect.fromLTRB(left, top, (right - left) < 2 ? left + 2 : right, top + h),
        Paint()..color = t.isAssistant ? assistant : AppColors.primary.withValues(alpha: 0.65),
      );
    }
    canvas.drawRect(
      Rect.fromLTWH(0, top, timelineFraction(time, duration) * size.width, h),
      Paint()..color = AppColors.primary.withValues(alpha: 0.18),
    );
    canvas.restore();
  }

  @override
  bool shouldRepaint(_TimelinePainter old) => old.time != time || old.duration != duration || old.turns != turns;
}
