import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/api/api_client.dart';
import '../../../core/config/constants.dart';
import '../../../core/providers.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/app_card.dart';
import '../../../core/widgets/brand_app_bar.dart';
import '../../../core/widgets/states.dart';
import '../../auth/data/user.dart';
import '../../auth/providers/auth_controller.dart';

class ProfileScreen extends ConsumerStatefulWidget {
  const ProfileScreen({super.key});

  @override
  ConsumerState<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends ConsumerState<ProfileScreen> {
  final _background = TextEditingController();
  final _roleInput = TextEditingController();
  List<String> _roles = [];
  Set<String> _domains = {};
  bool _loading = true;
  bool _saving = false;
  String? _loadError;

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _background.dispose();
    _roleInput.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _loadError = null;
    });
    try {
      final user = await ref.read(profileApiProvider).getProfile();
      _apply(user);
      ref.read(authControllerProvider.notifier).updateUser(user);
    } on ApiException catch (e) {
      // Fall back to the cached user so the form is still usable offline.
      final cached = ref.read(authControllerProvider).value;
      if (cached != null) {
        _apply(cached);
      } else {
        _loadError = e.message;
      }
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  void _apply(User user) {
    _background.text = user.profile.academicBackground;
    _roles = [...user.profile.targetRoles];
    _domains = {...user.profile.preferredDomains};
  }

  void _addRole() {
    final role = _roleInput.text.trim();
    if (role.isEmpty) return;
    if (!_roles.any((r) => r.toLowerCase() == role.toLowerCase())) setState(() => _roles.add(role));
    _roleInput.clear();
  }

  Future<void> _save() async {
    _addRole();
    setState(() => _saving = true);
    try {
      final user = await ref.read(profileApiProvider).updateProfile(
            academicBackground: _background.text.trim(),
            targetRoles: _roles,
            preferredDomains: _domains.toList(),
          );
      ref.read(authControllerProvider.notifier).updateUser(user);
      if (mounted) showMessage(context, user.isProfileComplete ? 'Profile saved — you\'re all set.' : 'Profile saved.');
    } on ApiException catch (e) {
      if (mounted) showMessage(context, e.message, error: true);
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final user = ref.watch(authControllerProvider).value;
    final palette = AppPalette.of(context);

    return Scaffold(
      appBar: const BrandAppBar(title: 'Profile'),
      body: _loading
          ? const LoadingList(count: 2, height: 160)
          : _loadError != null
              ? ErrorView(message: _loadError!, onRetry: _load)
              : ListView(
                  padding: const EdgeInsets.fromLTRB(16, 16, 16, 32),
                  children: [
                    if (user != null)
                      AppCard(
                        glow: true,
                        child: Row(
                          children: [
                            CircleAvatar(
                              radius: 28,
                              backgroundColor: AppColors.primary.withValues(alpha: 0.12),
                              child: Text(user.initials,
                                  style: const TextStyle(color: AppColors.primary, fontWeight: FontWeight.w700, fontSize: 18)),
                            ),
                            const SizedBox(width: 14),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(user.name, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 17)),
                                  const SizedBox(height: 2),
                                  Text(user.email, style: TextStyle(color: palette.mutedForeground, fontSize: 13)),
                                  const SizedBox(height: 8),
                                  Pill(
                                    user.isProfileComplete ? 'Profile complete' : 'Profile incomplete',
                                    icon: user.isProfileComplete ? Icons.check_circle_outline : Icons.info_outline,
                                    color: user.isProfileComplete ? AppColors.scoreStrong : AppColors.scoreWeak,
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                      ),
                    const SizedBox(height: 16),
                    AppCard(
                      title: 'Your profile',
                      description: 'Used to tailor your interviews. Your email comes from your account and can\'t be changed here.',
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          TextField(
                            controller: _background,
                            textCapitalization: TextCapitalization.sentences,
                            maxLines: 2,
                            minLines: 1,
                            decoration: const InputDecoration(
                              labelText: 'Academic background',
                              hintText: 'e.g. BS Computer Science, 7th semester',
                            ),
                          ),
                          const SizedBox(height: 18),
                          const Text('Target roles', style: TextStyle(fontWeight: FontWeight.w600)),
                          const SizedBox(height: 8),
                          Row(
                            children: [
                              Expanded(
                                child: TextField(
                                  controller: _roleInput,
                                  textCapitalization: TextCapitalization.words,
                                  textInputAction: TextInputAction.done,
                                  onSubmitted: (_) => _addRole(),
                                  decoration: const InputDecoration(hintText: 'e.g. Backend Engineer'),
                                ),
                              ),
                              const SizedBox(width: 8),
                              IconButton.filledTonal(tooltip: 'Add role', onPressed: _addRole, icon: const Icon(Icons.add_rounded)),
                            ],
                          ),
                          if (_roles.isNotEmpty) ...[
                            const SizedBox(height: 10),
                            Wrap(
                              spacing: 6,
                              runSpacing: 6,
                              children: [
                                for (final role in _roles)
                                  InputChip(
                                    label: Text(role),
                                    onDeleted: () => setState(() => _roles.remove(role)),
                                    deleteIcon: const Icon(Icons.close_rounded, size: 16),
                                  ),
                              ],
                            ),
                          ],
                          const SizedBox(height: 18),
                          const Text('Preferred domains', style: TextStyle(fontWeight: FontWeight.w600)),
                          const SizedBox(height: 8),
                          Wrap(
                            spacing: 6,
                            runSpacing: 6,
                            children: [
                              for (final d in InterviewTypes.all)
                                FilterChip(
                                  label: Text(InterviewTypes.label(d)),
                                  selected: _domains.contains(d),
                                  avatar: _domains.contains(d) ? const Icon(Icons.check_rounded, size: 16, color: AppColors.primary) : null,
                                  onSelected: (on) => setState(() => on ? _domains.add(d) : _domains.remove(d)),
                                ),
                            ],
                          ),
                          const SizedBox(height: 22),
                          FilledButton(
                            onPressed: _saving ? null : _save,
                            child: _saving
                                ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                                : const Text('Save profile'),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
    );
  }
}
