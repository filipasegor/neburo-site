/* Stub for Apple HVF symbols that the Homebrew freetype bottle expects.
   This macOS build does not ship /usr/lib/libhvf.dylib. Returning failure
   makes FreeType fall back to its own rasterizer. */
void *HVF_open_part_renderer(void) { return 0; }
void HVF_close_part_renderer(void) {}
void HVF_clear_part_cache(void) {}
unsigned long HVF_part_renderer_storage_size(void) { return 0; }
int HVF_render_current_part(void) { return 0; }
int HVF_render_part_axis_count(void) { return 0; }
void HVF_set_axis_value(void) {}
int HVF_set_render_part(void) { return 0; }
