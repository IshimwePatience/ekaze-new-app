import 'package:flutter/material.dart';

import '../../core/network/api_exception.dart';
import '../models/paged.dart';
import 'state_views.dart';
import 'classic_refresh.dart';

/// Server list with pull-to-refresh and "load more" at the bottom.
/// Give it a new [key] when the filters change to start again from page 1.
class PagedList<T> extends StatefulWidget {
  const PagedList({
    super.key,
    required this.fetch,
    required this.itemBuilder,
    required this.empty,
    this.onLoaded,
    this.header,
    this.grouped = false,
    this.padding = const EdgeInsets.fromLTRB(20, 0, 20, 100),
  });

  final Future<Paged<T>> Function(int page) fetch;
  final Widget Function(BuildContext context, T item) itemBuilder;
  final Widget empty;
  final ValueChanged<Paged<T>>? onLoaded;

  /// Scrolls with the list, above the items.
  final Widget? header;

  /// Items look like one rounded group (Settings style): small gaps, round outer corners.
  final bool grouped;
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
      final Widget state = _loading
          ? const LoadingView()
          : _error != null
              ? ErrorView(message: _error!, onRetry: _refresh)
              : widget.empty;
      return ClassicRefresh(
        onRefresh: _refresh,
        child: ListView(children: [if (widget.header != null) widget.header!, SizedBox(height: 320, child: state)]),
      );
    }
    final offset = widget.header == null ? 0 : 1;
    return ClassicRefresh(
      onRefresh: _refresh,
      child: NotificationListener<ScrollNotification>(
        onNotification: (n) {
          if (_hasMore && !_loading && _error == null && n.metrics.extentAfter < 300) _load();
          return false;
        },
        child: ListView.builder(
          keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
          padding: widget.padding,
          itemCount: _items.length + 1 + offset,
          itemBuilder: (context, index) {
            if (index < offset) return widget.header!;
            final i = index - offset;
            if (i < _items.length) {
              final item = widget.itemBuilder(context, _items[i]);
              if (!widget.grouped) return item;
              final first = i == 0, last = i == _items.length - 1 && !_hasMore;
              return Padding(
                padding: EdgeInsets.only(top: first ? 0 : 3),
                child: ClipRRect(
                  borderRadius: BorderRadius.vertical(
                    top: Radius.circular(first ? 22 : 6),
                    bottom: Radius.circular(last ? 22 : 6),
                  ),
                  child: item,
                ),
              );
            }
            if (_error != null) {
              return TextButton(onPressed: _load, child: Text('$_error  Tap to try again.'));
            }
            return _hasMore
                ? Padding(padding: EdgeInsets.all(20), child: Center(child: ClassicSpinner()))
                : const SizedBox(height: 12);
          },
        ),
      ),
    );
  }
}
