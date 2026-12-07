import 'package:flutter/material.dart';

import '../../../core/theme/app_colors.dart';

/// Chat bubble for one transcript turn — interviewer left (muted), candidate
/// right (primary tint). Shared by the live interview and replay screens.
class TranscriptBubble extends StatelessWidget {
  const TranscriptBubble({
    super.key,
    required this.isAssistant,
    required this.text,
    this.caption,
    this.highlighted = false,
    this.dimmed = false,
    this.speaking = false,
    this.onTap,
  });

  final bool isAssistant;
  final String text;
  final String? caption;
  final bool highlighted;
  final bool dimmed;
  final bool speaking;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final palette = AppPalette.of(context);
    final bubble = AnimatedContainer(
      duration: const Duration(milliseconds: 200),
      constraints: BoxConstraints(maxWidth: MediaQuery.sizeOf(context).width * 0.8),
      padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 9),
      decoration: BoxDecoration(
        color: isAssistant ? palette.muted : AppColors.primary.withValues(alpha: 0.10),
        borderRadius: BorderRadius.only(
          topLeft: Radius.circular(isAssistant ? 4 : 16),
          topRight: Radius.circular(isAssistant ? 16 : 4),
          bottomLeft: const Radius.circular(16),
          bottomRight: const Radius.circular(16),
        ),
        border: highlighted ? Border.all(color: AppColors.primary, width: 2) : null,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                isAssistant ? 'Interviewer' : 'You',
                style: TextStyle(
                  fontSize: 11.5,
                  fontWeight: FontWeight.w600,
                  color: isAssistant ? AppColors.primary : palette.foreground.withValues(alpha: 0.7),
                ),
              ),
              if (caption != null) ...[
                const SizedBox(width: 6),
                Text(caption!, style: TextStyle(fontSize: 11.5, color: palette.mutedForeground)),
              ],
              if (speaking) ...[
                const SizedBox(width: 6),
                const Icon(Icons.graphic_eq_rounded, size: 14, color: AppColors.primary),
              ],
            ],
          ),
          const SizedBox(height: 2),
          Text(
            text,
            style: TextStyle(
              fontSize: 14.5,
              height: 1.4,
              color: dimmed ? palette.foreground.withValues(alpha: 0.55) : palette.foreground,
            ),
          ),
        ],
      ),
    );
    return Align(
      alignment: isAssistant ? Alignment.centerLeft : Alignment.centerRight,
      child: onTap == null ? bubble : GestureDetector(onTap: onTap, child: bubble),
    );
  }
}
