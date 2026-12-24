// 漂浮塵埃：被聲波掃過時閃爍
shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, cull_disabled;
#include "res://shaders/reveal.gdshaderinc"
varying vec3 wp;

void vertex() {
	vec3 p = VERTEX + vec3(sin(game_time * 0.3 + VERTEX.z), sin(game_time * 0.5 + VERTEX.x) * 0.5, cos(game_time * 0.3 + VERTEX.x)) * 0.25;
	VERTEX = p;
	wp = p;
	POINT_SIZE = 45.0 / max(0.5, -(VIEW_MATRIX * vec4(p, 1.0)).z) * (VIEWPORT_SIZE.y / 760.0);
}

void fragment() {
	if (length(POINT_COORD - 0.5) > 0.5) discard;
	ALBEDO = reveal(wp) * 1.6;
}
