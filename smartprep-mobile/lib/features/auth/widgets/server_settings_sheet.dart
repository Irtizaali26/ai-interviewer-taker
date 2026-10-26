import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/config/env.dart';
import '../../../core/providers.dart';
import '../../../core/storage/settings_storage.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/states.dart';

Future<void> showServerSettings(BuildContext context) => showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      builder: (_) => const _ServerSettingsSheet(),
    );

/// Lets the user point the app at the backend — e.g. the PC's Wi-Fi address
/// (http://192.168.x.x:5000) when testing on a real phone — and checks it.
class _ServerSettingsSheet extends ConsumerStatefulWidget {
  const _ServerSettingsSheet();

  @override
  ConsumerState<_ServerSettingsSheet> createState() => _ServerSettingsSheetState();
}

class _ServerSettingsSheetState extends ConsumerState<_ServerSettingsSheet> {
  late final _controller = TextEditingController(text: ref.read(apiUrlProvider));
  String? _status;
  bool _ok = false;
  bool _testing = false;

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  Future<void> _test() async {
    setState(() {
      _testing = true;
      _status = null;
    });
    final url = normalizeApiUrl(_controller.text);
    try {
      final res = await Dio(BaseOptions(connectTimeout: const Duration(seconds: 5), receiveTimeout: const Duration(seconds: 8)))
          .get('$url/health');
      final data = (res.data as Map)['data'] as Map;
      final model = (data['modelService'] as Map?)?['status'];
      setState(() {
        _ok = true;
        _status = 'Connected · database ${data['db']} · model service ${model ?? 'unknown'}';
      });
    } catch (_) {
      setState(() {
        _ok = false;
        _status = 'Could not reach $url. Is the backend running, and is the phone on the same Wi-Fi?';
      });
    } finally {
      if (mounted) setState(() => _testing = false);
    }
  }

  Future<void> _save([String? value]) async {
    await ref.read(apiUrlProvider.notifier).set(value ?? _controller.text);
    if (!mounted) return;
    Navigator.pop(context);
    showMessage(context, 'Server set to ${ref.read(apiUrlProvider)}');
  }

  @override
  Widget build(BuildContext context) {
    final palette = AppPalette.of(context);
    return Padding(
      padding: EdgeInsets.fromLTRB(20, 0, 20, MediaQuery.viewInsetsOf(context).bottom + 24),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text('Server settings', style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w700)),
          const SizedBox(height: 6),
          Text(
            'The address of the SmartPrep backend. On a phone, use your PC\'s Wi-Fi IP, e.g. 192.168.1.9:5000. '
            'On the Android emulator use 10.0.2.2:5000. After deployment, use the Render URL.',
            style: TextStyle(color: palette.mutedForeground, height: 1.4),
          ),
          const SizedBox(height: 16),
          TextField(
            controller: _controller,
            keyboardType: TextInputType.url,
            autocorrect: false,
            decoration: const InputDecoration(labelText: 'Backend address', prefixIcon: Icon(Icons.dns_outlined)),
          ),
          if (_status != null) ...[
            const SizedBox(height: 10),
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Icon(_ok ? Icons.check_circle_rounded : Icons.error_outline_rounded,
                    size: 18, color: _ok ? AppColors.scoreStrong : Theme.of(context).colorScheme.error),
                const SizedBox(width: 8),
                Expanded(child: Text(_status!, style: TextStyle(fontSize: 13, color: palette.mutedForeground))),
              ],
            ),
          ],
          const SizedBox(height: 16),
          Row(
            children: [
              Expanded(
                child: OutlinedButton(
                  onPressed: _testing ? null : _test,
                  child: _testing
                      ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2))
                      : const Text('Test connection'),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(child: FilledButton(onPressed: () => _save(), child: const Text('Save'))),
            ],
          ),
          TextButton(onPressed: () => _save(''), child: Text('Reset to default (${Env.apiUrl})')),
        ],
      ),
    );
  }
}
