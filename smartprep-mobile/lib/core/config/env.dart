/// Build-time configuration, passed with `--dart-define`:
///
///   flutter run --dart-define=API_URL=http://192.168.1.9:5000/api \
///               --dart-define=VAPI_PUBLIC_KEY=YOUR_PUBLIC_KEY
///
/// The API address can also be changed at runtime from the login screen
/// (Server settings), which is handy when the PC's Wi-Fi address changes.
class Env {
  const Env._();

  /// Default backend address: the development PC's Wi-Fi IP, so a plain
  /// `flutter run` works on a real phone. The emulator needs 10.0.2.2 instead
  /// (run-mobile.ps1 -Emulator passes it).
  static const apiUrl = String.fromEnvironment('API_URL', defaultValue: 'http://192.168.1.9:5000/api');

  /// VAPI public key (safe to ship in the app — it can only start calls).
  static const vapiPublicKey = String.fromEnvironment(
    'VAPI_PUBLIC_KEY',
    defaultValue: 'e8cff8b3-a2ce-4c01-9402-604b787c45cc',
  );

  static const vapiApiUrl = 'https://api.vapi.ai';

  /// Deep link the backend returns to after Google/GitHub login.
  static const oauthCallbackScheme = 'smartprep';
}
