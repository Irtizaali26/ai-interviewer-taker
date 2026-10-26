import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/router/routes.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/app_card.dart';
import '../../../core/widgets/brand_app_bar.dart';
import '../../../core/widgets/states.dart';
import '../../auth/providers/auth_controller.dart';
import '../../history/widgets/session_tile.dart';
import '../providers/dashboard_provider.dart';
import '../widgets/dashboard_widgets.dart';
import '../widgets/score_trend_chart.dart';

class DashboardScreen extends ConsumerWidget {
  const DashboardScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final user = ref.watch(authControllerProvider).value;
    final dashboard = ref.watch(dashboardProvider);
    final palette = AppPalette.of(context);

    return Scaffold(
      appBar: const BrandAppBar(),
      body: RefreshIndicator(
        onRefresh: () => ref.refresh(dashboardProvider.future),
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
          children: [
            AppCard(
              glow: true,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Row(children: [
                    Icon(Icons.auto_awesome, size: 14, color: AppColors.primary),
                    SizedBox(width: 6),
                    Text('Welcome back', style: TextStyle(color: AppColors.primary, fontSize: 12.5, fontWeight: FontWeight.w600)),
                  ]),
                  const SizedBox(height: 8),
                  Text(
                    user == null ? 'Ready to practice?' : 'Ready to practice, ${user.firstName}?',
                    style: Theme.of(context).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w700),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    'Pick a track and a persona, and hold a real spoken mock interview in under five minutes.',
                    style: TextStyle(color: palette.mutedForeground, height: 1.4),
                  ),
                  const SizedBox(height: 14),
                  FilledButton.icon(
                    onPressed: () => context.go(Routes.newInterview),
                    icon: const Icon(Icons.arrow_forward_rounded, size: 18),
                    label: const Text('Start New Interview'),
                  ),
                ],
              ),
            ),
            if (user != null && !user.isProfileComplete) ...[
              const SizedBox(height: 12),
              AppCard(
                title: 'Complete your profile',
                description: 'Add your academic background, target roles and preferred domains so interviews can be personalized to you.',
                child: Align(
                  alignment: Alignment.centerLeft,
                  child: OutlinedButton(onPressed: () => context.go(Routes.profile), child: const Text('Complete Profile')),
                ),
              ),
            ],
            const SizedBox(height: 16),
            ...dashboard.when(
              loading: () => [
                const Skeleton(height: 220, radius: 14),
                const SizedBox(height: 12),
                const Skeleton(height: 260, radius: 14),
              ],
              error: (e, _) => [
                AppCard(child: ErrorView(message: e.toString(), onRetry: () => ref.invalidate(dashboardProvider), compact: true)),
              ],
              data: (data) {
                final p = data.progress;
                final hasScores = p.timeline.isNotEmpty;
                return [
                  StatTiles(totals: p.totals),
                  const SizedBox(height: 16),
                  AppCard(
                    title: 'Score trend',
                    titleIcon: Icons.show_chart_rounded,
                    description: 'How your report-card scores change from session to session.',
                    child: hasScores
                        ? ScoreTrendChart(timeline: p.timeline)
                        : const EmptyState(
                            icon: Icons.show_chart_rounded,
                            message: 'Your trend appears here after your first scored interview.',
                          ),
                  ),
                  const SizedBox(height: 16),
                  AppCard(
                    title: 'Progress by subject',
                    description: 'Average report-card score for each interview type.',
                    child: p.byType.isEmpty
                        ? Text('No scored interviews yet.', style: TextStyle(color: palette.mutedForeground))
                        : TypeProgressList(byType: p.byType),
                  ),
                  const SizedBox(height: 16),
                  AppCard(
                    title: 'Weekly activity',
                    description: 'Practice sessions over the last eight weeks.',
                    child: ActivityChart(activity: p.activity),
                  ),
                  if (hasScores) ...[
                    const SizedBox(height: 16),
                    AppCard(
                      title: 'What to practise next',
                      description: 'Topics that keep coming up across your report cards.',
                      child: FocusAreas(weakAreas: p.weakAreas, strengths: p.strengths),
                    ),
                  ],
                  const SizedBox(height: 16),
                  AppCard(
                    title: 'Recent sessions',
                    description: 'Open a finished session to see its report card.',
                    action: data.recent.isEmpty
                        ? null
                        : TextButton(onPressed: () => context.go(Routes.history), child: const Text('View all')),
                    child: data.recent.isEmpty
                        ? EmptyState(
                            icon: Icons.mic_none_rounded,
                            message: 'No interviews yet — start your first one.',
                            action: OutlinedButton(
                              onPressed: () => context.go(Routes.newInterview),
                              child: const Text('Start New Interview'),
                            ),
                          )
                        : Column(
                            children: [
                              for (var i = 0; i < data.recent.length; i++) ...[
                                if (i > 0) const Divider(),
                                SessionTile(session: data.recent[i], showStatus: false),
                              ],
                            ],
                          ),
                  ),
                ];
              },
            ),
          ],
        ),
      ),
    );
  }
}
