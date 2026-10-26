import 'package:fl_chart/fl_chart.dart';
import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../../core/config/constants.dart';
import '../../../core/router/routes.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/utils/format.dart';
import '../../../core/widgets/states.dart';
import '../data/progress_models.dart';

/// Score trend over time. Overall view: one line with dots coloured by
/// interview type. Sub-score view: relevance / keywords / fluency lines.
/// Filter to one type; tap a point to open that session's report.
class ScoreTrendChart extends StatefulWidget {
  const ScoreTrendChart({super.key, required this.timeline});

  final List<TimelinePoint> timeline;

  @override
  State<ScoreTrendChart> createState() => _ScoreTrendChartState();
}

class _ScoreTrendChartState extends State<ScoreTrendChart> {
  String? _type;
  bool _breakdown = false;

  @override
  Widget build(BuildContext context) {
    final palette = AppPalette.of(context);
    final types = widget.timeline.map((t) => t.type).toSet().toList();
    final data = widget.timeline.where((t) => _type == null || t.type == _type).toList();

    LineChartBarData line(int? Function(TimelinePoint) value, Color color, {bool typeDots = false}) {
      final spots = <FlSpot>[];
      for (var i = 0; i < data.length; i++) {
        final v = value(data[i]);
        if (v != null) spots.add(FlSpot(i.toDouble(), v.toDouble()));
      }
      return LineChartBarData(
        spots: spots,
        isCurved: true,
        preventCurveOverShooting: true,
        color: color,
        barWidth: 2.6,
        dotData: FlDotData(
          getDotPainter: (spot, _, _, _) => FlDotCirclePainter(
            radius: 4.5,
            color: typeDots ? AppColors.forType(data[spot.x.toInt()].type) : color,
            strokeWidth: 2,
            strokeColor: palette.card,
          ),
        ),
      );
    }

    final lines = _breakdown
        ? [
            line((t) => t.relevance, AppColors.metricRelevance),
            line((t) => t.keyword, AppColors.metricKeyword),
            line((t) => t.fluency, AppColors.metricFluency),
          ]
        : [line((t) => t.overall, AppColors.primary, typeDots: _type == null)];

    final labelEvery = (data.length / 4).ceil().clamp(1, 1000);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: Row(
            children: [
              SelectPill(label: 'All types', selected: _type == null, onTap: () => setState(() => _type = null)),
              for (final t in types) ...[
                const SizedBox(width: 6),
                SelectPill(
                  label: InterviewTypes.label(t),
                  selected: _type == t,
                  dotColor: AppColors.forType(t),
                  onTap: () => setState(() => _type = t),
                ),
              ],
            ],
          ),
        ),
        const SizedBox(height: 8),
        Wrap(
          spacing: 6,
          runSpacing: 6,
          children: [
            SelectPill(label: 'Overall score', selected: !_breakdown, onTap: () => setState(() => _breakdown = false)),
            SelectPill(label: 'Sub-scores', selected: _breakdown, onTap: () => setState(() => _breakdown = true)),
          ],
        ),
        const SizedBox(height: 16),
        Container(
          height: 220,
          // Room for the last date label, which fl_chart centres on the final point.
          padding: const EdgeInsets.only(right: 18),
          child: Semantics(
            label: 'Line chart of interview scores over time',
            child: LineChart(
              LineChartData(
                minY: 0,
                maxY: 100,
                minX: 0,
                maxX: (data.length - 1).clamp(1, 100000).toDouble(),
                lineBarsData: lines,
                gridData: FlGridData(
                  drawVerticalLine: false,
                  horizontalInterval: 25,
                  getDrawingHorizontalLine: (_) => FlLine(color: palette.border, strokeWidth: 1, dashArray: [3, 3]),
                ),
                borderData: FlBorderData(show: false),
                extraLinesData: ExtraLinesData(horizontalLines: [
                  HorizontalLine(
                    y: ScoreThresholds.strong.toDouble(),
                    color: AppColors.scoreStrong.withValues(alpha: 0.7),
                    strokeWidth: 1.2,
                    dashArray: [5, 5],
                  ),
                ]),
                titlesData: FlTitlesData(
                  topTitles: const AxisTitles(),
                  rightTitles: const AxisTitles(),
                  leftTitles: AxisTitles(
                    sideTitles: SideTitles(
                      showTitles: true,
                      interval: 25,
                      reservedSize: 30,
                      getTitlesWidget: (v, meta) => SideTitleWidget(
                        meta: meta,
                        child: Text(v.toInt().toString(), style: TextStyle(fontSize: 11, color: palette.mutedForeground)),
                      ),
                    ),
                  ),
                  bottomTitles: AxisTitles(
                    sideTitles: SideTitles(
                      showTitles: true,
                      interval: 1,
                      reservedSize: 24,
                      getTitlesWidget: (v, meta) {
                        final i = v.toInt();
                        if (i < 0 || i >= data.length || v != i.toDouble() || i % labelEvery != 0) {
                          return const SizedBox.shrink();
                        }
                        return SideTitleWidget(
                          meta: meta,
                          child: Text(formatShortDate(data[i].date), style: TextStyle(fontSize: 11, color: palette.mutedForeground)),
                        );
                      },
                    ),
                  ),
                ),
                lineTouchData: LineTouchData(
                  handleBuiltInTouches: true,
                  touchTooltipData: LineTouchTooltipData(
                    getTooltipColor: (_) => palette.foreground,
                    fitInsideHorizontally: true,
                    fitInsideVertically: true,
                    getTooltipItems: (spots) => spots.map((s) {
                      final p = data[s.x.toInt()];
                      final name = _breakdown ? ['Relevance', 'Keywords', 'Fluency'][s.barIndex] : 'Score';
                      final header = s == spots.first ? '${InterviewTypes.label(p.type)} · ${formatDate(p.date)}\n' : '';
                      return LineTooltipItem(
                        '$header$name: ${s.y.toInt()}',
                        TextStyle(color: palette.card, fontSize: 12, fontWeight: FontWeight.w500),
                      );
                    }).toList(),
                  ),
                  touchCallback: (event, response) {
                    if (event is! FlTapUpEvent) return;
                    final spot = response?.lineBarSpots?.firstOrNull;
                    if (spot == null) return;
                    context.push(Routes.report(data[spot.x.toInt()].sessionId));
                  },
                ),
              ),
            ),
          ),
        ),
        const SizedBox(height: 10),
        Wrap(
          spacing: 12,
          runSpacing: 4,
          children: [
            if (!_breakdown)
              for (final t in types) _LegendDot(color: AppColors.forType(t), label: InterviewTypes.label(t))
            else ...const [
              _LegendDot(color: AppColors.metricRelevance, label: 'Relevance', line: true),
              _LegendDot(color: AppColors.metricKeyword, label: 'Keywords', line: true),
              _LegendDot(color: AppColors.metricFluency, label: 'Fluency', line: true),
            ],
            const _LegendDot(color: AppColors.scoreStrong, label: 'Strong (80+)', line: true),
          ],
        ),
        const SizedBox(height: 4),
        Text('Tap a point to open its report', style: TextStyle(color: palette.mutedForeground, fontSize: 11.5)),
      ],
    );
  }
}

class _LegendDot extends StatelessWidget {
  const _LegendDot({required this.color, required this.label, this.line = false});

  final Color color;
  final String label;
  final bool line;

  @override
  Widget build(BuildContext context) => Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: line ? 12 : 8,
            height: line ? 3 : 8,
            decoration: BoxDecoration(color: color, borderRadius: BorderRadius.circular(4)),
          ),
          const SizedBox(width: 5),
          Text(label, style: TextStyle(fontSize: 11.5, color: AppPalette.of(context).mutedForeground)),
        ],
      );
}
