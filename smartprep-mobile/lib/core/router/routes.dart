/// Route paths, defined once (same pages as the website).
class Routes {
  const Routes._();

  static const splash = '/splash';
  static const login = '/login';
  static const register = '/register';
  static const dashboard = '/dashboard';
  static const newInterview = '/new';
  static const history = '/history';
  static const profile = '/profile';

  static String interview(String id) => '/interview/$id';
  static String report(String id) => '/report/$id';
  static String replay(String id) => '/replay/$id';
}
