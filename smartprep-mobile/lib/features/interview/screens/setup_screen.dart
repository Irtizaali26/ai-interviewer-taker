import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/api/api_client.dart';
import '../../../core/config/constants.dart';
import '../../../core/config/interview_meta.dart';
import '../../../core/providers.dart';
import '../../../core/router/routes.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/brand_app_bar.dart';
import '../../../core/widgets/states.dart';

/// Interview setup: type → persona → difficulty, then Start.
class SetupScreen extends ConsumerStatefulWidget {
  const SetupScreen({super.key});

  @override
  ConsumerState<SetupScreen> createState() => _SetupScreenState();
}

class _SetupScreenState extends ConsumerState<SetupScreen> {
  String? _type;
  String? _persona;
  String _difficulty = Difficulty.medium;
  bool _starting = false;

  bool get _ready => _type != null && _persona != null;

  Future<void> _start() async {
    if (!_ready) return;
    setState(() => _starting = true);
    try {
      final session = await ref
          .read(interviewApiProvider)
          .createSession(type: _type!, persona: _persona!, difficulty: _difficulty);
      if (!mounted) return;
      setState(() {
        _type = null;
        _persona = null;
        _difficulty = Difficulty.medium;
      });
      context.push(Routes.interview(session.id));
    } on ApiException catch (e) {
      if (mounted) showMessage(context, e.message, error: true);
    } finally {
      if (mounted) setState(() => _starting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final palette = AppPalette.of(context);
    return Scaffold(
      appBar: const BrandAppBar(title: 'New Interview'),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 24),
        children: [
          Text('New Interview', style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w700)),
          const SizedBox(height: 4),
          Text('Choose an interview type, an interviewer persona and a difficulty level to get started.',
              style: TextStyle(color: palette.mutedForeground, height: 1.35)),
          const SizedBox(height: 14),
          _StepIndicator(done: [_type != null, _persona != null, true]),
          const SizedBox(height: 18),
          const _SectionLabel('1. Interview type'),
          for (final t in InterviewTypes.all)
            _OptionCard(
              icon: InterviewMeta.typeIcon(t),
              iconColor: AppColors.forType(t),
              title: InterviewTypes.label(t),
              description: InterviewTypes.descriptions[t]!,
              badge: InterviewTypes.subjectModelTypes.contains(t) ? 'Fine-tuned model' : null,
              selected: _type == t,
              onTap: () => setState(() => _type = t),
            ),
          const SizedBox(height: 10),
          const _SectionLabel('2. Persona'),
          for (final p in Personas.all)
            _OptionCard(
              icon: InterviewMeta.personaIcon(p),
              iconColor: AppColors.forPersona(p),
              title: Personas.label(p),
              description: Personas.descriptions[p]!,
              selected: _persona == p,
              onTap: () => setState(() => _persona = p),
            ),
          const SizedBox(height: 10),
          const _SectionLabel('3. Difficulty'),
          Row(
            children: [
              for (final d in Difficulty.all)
                Expanded(
                  child: Padding(
                    padding: EdgeInsets.only(right: d == Difficulty.hard ? 0 : 8),
                    child: _DifficultyCard(
                      label: Difficulty.label(d),
                      selected: _difficulty == d,
                      onTap: () => setState(() => _difficulty = d),
                    ),
                  ),
                ),
            ],
          ),
          const SizedBox(height: 8),
          Text(Difficulty.descriptions[_difficulty]!, style: TextStyle(color: palette.mutedForeground, fontSize: 13)),
        ],
      ),
      bottomNavigationBar: SafeArea(
        child: Container(
          padding: const EdgeInsets.fromLTRB(16, 10, 16, 10),
          decoration: BoxDecoration(color: palette.card, border: Border(top: BorderSide(color: palette.border))),
          child: Row(
            children: [
              Expanded(
                child: Text(
                  _ready
                      ? '${InterviewTypes.label(_type)} · ${Personas.label(_persona)} · ${Difficulty.label(_difficulty)}'
                      : 'Pick a type and a persona',
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(color: palette.mutedForeground, fontSize: 13),
                ),
              ),
              const SizedBox(width: 12),
              FilledButton.icon(
                key: const Key('start-interview'),
                onPressed: _ready && !_starting ? _start : null,
                icon: _starting
                    ? const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                    : const Icon(Icons.arrow_forward_rounded, size: 18),
                label: Text(_starting ? 'Starting…' : 'Start Interview'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _SectionLabel extends StatelessWidget {
  const _SectionLabel(this.text);
  final String text;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.only(bottom: 8),
        child: Text(text, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 15)),
      );
}

class _StepIndicator extends StatelessWidget {
  const _StepIndicator({required this.done});
  final List<bool> done;

  @override
  Widget build(BuildContext context) {
    const labels = ['Type', 'Persona', 'Difficulty'];
    final palette = AppPalette.of(context);
    return Row(
      children: [
        for (var i = 0; i < 3; i++) ...[
          Container(
            width: 22,
            height: 22,
            decoration: BoxDecoration(
              color: done[i] ? AppColors.primary : palette.muted,
              shape: BoxShape.circle,
            ),
            child: done[i]
                ? const Icon(Icons.check_rounded, size: 14, color: Colors.white)
                : Center(child: Text('${i + 1}', style: TextStyle(fontSize: 11, color: palette.mutedForeground))),
          ),
          const SizedBox(width: 6),
          Text(labels[i], style: TextStyle(fontSize: 13, fontWeight: FontWeight.w500, color: done[i] ? null : palette.mutedForeground)),
          if (i < 2) Expanded(child: Container(height: 1, margin: const EdgeInsets.symmetric(horizontal: 8), color: palette.border)),
        ],
      ],
    );
  }
}

class _OptionCard extends StatelessWidget {
  const _OptionCard({
    required this.icon,
    required this.iconColor,
    required this.title,
    required this.description,
    required this.selected,
    required this.onTap,
    this.badge,
  });

  final IconData icon;
  final Color iconColor;
  final String title;
  final String description;
  final bool selected;
  final VoidCallback onTap;
  final String? badge;

  @override
  Widget build(BuildContext context) {
    final palette = AppPalette.of(context);
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Semantics(
        button: true,
        selected: selected,
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(14),
          child: AnimatedContainer(
            duration: const Duration(milliseconds: 160),
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: selected ? AppColors.primary.withValues(alpha: 0.06) : palette.card,
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: selected ? AppColors.primary : palette.border, width: selected ? 1.8 : 1),
            ),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  width: 40,
                  height: 40,
                  decoration: BoxDecoration(
                    color: selected ? AppColors.primary : iconColor.withValues(alpha: 0.12),
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: Icon(icon, size: 20, color: selected ? Colors.white : iconColor),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Flexible(child: Text(title, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 15))),
                          if (badge != null) ...[
                            const SizedBox(width: 8),
                            Pill(badge!, icon: Icons.auto_awesome, color: AppColors.primary),
                          ],
                        ],
                      ),
                      const SizedBox(height: 3),
                      Text(description, style: TextStyle(color: palette.mutedForeground, fontSize: 13, height: 1.35)),
                    ],
                  ),
                ),
                const SizedBox(width: 8),
                Icon(
                  selected ? Icons.check_circle_rounded : Icons.circle_outlined,
                  color: selected ? AppColors.primary : palette.border,
                  size: 22,
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _DifficultyCard extends StatelessWidget {
  const _DifficultyCard({required this.label, required this.selected, required this.onTap});

  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final palette = AppPalette.of(context);
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(12),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 160),
        padding: const EdgeInsets.symmetric(vertical: 14),
        alignment: Alignment.center,
        decoration: BoxDecoration(
          color: selected ? AppColors.primary.withValues(alpha: 0.08) : palette.card,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: selected ? AppColors.primary : palette.border, width: selected ? 1.8 : 1),
        ),
        child: Text(label, style: TextStyle(fontWeight: FontWeight.w600, color: selected ? AppColors.primary : null)),
      ),
    );
  }
}
