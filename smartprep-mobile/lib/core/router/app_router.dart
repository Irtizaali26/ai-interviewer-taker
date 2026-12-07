import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../features/auth/providers/auth_controller.dart';
import '../../features/auth/screens/login_screen.dart';
import '../../features/auth/screens/register_screen.dart';
import '../../features/auth/screens/splash_screen.dart';
import '../../features/dashboard/screens/dashboard_screen.dart';
import '../../features/history/screens/history_screen.dart';
import '../../features/interview/screens/interview_screen.dart';
import '../../features/interview/screens/setup_screen.dart';
import '../../features/profile/screens/profile_screen.dart';
import '../../features/replay/screens/replay_screen.dart';
import '../../features/report/screens/report_screen.dart';
import 'app_shell.dart';
import 'routes.dart';

/// go_router configuration. The auth state decides where the user may go:
/// restoring → splash, logged out → login/register only, logged in → app.
final routerProvider = Provider<GoRouter>((ref) {
  final refresh = ValueNotifier<int>(0);
  ref.listen(authControllerProvider, (_, _) => refresh.value++);
  ref.onDispose(refresh.dispose);

  const publicPaths = {Routes.login, Routes.register};

  return GoRouter(
    initialLocation: Routes.dashboard,
    refreshListenable: refresh,
    redirect: (context, state) {
      final auth = ref.read(authControllerProvider);
      final path = state.matchedLocation;
      final restoring = (auth.isLoading && !auth.hasValue) || auth.hasError;
      if (restoring) return path == Routes.splash ? null : Routes.splash;

      final loggedIn = auth.value != null;
      if (!loggedIn) return publicPaths.contains(path) ? null : Routes.login;
      if (publicPaths.contains(path) || path == Routes.splash) return Routes.dashboard;
      return null;
    },
    routes: [
      GoRoute(path: Routes.splash, builder: (_, _) => const SplashScreen()),
      GoRoute(path: Routes.login, builder: (_, _) => const LoginScreen()),
      GoRoute(path: Routes.register, builder: (_, _) => const RegisterScreen()),
      StatefulShellRoute.indexedStack(
        builder: (context, state, shell) => AppShell(shell: shell),
        branches: [
          StatefulShellBranch(routes: [GoRoute(path: Routes.dashboard, builder: (_, _) => const DashboardScreen())]),
          StatefulShellBranch(routes: [GoRoute(path: Routes.newInterview, builder: (_, _) => const SetupScreen())]),
          StatefulShellBranch(routes: [GoRoute(path: Routes.history, builder: (_, _) => const HistoryScreen())]),
          StatefulShellBranch(routes: [GoRoute(path: Routes.profile, builder: (_, _) => const ProfileScreen())]),
        ],
      ),
      GoRoute(
        path: '/interview/:id',
        builder: (_, state) => InterviewScreen(key: ValueKey(state.pathParameters['id']), sessionId: state.pathParameters['id']!),
      ),
      GoRoute(path: '/report/:id', builder: (_, state) => ReportScreen(sessionId: state.pathParameters['id']!)),
      GoRoute(path: '/replay/:id', builder: (_, state) => ReplayScreen(sessionId: state.pathParameters['id']!)),
    ],
    errorBuilder: (context, state) => Scaffold(
      appBar: AppBar(title: const Text('Page not found')),
      body: Center(
        child: FilledButton(onPressed: () => context.go(Routes.dashboard), child: const Text('Back to Dashboard')),
      ),
    ),
  );
});
