import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:re_editor/re_editor.dart';
import 'package:re_highlight/languages/cpp.dart';
import 'package:re_highlight/languages/java.dart';
import 'package:re_highlight/languages/javascript.dart';
import 'package:re_highlight/languages/python.dart';
import 'package:re_highlight/styles/atom-one-dark.dart';
import 'package:re_highlight/styles/atom-one-light.dart';

import '../../../core/api/api_client.dart';
import '../../../core/config/constants.dart';
import '../../../core/providers.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/widgets/score_widgets.dart';
import '../../../core/widgets/states.dart';
import '../data/interview_models.dart';

final _modes = {
  CodeLanguages.python: CodeHighlightThemeMode(mode: langPython),
  CodeLanguages.javascript: CodeHighlightThemeMode(mode: langJavascript),
  CodeLanguages.java: CodeHighlightThemeMode(mode: langJava),
  CodeLanguages.cpp: CodeHighlightThemeMode(mode: langCpp),
};

/// Collapsible coding workspace (Module 4): syntax-highlighted editor, four
/// languages, AI review. [onReviewed] lets the live call speak the feedback.
class CodingPanel extends ConsumerStatefulWidget {
  const CodingPanel({
    super.key,
    required this.sessionId,
    required this.type,
    this.initialSubmissions = const [],
    this.onReviewed,
  });

  final String sessionId;
  final String type;
  final List<CodeSubmission> initialSubmissions;
  final ValueChanged<CodeSubmission>? onReviewed;

  @override
  ConsumerState<CodingPanel> createState() => _CodingPanelState();
}

class _CodingPanelState extends ConsumerState<CodingPanel> {
  final _code = CodeLineEditingController();
  final _question = TextEditingController();
  late String _language =
      widget.type == InterviewTypes.webDevelopment ? CodeLanguages.javascript : CodeLanguages.python;
  late final List<CodeSubmission> _submissions = [...widget.initialSubmissions];
  bool _open = false;
  bool _submitting = false;
  String? _error;

  @override
  void dispose() {
    _code.dispose();
    _question.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final code = _code.text.trim();
    if (code.isEmpty) return;
    FocusScope.of(context).unfocus();
    setState(() {
      _submitting = true;
      _error = null;
    });
    try {
      final submission = await ref
          .read(interviewApiProvider)
          .submitCode(widget.sessionId, code: code, language: _language, question: _question.text.trim());
      setState(() => _submissions.add(submission));
      widget.onReviewed?.call(submission);
    } on ApiException catch (e) {
      setState(() => _error = e.message);
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final palette = AppPalette.of(context);
    final dark = Theme.of(context).brightness == Brightness.dark;
    final latest = _submissions.isEmpty ? null : _submissions.last;

    return Container(
      decoration: BoxDecoration(
        color: palette.card,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: palette.border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          InkWell(
            borderRadius: BorderRadius.circular(14),
            onTap: () => setState(() => _open = !_open),
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Row(
                children: [
                  Container(
                    width: 38,
                    height: 38,
                    decoration: BoxDecoration(color: palette.muted, borderRadius: BorderRadius.circular(10)),
                    child: Icon(Icons.code_rounded, size: 19, color: palette.mutedForeground),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text('Coding Workspace', style: TextStyle(fontWeight: FontWeight.w600, fontSize: 15)),
                        Text('Write and submit code when the interviewer asks a coding question.',
                            style: TextStyle(color: palette.mutedForeground, fontSize: 12.5)),
                      ],
                    ),
                  ),
                  AnimatedRotation(
                    turns: _open ? 0.5 : 0,
                    duration: const Duration(milliseconds: 200),
                    child: Icon(Icons.expand_more_rounded, color: palette.mutedForeground),
                  ),
                ],
              ),
            ),
          ),
          if (_open)
            Padding(
              padding: const EdgeInsets.fromLTRB(14, 0, 14, 14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  TextField(
                    controller: _question,
                    decoration: const InputDecoration(
                      labelText: 'Question (optional)',
                      hintText: 'e.g. Write a SQL query for the second highest salary',
                    ),
                  ),
                  const SizedBox(height: 12),
                  Wrap(
                    spacing: 6,
                    children: [
                      for (final lang in CodeLanguages.all)
                        SelectPill(
                          label: CodeLanguages.labels[lang]!,
                          selected: _language == lang,
                          onTap: () => setState(() => _language = lang),
                        ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Container(
                    height: 230,
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(color: palette.border),
                    ),
                    clipBehavior: Clip.antiAlias,
                    child: CodeEditor(
                      controller: _code,
                      wordWrap: false,
                      hint: _language == CodeLanguages.python ? '# Write your solution here' : '// Write your solution here',
                      indicatorBuilder: (context, editingController, chunkController, notifier) => Row(
                        children: [DefaultCodeLineNumber(controller: editingController, notifier: notifier)],
                      ),
                      style: CodeEditorStyle(
                        fontSize: 13.5,
                        fontFamily: AppTheme.monoFontFamily,
                        backgroundColor: dark ? palette.muted : const Color(0xFFFAFBFB),
                        codeTheme: CodeHighlightTheme(
                          languages: {_language: _modes[_language]!},
                          theme: dark ? atomOneDarkTheme : atomOneLightTheme,
                        ),
                      ),
                    ),
                  ),
                  if (_error != null) ...[
                    const SizedBox(height: 8),
                    Text(_error!, style: TextStyle(color: Theme.of(context).colorScheme.error, fontSize: 12.5)),
                  ],
                  const SizedBox(height: 12),
                  Align(
                    alignment: Alignment.centerRight,
                    child: FilledButton.icon(
                      onPressed: _submitting ? null : _submit,
                      icon: _submitting
                          ? const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                          : const Icon(Icons.send_rounded, size: 17),
                      label: Text(_submitting ? 'Reviewing…' : 'Submit Code'),
                    ),
                  ),
                  if (latest != null) ...[
                    const SizedBox(height: 12),
                    Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(color: palette.muted, borderRadius: BorderRadius.circular(10)),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              const Text('Code review', style: TextStyle(fontWeight: FontWeight.w600)),
                              const SizedBox(width: 8),
                              Pill(latest.reviewer == 'gemini' ? 'Gemini review' : 'Offline check'),
                              const Spacer(),
                              if (latest.score != null) ...[ScoreText(latest.score, fontSize: 15), const Text('/100')],
                            ],
                          ),
                          const SizedBox(height: 6),
                          Text(latest.feedback, style: TextStyle(color: palette.mutedForeground, height: 1.4)),
                          if (_submissions.length > 1) ...[
                            const SizedBox(height: 6),
                            Text('${_submissions.length} submissions this session',
                                style: TextStyle(color: palette.mutedForeground, fontSize: 12)),
                          ],
                        ],
                      ),
                    ),
                  ],
                ],
              ),
            ),
        ],
      ),
    );
  }
}
