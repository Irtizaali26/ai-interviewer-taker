import '../../../core/api/api_client.dart';
import '../../../core/api/json.dart';
import '../../auth/data/user.dart';

class ProfileApi {
  ProfileApi(this._client);

  final ApiClient _client;

  Future<User> getProfile() async => User.fromJson(mapOf(mapOf(await _client.get('/profile'))['user']));

  Future<User> updateProfile({
    required String academicBackground,
    required List<String> targetRoles,
    required List<String> preferredDomains,
  }) async =>
      User.fromJson(mapOf(mapOf(await _client.put('/profile', {
        'academicBackground': academicBackground,
        'targetRoles': targetRoles,
        'preferredDomains': preferredDomains,
      }))['user']));
}
