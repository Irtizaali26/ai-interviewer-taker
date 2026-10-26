import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../../../core/theme/app_colors.dart';

/// The site's voice orb: grows and shows equalizer bars + pulsing rings while
/// the interviewer speaks; calm mic icon while listening. Decorative only —
/// the status text below it carries the meaning for screen readers.
class VoiceOrb extends StatefulWidget {
  const VoiceOrb({super.key, required this.active, required this.speaking});

  final bool active;
  final bool speaking;

  @override
  State<VoiceOrb> createState() => _VoiceOrbState();
}

class _VoiceOrbState extends State<VoiceOrb> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(vsync: this, duration: const Duration(milliseconds: 2200))..repeat();

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final palette = AppPalette.of(context);
    return ExcludeSemantics(
      child: SizedBox(
        width: 168,
        height: 168,
        child: AnimatedBuilder(
          animation: _c,
          builder: (context, _) {
            return Stack(
              alignment: Alignment.center,
              children: [
                if (widget.active && widget.speaking)
                  for (final delay in [0.0, 0.35])
                    _Ring(progress: (_c.value + delay) % 1.0),
                AnimatedContainer(
                  duration: const Duration(milliseconds: 300),
                  width: widget.speaking ? 104 : 96,
                  height: widget.speaking ? 104 : 96,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    color: widget.speaking ? AppColors.primary.withValues(alpha: 0.12) : palette.muted,
                    border: Border.all(color: widget.speaking ? AppColors.primary : palette.border, width: 4),
                    boxShadow: [
                      if (widget.active)
                        BoxShadow(color: AppColors.primary.withValues(alpha: 0.18), blurRadius: 24, spreadRadius: 2),
                    ],
                  ),
                  child: widget.speaking
                      ? _Equalizer(t: _c.value)
                      : Icon(Icons.mic_rounded, size: 34, color: widget.active ? AppColors.primary : palette.mutedForeground),
                ),
              ],
            );
          },
        ),
      ),
    );
  }
}

class _Ring extends StatelessWidget {
  const _Ring({required this.progress});
  final double progress;

  @override
  Widget build(BuildContext context) {
    final size = 104 + 64 * progress;
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        border: Border.all(color: AppColors.primary.withValues(alpha: 0.45 * (1 - progress)), width: 2),
      ),
    );
  }
}

class _Equalizer extends StatelessWidget {
  const _Equalizer({required this.t});
  final double t;

  @override
  Widget build(BuildContext context) {
    const phases = [0.0, 0.55, 1.1, 0.55, 0.0];
    return Row(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        for (final p in phases)
          Container(
            margin: const EdgeInsets.symmetric(horizontal: 2.5),
            width: 5,
            height: 10 + 24 * (0.5 + 0.5 * math.sin((t * 2 * math.pi * 2) + p * math.pi)),
            decoration: BoxDecoration(color: AppColors.primary, borderRadius: BorderRadius.circular(4)),
          ),
      ],
    );
  }
}
