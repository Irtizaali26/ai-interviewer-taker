import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../theme/app_colors.dart';
import '../utils/format.dart';

/// Labelled horizontal score bar coloured by score band (site's ScoreBar).
class ScoreBar extends StatelessWidget {
  const ScoreBar({super.key, required this.label, required this.value, this.hint, this.marker});

  final String label;
  final num? value;
  final String? hint;
  final Widget? marker;

  @override
  Widget build(BuildContext context) {
    final palette = AppPalette.of(context);
    final v = (value ?? 0).clamp(0, 100).round();
    return Semantics(
      label: '$label $v out of 100',
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              if (marker != null) ...[marker!, const SizedBox(width: 6)],
              Expanded(child: Text(label, style: const TextStyle(fontWeight: FontWeight.w500, fontSize: 14))),
              Text('$v', style: TextStyle(color: palette.mutedForeground, fontFeatures: const [FontFeature.tabularFigures()])),
            ],
          ),
          const SizedBox(height: 6),
          ClipRRect(
            borderRadius: BorderRadius.circular(99),
            child: TweenAnimationBuilder<double>(
              tween: Tween(begin: 0, end: v / 100),
              duration: const Duration(milliseconds: 600),
              curve: Curves.easeOutCubic,
              builder: (_, f, _) => LinearProgressIndicator(
                value: f,
                minHeight: 6,
                backgroundColor: palette.muted,
                valueColor: AlwaysStoppedAnimation(AppColors.forScore(v)),
              ),
            ),
          ),
          if (hint != null) ...[
            const SizedBox(height: 4),
            Text(hint!, style: TextStyle(color: palette.mutedForeground, fontSize: 12)),
          ],
        ],
      ),
    );
  }
}

/// Circular overall-score gauge (site's ScoreGauge).
class ScoreGauge extends StatelessWidget {
  const ScoreGauge({super.key, required this.score, this.size = 132});

  final int score;
  final double size;

  @override
  Widget build(BuildContext context) {
    final palette = AppPalette.of(context);
    final color = AppColors.forScore(score);
    return Semantics(
      label: 'Overall score $score, ${scoreLabel(score)}',
      child: SizedBox(
        width: size,
        height: size,
        child: TweenAnimationBuilder<double>(
          tween: Tween(begin: 0, end: score / 100),
          duration: const Duration(milliseconds: 800),
          curve: Curves.easeOutCubic,
          builder: (_, f, _) => CustomPaint(
            painter: _GaugePainter(fraction: f, color: color, track: palette.muted),
            child: Center(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text('${(f * 100).round()}',
                      style: TextStyle(fontSize: size * 0.28, fontWeight: FontWeight.w700, color: color, height: 1)),
                  const SizedBox(height: 4),
                  Text(scoreLabel(score), style: TextStyle(color: palette.mutedForeground, fontSize: 13)),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _GaugePainter extends CustomPainter {
  _GaugePainter({required this.fraction, required this.color, required this.track});

  final double fraction;
  final Color color;
  final Color track;

  @override
  void paint(Canvas canvas, Size size) {
    const stroke = 11.0;
    final rect = Offset.zero & size;
    final arcRect = rect.deflate(stroke / 2);
    final base = Paint()
      ..color = track
      ..style = PaintingStyle.stroke
      ..strokeWidth = stroke
      ..strokeCap = StrokeCap.round;
    canvas.drawArc(arcRect, 0, math.pi * 2, false, base);
    final fg = Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeWidth = stroke
      ..strokeCap = StrokeCap.round;
    canvas.drawArc(arcRect, -math.pi / 2, math.pi * 2 * fraction, false, fg);
  }

  @override
  bool shouldRepaint(_GaugePainter old) => old.fraction != fraction || old.color != color || old.track != track;
}

/// Large score number tinted by band.
class ScoreText extends StatelessWidget {
  const ScoreText(this.score, {super.key, this.fontSize = 20});

  final int? score;
  final double fontSize;

  @override
  Widget build(BuildContext context) {
    final palette = AppPalette.of(context);
    return Text(
      score == null ? '—' : '$score',
      style: TextStyle(
        fontSize: fontSize,
        fontWeight: FontWeight.w700,
        color: score == null ? palette.mutedForeground : AppColors.forScore(score!),
        fontFeatures: const [FontFeature.tabularFigures()],
      ),
    );
  }
}
