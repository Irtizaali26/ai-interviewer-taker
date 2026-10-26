import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../features/auth/providers/auth_controller.dart';
import '../../features/auth/widgets/server_settings_sheet.dart';
import '../providers.dart';
import '../router/routes.dart';
import '../theme/app_colors.dart';

/// Deep-blue top bar (the website's navbar chrome) with the brand mark and
/// the user menu: Profile, theme, server settings, log out.
class BrandAppBar extends ConsumerWidget implements PreferredSizeWidget {
  const BrandAppBar({super.key, this.title = 'SmartPrep', this.actions = const []});

  final String title;
  final List<Widget> actions;

  @override
  Size get preferredSize => const Size.fromHeight(60);

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final user = ref.watch(authControllerProvider).value;
    return AppBar(
      toolbarHeight: 60,
      backgroundColor: Colors.transparent,
      foregroundColor: Colors.white,
      flexibleSpace: Container(
        decoration: const BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
            colors: [AppColors.navTop, AppColors.navBottom],
          ),
        ),
      ),
      titleSpacing: 16,
      title: Row(
        children: [
          Container(
            width: 30,
            height: 30,
            decoration: BoxDecoration(
              color: Colors.white.withValues(alpha: 0.15),
              borderRadius: BorderRadius.circular(8),
              border: Border.all(color: Colors.white.withValues(alpha: 0.2)),
            ),
            child: const Icon(Icons.auto_awesome, size: 16, color: Colors.white),
          ),
          const SizedBox(width: 10),
          Text(title, style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700, fontSize: 18)),
        ],
      ),
      actions: [
        ...actions,
        PopupMenuButton<String>(
          tooltip: 'Account menu',
          offset: const Offset(0, 48),
          onSelected: (value) async {
            switch (value) {
              case 'profile':
                context.go(Routes.profile);
              case 'theme':
                final current = ref.read(themeModeProvider);
                final next = switch (current) {
                  ThemeMode.light => ThemeMode.dark,
                  ThemeMode.dark => ThemeMode.system,
                  ThemeMode.system => ThemeMode.light,
                };
                await ref.read(themeModeProvider.notifier).set(next);
              case 'server':
                await showServerSettings(context);
              case 'logout':
                await ref.read(authControllerProvider.notifier).logout();
            }
          },
          itemBuilder: (context) {
            final mode = ref.read(themeModeProvider);
            return [
              if (user != null)
                PopupMenuItem(
                  enabled: false,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(user.name, style: TextStyle(fontWeight: FontWeight.w600, color: AppPalette.of(context).foreground)),
                      Text(user.email, style: TextStyle(fontSize: 12, color: AppPalette.of(context).mutedForeground)),
                    ],
                  ),
                ),
              const PopupMenuDivider(),
              const PopupMenuItem(value: 'profile', child: ListTile(leading: Icon(Icons.person_outline), title: Text('Profile'))),
              PopupMenuItem(
                value: 'theme',
                child: ListTile(
                  leading: const Icon(Icons.brightness_6_outlined),
                  title: Text('Theme: ${switch (mode) {
                    ThemeMode.light => 'Light',
                    ThemeMode.dark => 'Dark',
                    ThemeMode.system => 'System',
                  }}'),
                ),
              ),
              const PopupMenuItem(value: 'server', child: ListTile(leading: Icon(Icons.dns_outlined), title: Text('Server settings'))),
              const PopupMenuDivider(),
              PopupMenuItem(
                value: 'logout',
                child: ListTile(
                  leading: Icon(Icons.logout_rounded, color: Theme.of(context).colorScheme.error),
                  title: Text('Log out', style: TextStyle(color: Theme.of(context).colorScheme.error)),
                ),
              ),
            ];
          },
          child: Padding(
            padding: const EdgeInsets.only(right: 14, left: 6),
            child: CircleAvatar(
              radius: 17,
              backgroundColor: Colors.white.withValues(alpha: 0.15),
              child: Text(user?.initials ?? '?',
                  style: const TextStyle(color: Colors.white, fontSize: 13, fontWeight: FontWeight.w600)),
            ),
          ),
        ),
      ],
    );
  }
}
