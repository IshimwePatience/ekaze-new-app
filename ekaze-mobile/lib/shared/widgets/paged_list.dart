import 'package:flutter/material.dart';

import '../../core/network/api_exception.dart';
import '../models/paged.dart';
import 'state_views.dart';

/// Server list with pull-to-refresh and "load more" at the bottom.
/// Give it a new [key] when the filters change to start again from page 1.
class PagedList<T> extends StatefulWidget {
  const PagedList({
    super.key,
    required this.fetch,
    required this.itemBuilder,
    required this.empty,
    this.onLoaded,
    this.padding = const EdgeInsets.fromLTRB(20, 0, 20, 100),
  });

  final Future<Paged<T>> Function(int page) fetch;
  final Widget Function(BuildContext context, T item) itemBuilder;
  final Widget empty;
  final ValueChanged<Paged<T>>? onLoaded;
  final EdgeInsetsGeometry padding;

  @override
  State<PagedList<T>> createState() => _PagedListState<T>();
}

class _PagedListState<T> extends State<PagedList<T>> {
  final _items = <T>[];
  int _page = 0;
  bool _hasMore = true;
  bool _loading = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load({bool reset = false}) async {
    if (_loading) return;
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final next = reset ? 1 : _page + 1;
      final res = await widget.fetch(next);
      if (!mounted) return;
      setState(() {
        if (reset) _items.clear();
        _items.addAll(res.items);
        _page = res.page;
        _hasMore = res.hasMore;
      });
      widget.onLoaded?.call(res);
    } catch (e) {
      if (mounted) setState(() => _error = errorMessage(e));
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _refresh() => _load(reset: true);

  @override
  Widget build(BuildContext context) {
    if (_items.isEmpty) {
      if (_loading) return const LoadingView();
      if (_error != null) return ErrorView(message: _error!, onRetry: _refresh);
      return RefreshIndicator(
        onRefresh: _refresh,
        child: ListView(children: [SizedBox(height: 360, child: widget.empty)]),
      );
    }
    return RefreshIndicator(
      onRefresh: _refresh,
      child: NotificationListener<ScrollNotification>(
        onNotification: (n) {
          if (_hasMore && !_loading && _error == null && n.metrics.extentAfter < 300) _load();
          return false;
        },
        child: ListView.builder(
          physics: const AlwaysScrollableScrollPhysics(),
          padding: widget.padding,
          itemCount: _items.length + 1,
          itemBuilder: (context, i) {
            if (i < _items.length) return widget.itemBuilder(context, _items[i]);
            if (_error != null) {
              return TextButton(onPressed: _load, child: Text('$_error  Tap to try again.'));
            }
            return _hasMore
                ? const Padding(padding: EdgeInsets.all(20), child: Center(child: CircularProgressIndicator(strokeWidth: 2.5)))
                : const SizedBox(height: 12);
          },
        ),
      ),
    );
  }
}
