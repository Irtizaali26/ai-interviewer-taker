import 'package:flutter/material.dart';

import '../../../core/theme/app_colors.dart';
import 'server_settings_sheet.dart';

/// Shared layout for login and register: brand header on the deep-blue
/// chrome colour (the website's navbar), form card below.
class AuthScaffold extends StatelessWidget {
  const AuthScaffold({super.key, required this.title, required this.subtitle, required this.child});

  final String title;
  final String subtitle;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final palette = AppPalette.of(context);
    return Scaffold(
      body: SingleChildScrollView(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Container(
              padding: EdgeInsets.fromLTRB(24, MediaQuery.paddingOf(context).top + 20, 12, 36),
              decoration: const BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                  colors: [AppColors.navTop, AppColors.navBottom],
                ),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Container(
                        width: 34,
                        height: 34,
                        decoration: BoxDecoration(
                          color: Colors.white.withValues(alpha: 0.15),
                          borderRadius: BorderRadius.circular(9),
                          border: Border.all(color: Colors.white.withValues(alpha: 0.2)),
                        ),
                        child: const Icon(Icons.auto_awesome, color: Colors.white, size: 18),
                      ),
                      const SizedBox(width: 10),
                      const Text('SmartPrep', style: TextStyle(color: Colors.white, fontSize: 19, fontWeight: FontWeight.w700)),
                      const Spacer(),
                      IconButton(
                        tooltip: 'Server settings',
                        onPressed: () => showServerSettings(context),
                        icon: Icon(Icons.dns_outlined, color: Colors.white.withValues(alpha: 0.85)),
                      ),
                    ],
                  ),
                  const SizedBox(height: 28),
                  Text(title, style: const TextStyle(color: Colors.white, fontSize: 26, fontWeight: FontWeight.w700)),
                  const SizedBox(height: 6),
                  Text(subtitle, style: TextStyle(color: Colors.white.withValues(alpha: 0.8), fontSize: 14.5, height: 1.4)),
                ],
              ),
            ),
            Transform.translate(
              offset: const Offset(0, -18),
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 16),
                child: Container(
                  padding: const EdgeInsets.all(20),
                  decoration: BoxDecoration(
                    color: palette.card,
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: palette.border),
                    boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: 0.06), blurRadius: 16, offset: const Offset(0, 4))],
                  ),
                  child: child,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// "or continue with" divider + Google / GitHub buttons.
class OAuthButtons extends StatelessWidget {
  const OAuthButtons({super.key, required this.onProvider, required this.busyProvider});

  final ValueChanged<String> onProvider;
  final String? busyProvider;

  @override
  Widget build(BuildContext context) {
    final palette = AppPalette.of(context);
    Widget button(String provider, String label, Widget icon) => Expanded(
          child: OutlinedButton(
            onPressed: busyProvider == null ? () => onProvider(provider) : null,
            child: busyProvider == provider
                ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2))
                : Row(mainAxisSize: MainAxisSize.min, children: [icon, const SizedBox(width: 8), Text(label)]),
          ),
        );

    return Column(
      children: [
        Row(
          children: [
            const Expanded(child: Divider()),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 10),
              child: Text('or continue with', style: TextStyle(color: palette.mutedForeground, fontSize: 12.5)),
            ),
            const Expanded(child: Divider()),
          ],
        ),
        const SizedBox(height: 14),
        Row(
          children: [
            button('google', 'Google', const _GoogleMark()),
            const SizedBox(width: 10),
            button('github', 'GitHub', Icon(Icons.code_rounded, size: 18, color: palette.foreground)),
          ],
        ),
      ],
    );
  }
}

/// Multi-colour "G" drawn with text — no brand image assets needed.
class _GoogleMark extends StatelessWidget {
  const _GoogleMark();

  @override
  Widget build(BuildContext context) => ShaderMask(
        shaderCallback: (r) => const LinearGradient(
          colors: [Color(0xFF4285F4), Color(0xFF34A853), Color(0xFFFBBC05), Color(0xFFEA4335)],
        ).createShader(r),
        child: const Text('G', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 17, color: Colors.white)),
      );
}
