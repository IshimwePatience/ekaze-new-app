import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../core/theme/app_colors.dart';
import '../../shared/widgets/ekaze_logo.dart';
import '../../shared/widgets/rows.dart';
import '../auth/application/auth_controller.dart';
import '../auth/data/app_user.dart';

class ProfileScreen extends ConsumerWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final user = ref.watch(authControllerProvider).user;
    if (user == null) return const SizedBox();
    return Scaffold(
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.fromLTRB(24, 16, 24, 24),
          children: [
            Row(
              children: [
                CircleAvatar(
                  radius: 34,
                  backgroundColor: AppColors.primary,
                  child: Text(user.name[0].toUpperCase(),
                      style: const TextStyle(color: Colors.white, fontSize: 28, fontWeight: FontWeight.w800)),
                ),
                const SizedBox(width: 16),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(user.name, style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w800)),
                      const SizedBox(height: 4),
                      Text(user.roleLabel, style: const TextStyle(fontSize: 15, color: AppColors.textMuted)),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 24),
            if (user.phone != null) ListRow(title: user.phone!, subtitle: 'Phone number', leading: const Icon(Icons.phone_outlined)),
            if (user.email != null && user.email!.isNotEmpty)
              ListRow(title: user.email!, subtitle: 'Email', leading: const Icon(Icons.email_outlined)),
            if (user.companyName != null)
              ListRow(title: user.companyName!, subtitle: 'Bar', leading: const Icon(Icons.storefront_outlined)),
            if (user.role == AppRole.policeAdmin)
              ListRow(
                title: 'Police officers',
                subtitle: 'Add, edit, suspend or delete police',
                leading: const Icon(Icons.local_police_outlined, color: AppColors.primary),
                onTap: () => context.push('/officers'),
              ),
            ListRow(
              title: 'Sign out',
              leading: const Icon(Icons.logout, color: AppColors.red),
              onTap: () => ref.read(authControllerProvider.notifier).signOut(),
            ),
            const SizedBox(height: 40),
            const Center(child: EkazeLogo(height: 26)),
          ],
        ),
      ),
    );
  }
}
