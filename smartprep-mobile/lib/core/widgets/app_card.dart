import 'package:flutter/material.dart';

import '../theme/app_colors.dart';

/// The website's `<Card>`: bordered, rounded, flat. Optional header row with
/// title, description and a trailing action.
class AppCard extends StatelessWidget {
  const AppCard({
    super.key,
    this.title,
    this.titleIcon,
    this.titleIconColor,
    this.description,
    this.action,
    this.child,
    this.padding = const EdgeInsets.all(16),
    this.glow = false,
    this.onTap,
  });

  final String? title;
  final IconData? titleIcon;
  final Color? titleIconColor;
  final String? description;
  final Widget? action;
  final Widget? child;
  final EdgeInsets padding;

  /// The site's .bg-radial-glow: a soft primary-tinted highlight for hero cards.
  final bool glow;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final palette = AppPalette.of(context);
    final hasHeader = title != null || description != null || action != null;

    final content = Padding(
      padding: padding,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        mainAxisSize: MainAxisSize.min,
        children: [
          if (hasHeader)
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      if (title != null)
                        Row(
                          children: [
                            if (titleIcon != null) ...[
                              Icon(titleIcon, size: 18, color: titleIconColor ?? AppColors.primary),
                              const SizedBox(width: 8),
                            ],
                            Flexible(
                              child: Text(title!, style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w600)),
                            ),
                          ],
                        ),
                      if (description != null) ...[
                        const SizedBox(height: 4),
                        Text(description!, style: TextStyle(color: palette.mutedForeground, fontSize: 13.5, height: 1.35)),
                      ],
                    ],
                  ),
                ),
                if (action != null) ...[const SizedBox(width: 12), action!],
              ],
            ),
          if (hasHeader && child != null) const SizedBox(height: 16),
          if (child != null) child!,
        ],
      ),
    );

    return Container(
      decoration: BoxDecoration(
        color: palette.card,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: palette.border),
        gradient: glow
            ? RadialGradient(
                center: const Alignment(0, -1.2),
                radius: 1.3,
                colors: [AppColors.primary.withValues(alpha: 0.12), palette.card],
              )
            : null,
        boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: 0.03), blurRadius: 6, offset: const Offset(0, 1))],
      ),
      clipBehavior: Clip.antiAlias,
      child: onTap == null ? content : Material(type: MaterialType.transparency, child: InkWell(onTap: onTap, child: content)),
    );
  }
}

/// Small rounded square with an icon — the site's `size-9 rounded-lg bg-muted` chip.
class IconChip extends StatelessWidget {
  const IconChip(this.icon, {super.key, this.size = 40, this.color, this.background});

  final IconData icon;
  final double size;
  final Color? color;
  final Color? background;

  @override
  Widget build(BuildContext context) {
    final palette = AppPalette.of(context);
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(color: background ?? palette.muted, borderRadius: BorderRadius.circular(size * 0.28)),
      child: Icon(icon, size: size * 0.48, color: color ?? palette.mutedForeground),
    );
  }
}
