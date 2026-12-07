import 'package:flutter/material.dart';

import 'constants.dart';

/// Icon per interview type / persona — same identity as the website's
/// interviewMeta.js (lucide icons mapped to the closest Material icon).
class InterviewMeta {
  const InterviewMeta._();

  static IconData typeIcon(String? type) => switch (type) {
        InterviewTypes.hr => Icons.groups_outlined,
        InterviewTypes.python => Icons.code_rounded,
        InterviewTypes.systemDesign => Icons.account_tree_outlined,
        InterviewTypes.webDevelopment => Icons.language_rounded,
        InterviewTypes.database => Icons.storage_rounded,
        _ => Icons.mic_none_rounded,
      };

  static IconData personaIcon(String? persona) => switch (persona) {
        Personas.strict => Icons.track_changes_rounded,
        Personas.friendly => Icons.sentiment_satisfied_alt_rounded,
        Personas.technical => Icons.memory_rounded,
        _ => Icons.person_outline_rounded,
      };
}
