import 'package:flutter/material.dart';

import '../config/constants.dart';

/// Design tokens converted from the website's index.css (oklch → sRGB), so the
/// app and the website share one visual identity. Use these — never inline
/// colours in widgets.
class AppColors {
  const AppColors._();

  // Core (light)
  static const background = Color(0xFFFFFFFF);
  static const foreground = Color(0xFF090B0C);
  static const card = Color(0xFFFFFFFF);
  static const primary = Color(0xFF0069A8);
  static const primaryForeground = Color(0xFFF0F9FF);
  static const secondary = Color(0xFFF4F4F5);
  static const muted = Color(0xFFF1F3F3);
  static const mutedForeground = Color(0xFF67787C);
  static const destructive = Color(0xFFE7000B);
  static const border = Color(0xFFE3E7E8);
  static const ring = Color(0xFF9CA8AB);

  // Core (dark)
  static const darkBackground = Color(0xFF090B0C);
  static const darkForeground = Color(0xFFF9FBFB);
  static const darkCard = Color(0xFF161B1D);
  static const darkMuted = Color(0xFF22292B);
  static const darkMutedForeground = Color(0xFF9CA8AB);
  static const darkBorder = Color(0x1AFFFFFF);
  static const darkDestructive = Color(0xFFFF6467);

  // Score bands
  static const scoreStrong = Color(0xFF53BE70);
  static const scoreGood = Color(0xFF2B8ECD);
  static const scoreWeak = Color(0xFFE48E26);

  // Persona identity
  static const personaStrict = Color(0xFFCE514D);
  static const personaFriendly = Color(0xFF4CB86A);
  static const personaTechnical = Color(0xFF2288C6);

  // Session status
  static const statusCompleted = scoreStrong;
  static const statusProgress = primary;
  static const statusInterrupted = scoreWeak;

  // Interview-type chart series
  static const typeHr = Color(0xFFD55753);
  static const typePython = Color(0xFF2288C6);
  static const typeSystemDesign = Color(0xFF8F68CB);
  static const typeWebDevelopment = Color(0xFF2EB27A);
  static const typeDatabase = Color(0xFFE48E26);

  // Sub-score series
  static const metricRelevance = primary;
  static const metricKeyword = Color(0xFF2EB27A);
  static const metricFluency = Color(0xFFE48E26);

  // Deep-blue chrome (the website's .bg-nav-glass): primary darkened toward black.
  static const navTop = Color(0xFF005C93);
  static const navBottom = Color(0xFF00405F);

  static Color forType(String? type) => switch (type) {
        InterviewTypes.hr => typeHr,
        InterviewTypes.python => typePython,
        InterviewTypes.systemDesign => typeSystemDesign,
        InterviewTypes.webDevelopment => typeWebDevelopment,
        InterviewTypes.database => typeDatabase,
        _ => primary,
      };

  static Color forPersona(String? persona) => switch (persona) {
        Personas.strict => personaStrict,
        Personas.friendly => personaFriendly,
        Personas.technical => personaTechnical,
        _ => mutedForeground,
      };

  static Color forStatus(String? status) => switch (status) {
        SessionStatus.completed => statusCompleted,
        SessionStatus.inProgress => statusProgress,
        SessionStatus.interrupted => statusInterrupted,
        _ => mutedForeground,
      };

  static Color forScore(num score) => score >= ScoreThresholds.strong
      ? scoreStrong
      : score >= ScoreThresholds.good
          ? scoreGood
          : scoreWeak;
}

/// Colours that differ between light and dark mode, read from the theme.
@immutable
class AppPalette extends ThemeExtension<AppPalette> {
  const AppPalette({
    required this.card,
    required this.muted,
    required this.mutedForeground,
    required this.border,
    required this.foreground,
  });

  final Color card;
  final Color muted;
  final Color mutedForeground;
  final Color border;
  final Color foreground;

  static const light = AppPalette(
    card: AppColors.card,
    muted: AppColors.muted,
    mutedForeground: AppColors.mutedForeground,
    border: AppColors.border,
    foreground: AppColors.foreground,
  );

  static const dark = AppPalette(
    card: AppColors.darkCard,
    muted: AppColors.darkMuted,
    mutedForeground: AppColors.darkMutedForeground,
    border: AppColors.darkBorder,
    foreground: AppColors.darkForeground,
  );

  static AppPalette of(BuildContext context) => Theme.of(context).extension<AppPalette>() ?? light;

  @override
  AppPalette copyWith({Color? card, Color? muted, Color? mutedForeground, Color? border, Color? foreground}) =>
      AppPalette(
        card: card ?? this.card,
        muted: muted ?? this.muted,
        mutedForeground: mutedForeground ?? this.mutedForeground,
        border: border ?? this.border,
        foreground: foreground ?? this.foreground,
      );

  @override
  AppPalette lerp(ThemeExtension<AppPalette>? other, double t) {
    if (other is! AppPalette) return this;
    return AppPalette(
      card: Color.lerp(card, other.card, t)!,
      muted: Color.lerp(muted, other.muted, t)!,
      mutedForeground: Color.lerp(mutedForeground, other.mutedForeground, t)!,
      border: Color.lerp(border, other.border, t)!,
      foreground: Color.lerp(foreground, other.foreground, t)!,
    );
  }
}
