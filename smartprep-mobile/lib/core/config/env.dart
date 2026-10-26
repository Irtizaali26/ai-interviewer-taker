/// Build-time configuration, passed with `--dart-define`:
///
///   flutter run --dart-define=API_URL=http://192.168.1.9:5000/api \
///               --dart-define=VAPI_PUBLIC_KEY=YOUR_PUBLIC_KEY
///
/// The API address can also be changed at runtime from the login screen
/// (Server settings), which is handy when the PC's Wi-Fi address changes.
class Env {
  const Env._();

  /// Default backend address. 10.0.2.2 is the Android emulator's alias for
  /// the development PC; on a real phone use the PC's Wi-Fi IP instead.
  static const apiUrl = String.fromEnvironment('API_URL', defaultValue: 'http://10.0.2.2:5000/api');

  /// VAPI public key (safe to ship in the app — it can only start calls).
  static const vapiPublicKey = String.fromEnvironment('VAPI_PUBLIC_KEY');

  static const vapiApiUrl = 'https://api.vapi.ai';

  /// Deep link the backend returns to after Google/GitHub login.
  static const oauthCallbackScheme = 'smartprep';
}
