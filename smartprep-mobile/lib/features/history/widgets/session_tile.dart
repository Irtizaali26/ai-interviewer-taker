import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../core/config/constants.dart';
import '../../../core/config/interview_meta.dart';
import '../../../core/router/routes.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/utils/format.dart';
import '../../../core/widgets/app_card.dart';
import '../../../core/widgets/score_widgets.dart';
import '../../../core/widgets/states.dart';
import '../../interview/data/interview_models.dart';

/// One session row: type icon, title, persona · difficulty · date, status
/// and score. Tapping opens the report (ended) or the interview (not started).
class SessionTile extends StatelessWidget {
  const SessionTile({super.key, required this.session, this.trailing, this.showStatus = true});

  final InterviewSession session;
  final Widget? trailing;
  final bool showStatus;

  @override
  Widget build(BuildContext context) {
    final palette = AppPalette.of(context);
    final s = session;
    final duration = s.duration;
    return InkWell(
      borderRadius: BorderRadius.circular(10),
      onTap: () => context.push(s.isEnded ? Routes.report(s.id) : Routes.interview(s.id)),
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 4),
        child: Row(
          children: [
            IconChip(InterviewMeta.typeIcon(s.type), size: 40),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Flexible(
                        child: Text(InterviewTypes.label(s.type),
                            maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontWeight: FontWeight.w600)),
                      ),
                      if (showStatus) ...[const SizedBox(width: 8), StatusBadge(s.status)],
                    ],
                  ),
                  const SizedBox(height: 3),
                  Text(
                    [
                      Personas.label(s.persona),
                      Difficulty.label(s.difficulty),
                      formatDate(s.createdAt),
                      if (duration != null) formatClock(duration.inSeconds),
                    ].join(' · '),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(color: palette.mutedForeground, fontSize: 12.5),
                  ),
                ],
              ),
            ),
            const SizedBox(width: 8),
            ScoreText(s.report?.overall, fontSize: 18),
            trailing ?? Icon(Icons.chevron_right_rounded, color: palette.mutedForeground),
          ],
        ),
      ),
    );
  }
}
