// Client-side checks mirroring the backend's zod rules (auth.validator.js),
// so most mistakes are caught before a request is sent.

const _typoDomains = {
  'gmial.com': 'gmail.com',
  'gmai.com': 'gmail.com',
  'gamil.com': 'gmail.com',
  'gmail.co': 'gmail.com',
  'gmail.cm': 'gmail.com',
  'gnail.com': 'gmail.com',
  'hotmial.com': 'hotmail.com',
  'hotmal.com': 'hotmail.com',
  'hotmai.com': 'hotmail.com',
  'yahooo.com': 'yahoo.com',
  'yaho.com': 'yahoo.com',
  'outlok.com': 'outlook.com',
  'outllok.com': 'outlook.com',
};

final _emailPattern = RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]+$');

String? validateEmail(String? value, {bool checkTypos = false}) {
  final email = (value ?? '').trim().toLowerCase();
  if (email.isEmpty) return 'Email is required.';
  if (!_emailPattern.hasMatch(email)) return 'Invalid email address.';
  if (checkTypos) {
    final parts = email.split('@');
    final fix = _typoDomains[parts[1]];
    if (fix != null) return 'Did you mean ${parts[0]}@$fix?';
  }
  return null;
}

// Letters only, with single spaces, hyphens or apostrophes between parts
// (e.g. "Mary-Jane O'Neil"). No digits or other symbols.
final _namePattern = RegExp(r"^\p{L}+(?:[ '\-]\p{L}+)*$", unicode: true);

String? validateName(String? value) {
  final name = (value ?? '').trim();
  if (name.length < 2) return 'Name must be at least 2 characters.';
  if (name.length > 50) return 'Name must be at most 50 characters.';
  if (!_namePattern.hasMatch(name)) {
    return 'Name can only contain letters, spaces, hyphens and apostrophes.';
  }
  return null;
}

String? validateNewPassword(String? value) =>
    (value ?? '').length < 8 ? 'Password must be at least 8 characters.' : null;

String? validatePassword(String? value) => (value ?? '').isEmpty ? 'Password is required.' : null;
