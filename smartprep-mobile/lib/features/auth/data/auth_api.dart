import '../../../core/api/api_client.dart';
import '../../../core/api/json.dart';
import 'user.dart';

class AuthResult {
  const AuthResult(this.user, this.token);
  final User user;
  final String token;
}

class AuthApi {
  AuthApi(this._client, this._baseUrl);

  final ApiClient _client;
  final String Function() _baseUrl;

  Future<AuthResult> login(String email, String password) async =>
      _authResult(await _client.post('/auth/login', {'email': email, 'password': password}));

  Future<AuthResult> register(String name, String email, String password) async =>
      _authResult(await _client.post('/auth/register', {'name': name, 'email': email, 'password': password}));

  Future<User> me() async => User.fromJson(mapOf(mapOf(await _client.get('/auth/me'))['user']));

  /// Opened in a browser tab; the backend returns to smartprep://oauth.
  String oauthStartUrl(String provider) => '${_baseUrl()}/auth/$provider?client=mobile';

  AuthResult _authResult(dynamic data) {
    final map = mapOf(data);
    return AuthResult(User.fromJson(mapOf(map['user'])), str(map['token']));
  }
}
