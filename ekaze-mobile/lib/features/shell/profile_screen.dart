import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:image_picker/image_picker.dart';

import '../../core/network/api_exception.dart';
import '../../shared/widgets/option_sheet.dart';

import '../../core/theme/app_colors.dart';
import '../../shared/widgets/ekaze_logo.dart';
import '../../shared/widgets/rows.dart';
import '../../shared/widgets/state_views.dart';
import '../../shared/widgets/user_avatar.dart';
import '../../shared/widgets/classic_refresh.dart';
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
                _PhotoPicker(photo: user.photo),
                const SizedBox(width: 16),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(user.name, style: const TextStyle(fontSize: 19, fontWeight: FontWeight.w800)),
                      const SizedBox(height: 4),
                      Text(user.roleLabel, style: const TextStyle(fontSize: 13.5, color: AppColors.textMuted)),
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

/// Photo with a small camera badge; tap to take or choose a new one.
class _PhotoPicker extends ConsumerStatefulWidget {
  const _PhotoPicker({this.photo});

  final String? photo;

  @override
  ConsumerState<_PhotoPicker> createState() => _PhotoPickerState();
}

class _PhotoPickerState extends ConsumerState<_PhotoPicker> {
  bool _uploading = false;

  Future<void> _change() async {
    final source = await showOptionSheet<ImageSource>(
      context,
      title: 'Profile photo',
      options: const [
        SheetOption(value: ImageSource.camera, label: 'Take a photo', icon: Icons.photo_camera_outlined),
        SheetOption(value: ImageSource.gallery, label: 'Choose from gallery', icon: Icons.photo_library_outlined),
      ],
    );
    if (source == null) return;
    final file = await ImagePicker().pickImage(source: source, maxWidth: 800, imageQuality: 80);
    if (file == null) return;
    setState(() => _uploading = true);
    try {
      await ref.read(authControllerProvider.notifier).uploadPhoto(file.path);
      if (mounted) AppSnack.show(context, 'Profile photo updated');
    } catch (e) {
      if (mounted) AppSnack.show(context, errorMessage(e), error: true);
    } finally {
      if (mounted) setState(() => _uploading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: _uploading ? null : _change,
      child: Stack(
        children: [
          UserAvatar(photo: widget.photo),
          if (_uploading)
            const Positioned.fill(
              child: CircleAvatar(backgroundColor: Colors.black38, child: ClassicSpinner(radius: 11, color: Colors.white)),
            ),
          Positioned(
            right: 0,
            bottom: 0,
            child: Container(
              padding: const EdgeInsets.all(5),
              decoration: BoxDecoration(
                color: AppColors.primary,
                shape: BoxShape.circle,
                border: Border.all(color: Colors.white, width: 2),
              ),
              child: const Icon(Icons.photo_camera, size: 13, color: Colors.white),
            ),
          ),
        ],
      ),
    );
  }
}
