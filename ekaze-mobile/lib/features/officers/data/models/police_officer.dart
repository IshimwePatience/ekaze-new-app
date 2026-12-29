import '../../../../shared/models/json.dart';

class PoliceOfficer {
  const PoliceOfficer({required this.id, required this.name, required this.phone, this.email, required this.active, required this.isAdmin});

  final int id;
  final String name;
  final String phone;
  final String? email;
  final bool active;
  final bool isAdmin;

  factory PoliceOfficer.fromJson(Map<String, dynamic> j) => PoliceOfficer(
        id: asInt(j['id']),
        name: (j['name'] ?? '').toString(),
        phone: (j['phone'] ?? '').toString(),
        email: asStr(j['email']),
        active: j['status'] != 'suspended',
        isAdmin: j['is_station_admin'] == true,
      );
}
