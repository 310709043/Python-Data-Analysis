// 牆、邊線、地板、碎玻璃共用的表面著色器
shader_type spatial;
render_mode unshaded, cull_disabled;
#include "res://shaders/reveal.gdshaderinc"

uniform float base = 1.0;
uniform int mode = 0;          // 0 邊線　1 地板格線　2 牆面掃描線　3 碎玻璃裂紋
uniform float breath = 0.0;    // 牆壁呼吸（第四、五章）
varying vec3 wp;

void vertex() {
	vec3 w = VERTEX;   // 關卡網格直接用世界座標建立
	w.x += sin(game_time * 1.3 + w.z * 0.9 + w.y) * breath * 0.07;
	w.z += cos(game_time * 1.1 + w.x * 0.8 + w.y) * breath * 0.07;
	w.y += sin(game_time * 0.9 + w.x * 0.5 + w.z * 0.5) * breath * 0.08 * step(0.01, w.y);
	VERTEX = w;
	wp = w;
}

void fragment() {
	float pat = 1.0;
	vec3 tn = vec3(1.0);
	if (mode == 1) {
		vec2 f = abs(fract((wp.xz + 1.0) / 2.0) - 0.5);
		pat = mix(0.06, 1.0, smoothstep(0.46, 0.5, max(f.x, f.y)));
	} else if (mode == 2) {
		pat = mix(0.15, 1.0, smoothstep(0.85, 1.0, fract(wp.y * 3.0)));
	} else if (mode == 3) {
		float a = abs(fract((wp.x + wp.z) * 1.3) - 0.5);
		float b = abs(fract((wp.x - wp.z * 0.6) * 2.1) - 0.5);
		pat = mix(0.1, 1.0, max(smoothstep(0.44, 0.5, a), smoothstep(0.46, 0.5, b)));
		tn = vec3(1.0, 0.6, 0.65);
	}
	ALBEDO = reveal(wp) * base * pat * tn;
}
