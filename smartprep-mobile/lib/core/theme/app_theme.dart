import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

import 'app_colors.dart';

/// Material 3 theme built from the website's tokens: Inter, single blue
/// primary, 10px radius (the site's --radius 0.625rem), bordered flat cards.
class AppTheme {
  const AppTheme._();

  static const radius = 10.0;

  /// Inter / JetBrains Mono come from google_fonts (cached after the first
  /// download). Widget tests switch this off because they have no network.
  static bool useGoogleFonts = true;

  static TextStyle font({double? fontSize, FontWeight? fontWeight, Color? color}) => useGoogleFonts
      ? GoogleFonts.inter(fontSize: fontSize, fontWeight: fontWeight, color: color)
      : TextStyle(fontSize: fontSize, fontWeight: fontWeight, color: color);

  static String? get monoFontFamily => useGoogleFonts ? GoogleFonts.jetBrainsMono().fontFamily : 'monospace';

  static ThemeData light() => _build(Brightness.light);
  static ThemeData dark() => _build(Brightness.dark);

  static ThemeData _build(Brightness brightness) {
    final isDark = brightness == Brightness.dark;
    final palette = isDark ? AppPalette.dark : AppPalette.light;
    final background = isDark ? AppColors.darkBackground : AppColors.background;
    final destructive = isDark ? AppColors.darkDestructive : AppColors.destructive;

    final scheme = ColorScheme(
      brightness: brightness,
      primary: AppColors.primary,
      onPrimary: AppColors.primaryForeground,
      secondary: isDark ? AppColors.darkMuted : AppColors.secondary,
      onSecondary: palette.foreground,
      error: destructive,
      onError: Colors.white,
      surface: background,
      onSurface: palette.foreground,
      surfaceContainerLowest: palette.card,
      surfaceContainerLow: palette.card,
      surfaceContainer: palette.muted,
      surfaceContainerHigh: palette.muted,
      surfaceContainerHighest: palette.muted,
      onSurfaceVariant: palette.mutedForeground,
      outline: palette.border,
      outlineVariant: palette.border,
    );

    final base = ThemeData(useMaterial3: true, colorScheme: scheme, brightness: brightness);
    final text = (useGoogleFonts ? GoogleFonts.interTextTheme(base.textTheme) : base.textTheme).apply(
      bodyColor: palette.foreground,
      displayColor: palette.foreground,
    );

    final shape = RoundedRectangleBorder(borderRadius: BorderRadius.circular(radius));
    const buttonPadding = EdgeInsets.symmetric(horizontal: 16, vertical: 12);
    final buttonText = font(fontWeight: FontWeight.w600, fontSize: 14);

    return base.copyWith(
      scaffoldBackgroundColor: background,
      textTheme: text,
      extensions: [palette],
      dividerTheme: DividerThemeData(color: palette.border, thickness: 1, space: 1),
      cardTheme: CardThemeData(
        color: palette.card,
        elevation: 0,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(radius * 1.4),
          side: BorderSide(color: palette.border),
        ),
      ),
      appBarTheme: AppBarTheme(
        backgroundColor: background,
        foregroundColor: palette.foreground,
        elevation: 0,
        scrolledUnderElevation: 0,
        centerTitle: false,
        titleTextStyle: font(fontSize: 18, fontWeight: FontWeight.w600, color: palette.foreground),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          backgroundColor: AppColors.primary,
          foregroundColor: AppColors.primaryForeground,
          minimumSize: const Size(0, 44),
          padding: buttonPadding,
          shape: shape,
          textStyle: buttonText,
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: palette.foreground,
          minimumSize: const Size(0, 44),
          padding: buttonPadding,
          side: BorderSide(color: palette.border),
          shape: shape,
          textStyle: buttonText,
        ),
      ),
      textButtonTheme: TextButtonThemeData(
        style: TextButton.styleFrom(foregroundColor: AppColors.primary, shape: shape, textStyle: buttonText),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: isDark ? palette.muted : Colors.white,
        contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
        hintStyle: TextStyle(color: palette.mutedForeground),
        border: OutlineInputBorder(borderRadius: BorderRadius.circular(radius), borderSide: BorderSide(color: palette.border)),
        enabledBorder:
            OutlineInputBorder(borderRadius: BorderRadius.circular(radius), borderSide: BorderSide(color: palette.border)),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(radius),
          borderSide: const BorderSide(color: AppColors.primary, width: 1.6),
        ),
        errorBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(radius), borderSide: BorderSide(color: destructive)),
        focusedErrorBorder:
            OutlineInputBorder(borderRadius: BorderRadius.circular(radius), borderSide: BorderSide(color: destructive, width: 1.6)),
        errorStyle: TextStyle(color: destructive, fontSize: 12),
      ),
      chipTheme: ChipThemeData(
        backgroundColor: palette.card,
        selectedColor: AppColors.primary.withValues(alpha: 0.12),
        side: BorderSide(color: palette.border),
        shape: const StadiumBorder(),
        labelStyle: font(fontSize: 13, fontWeight: FontWeight.w500, color: palette.foreground),
        showCheckmark: false,
      ),
      snackBarTheme: SnackBarThemeData(
        behavior: SnackBarBehavior.floating,
        shape: shape,
        backgroundColor: palette.foreground,
        contentTextStyle: font(color: background),
      ),
      navigationBarTheme: NavigationBarThemeData(
        backgroundColor: palette.card,
        indicatorColor: AppColors.primary.withValues(alpha: 0.12),
        elevation: 0,
        labelTextStyle: WidgetStateProperty.resolveWith(
          (states) => font(
            fontSize: 12,
            fontWeight: states.contains(WidgetState.selected) ? FontWeight.w600 : FontWeight.w500,
            color: states.contains(WidgetState.selected) ? AppColors.primary : palette.mutedForeground,
          ),
        ),
        iconTheme: WidgetStateProperty.resolveWith(
          (states) => IconThemeData(
            color: states.contains(WidgetState.selected) ? AppColors.primary : palette.mutedForeground,
          ),
        ),
      ),
      progressIndicatorTheme: const ProgressIndicatorThemeData(color: AppColors.primary),
    );
  }
}
