import '../../../core/api/json.dart';

class UserProfile {
  const UserProfile({this.academicBackground = '', this.targetRoles = const [], this.preferredDomains = const []});

  final String academicBackground;
  final List<String> targetRoles;
  final List<String> preferredDomains;

  factory UserProfile.fromJson(Map<String, dynamic> j) => UserProfile(
        academicBackground: str(j['academicBackground']),
        targetRoles: strList(j['targetRoles']),
        preferredDomains: strList(j['preferredDomains']),
      );
}

class User {
  const User({
    required this.id,
    required this.name,
    required this.email,
    this.authProvider = 'local',
    this.profile = const UserProfile(),
    this.isProfileComplete = false,
  });

  final String id;
  final String name;
  final String email;
  final String authProvider;
  final UserProfile profile;
  final bool isProfileComplete;

  String get firstName => name.trim().split(RegExp(r'\s+')).first;

  String get initials {
    final parts = name.trim().split(RegExp(r'\s+')).where((p) => p.isNotEmpty).take(2);
    final value = parts.map((p) => p[0].toUpperCase()).join();
    return value.isEmpty ? '?' : value;
  }

  factory User.fromJson(Map<String, dynamic> j) => User(
        id: str(j['_id'] ?? j['id']),
        name: str(j['name']),
        email: str(j['email']),
        authProvider: str(j['authProvider'], 'local'),
        profile: UserProfile.fromJson(mapOf(j['profile'])),
        isProfileComplete: boolOr(j['isProfileComplete']),
      );
}
