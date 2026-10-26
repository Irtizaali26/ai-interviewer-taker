import 'package:fl_chart/fl_chart.dart';
import 'package:flutter/material.dart';

import '../../../core/config/constants.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/utils/format.dart';
import '../../../core/widgets/score_widgets.dart';
import '../data/progress_models.dart';

/// Summary tiles (sessions, average, best, improvement, streak, minutes, week).
class StatTiles extends StatelessWidget {
  const StatTiles({super.key, required this.totals});

  final ProgressTotals totals;

  @override
  Widget build(BuildContext context) {
    final t = totals;
    final improvement = t.improvement;
    final tiles = [
      (Icons.mic_none_rounded, 'Sessions', '${t.sessions}', null),
      (Icons.speed_rounded, 'Average score', t.averageScore?.toString() ?? '—', null),
      (Icons.emoji_events_outlined, 'Best score', t.bestScore?.toString() ?? '—', null),
      (
        Icons.trending_up_rounded,
        'Improvement',
        improvement == null ? '—' : formatDelta(improvement),
        improvement == null || improvement == 0 ? null : (improvement > 0 ? AppColors.scoreStrong : AppColors.scoreWeak),
      ),
      (Icons.local_fire_department_outlined, 'Day streak', '${t.streakDays}', null),
      (Icons.timer_outlined, 'Minutes practised', '${t.practiceMinutes}', null),
    ];
    return GridView.count(
      crossAxisCount: 3,
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      mainAxisSpacing: 10,
      crossAxisSpacing: 10,
      childAspectRatio: 1.02,
      children: [for (final (icon, label, value, tone) in tiles) _Tile(icon: icon, label: label, value: value, tone: tone)],
    );
  }
}

class _Tile extends StatelessWidget {
  const _Tile({required this.icon, required this.label, required this.value, this.tone});

  final IconData icon;
  final String label;
  final String value;
  final Color? tone;

  @override
  Widget build(BuildContext context) {
    final palette = AppPalette.of(context);
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: palette.card,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: palette.border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Container(
            width: 30,
            height: 30,
            decoration: BoxDecoration(color: palette.muted, borderRadius: BorderRadius.circular(8)),
            child: Icon(icon, size: 16, color: palette.mutedForeground),
          ),
          Text(value,
              style: TextStyle(
                fontSize: 20,
                fontWeight: FontWeight.w700,
                color: tone ?? palette.foreground,
                fontFeatures: const [FontFeature.tabularFigures()],
              )),
          Text(label, maxLines: 2, style: TextStyle(fontSize: 11.5, height: 1.2, color: palette.mutedForeground)),
        ],
      ),
    );
  }
}

/// Average score per interview type, with best score and change since first.
class TypeProgressList extends StatelessWidget {
  const TypeProgressList({super.key, required this.byType});

  final List<TypeTrend> byType;

  @override
  Widget build(BuildContext context) {
    final palette = AppPalette.of(context);
    return Column(
      children: [
        for (final t in byType)
          Padding(
            padding: const EdgeInsets.only(bottom: 16),
            child: Column(
              children: [
                ScoreBar(
                  label: InterviewTypes.label(t.type),
                  value: t.average,
                  marker: Container(
                    width: 8,
                    height: 8,
                    decoration: BoxDecoration(color: AppColors.forType(t.type), shape: BoxShape.circle),
                  ),
                ),
                const SizedBox(height: 5),
                Row(
                  children: [
                    Text('${plural(t.count, 'session')} · best ${t.best}',
                        style: TextStyle(fontSize: 12, color: palette.mutedForeground)),
                    const Spacer(),
                    if (t.change != null && t.change != 0)
                      Row(
                        children: [
                          Icon(t.change! > 0 ? Icons.trending_up_rounded : Icons.trending_down_rounded,
                              size: 15, color: t.change! > 0 ? AppColors.scoreStrong : AppColors.scoreWeak),
                          const SizedBox(width: 3),
                          Text('${formatDelta(t.change!)} since first',
                              style: TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.w600,
                                color: t.change! > 0 ? AppColors.scoreStrong : AppColors.scoreWeak,
                              )),
                        ],
                      ),
                  ],
                ),
              ],
            ),
          ),
      ],
    );
  }
}

/// Sessions per week for the last eight weeks.
class ActivityChart extends StatelessWidget {
  const ActivityChart({super.key, required this.activity});

  final List<WeekActivity> activity;

