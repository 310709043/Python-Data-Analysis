// 幽影：疊加發光、半透明
shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never;
uniform vec3 color = vec3(0.0);
void fragment() { ALBEDO = color; }