  @override
  Widget build(BuildContext context) {
    final palette = AppPalette.of(context);
    final maxCount = activity.fold<int>(0, (m, w) => w.count > m ? w.count : m);
    final maxY = (maxCount < 3 ? 3 : maxCount + 1).toDouble();
    return SizedBox(
      height: 170,
      child: Semantics(
        label: 'Bar chart of practice sessions per week',
        child: BarChart(
          BarChartData(
            maxY: maxY,
            borderData: FlBorderData(show: false),
            gridData: FlGridData(
              drawVerticalLine: false,
              horizontalInterval: 1,
              getDrawingHorizontalLine: (_) => FlLine(color: palette.border, strokeWidth: 1, dashArray: [3, 3]),
            ),
            titlesData: FlTitlesData(
              topTitles: const AxisTitles(),
              rightTitles: const AxisTitles(),
              leftTitles: AxisTitles(
                sideTitles: SideTitles(
                  showTitles: true,
                  interval: 1,
                  reservedSize: 24,
                  getTitlesWidget: (v, meta) => SideTitleWidget(
                    meta: meta,
                    child: Text(v.toInt().toString(), style: TextStyle(fontSize: 11, color: palette.mutedForeground)),
                  ),
                ),
              ),
              bottomTitles: AxisTitles(
                sideTitles: SideTitles(
                  showTitles: true,
                  reservedSize: 24,
                  getTitlesWidget: (v, meta) {
                    final i = v.toInt();
                    if (i.isOdd || i >= activity.length) return const SizedBox.shrink();
                    return SideTitleWidget(
                      meta: meta,
                      child: Text(formatShortDate(activity[i].weekStart), style: TextStyle(fontSize: 10.5, color: palette.mutedForeground)),
                    );
                  },
                ),
              ),
            ),
            barTouchData: BarTouchData(
              touchTooltipData: BarTouchTooltipData(
                getTooltipColor: (_) => palette.foreground,
                getTooltipItem: (group, _, rod, _) => BarTooltipItem(
                  'Week of ${formatShortDate(activity[group.x].weekStart)}\n${plural(rod.toY.toInt(), 'session')}',
                  TextStyle(color: palette.card, fontSize: 12),
                ),
              ),
            ),
            barGroups: [
              for (var i = 0; i < activity.length; i++)
                BarChartGroupData(x: i, barRods: [
                  BarChartRodData(
                    toY: activity[i].count.toDouble(),
                    color: AppColors.primary,
                    width: 16,
                    borderRadius: const BorderRadius.vertical(top: Radius.circular(6)),
                  ),
                ]),
            ],
          ),
        ),
      ),
    );
  }
}

/// Recurring weak areas and strengths, as tag chips with counts.
class FocusAreas extends StatelessWidget {
  const FocusAreas({super.key, required this.weakAreas, required this.strengths});

  final List<TagCount> weakAreas;
  final List<TagCount> strengths;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _TagGroup(
          icon: Icons.warning_amber_rounded,
          color: AppColors.scoreWeak,
          title: 'Recurring weak areas',
          tags: weakAreas,
          empty: 'No recurring weak areas — nice.',
        ),
        const SizedBox(height: 16),
        _TagGroup(
          icon: Icons.thumb_up_alt_outlined,
          color: AppColors.scoreStrong,
          title: 'Consistent strengths',
          tags: strengths,
          empty: 'Strengths appear once answers score 80+.',
        ),
      ],
    );
  }
}

class _TagGroup extends StatelessWidget {
  const _TagGroup({required this.icon, required this.color, required this.title, required this.tags, required this.empty});

  final IconData icon;
  final Color color;
  final String title;
  final List<TagCount> tags;
  final String empty;

  @override
  Widget build(BuildContext context) {
    final palette = AppPalette.of(context);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(children: [
          Icon(icon, size: 17, color: color),
          const SizedBox(width: 6),
          Text(title, style: const TextStyle(fontWeight: FontWeight.w600)),
        ]),
        const SizedBox(height: 8),
        if (tags.isEmpty)
          Text(empty, style: TextStyle(fontSize: 12.5, color: palette.mutedForeground))
        else
          Wrap(
            spacing: 6,
            runSpacing: 6,
            children: [
              for (final t in tags)
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                  decoration: BoxDecoration(color: palette.muted, borderRadius: BorderRadius.circular(99)),
                  child: Text(t.count > 1 ? '${t.label}  ×${t.count}' : t.label, style: const TextStyle(fontSize: 12.5)),
                ),
            ],
          ),
      ],
    );
  }
}
