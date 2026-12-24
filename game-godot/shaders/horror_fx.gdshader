// 恐怖濾鏡：雜訊顆粒、色差、暗角、隨心跳的紅光、扭曲與閃爍 —— 全部隨「恐懼」加深
shader_type canvas_item;
uniform sampler2D screen_tex : hint_screen_texture, filter_linear;
uniform float fear = 0.0;
uniform float hit = 0.0;
uniform float t = 0.0;

float rand(vec2 co) { return fract(sin(dot(co, vec2(12.9898, 78.233))) * 43758.5453); }

void fragment() {
	vec2 uv = SCREEN_UV;
	float F = fear * fear;
	uv.x += sin(uv.y * 38.0 + t * 6.0) * 0.0018 * F + (rand(vec2(floor(t * 30.0), uv.y)) - 0.5) * 0.012 * hit;
	vec2 dir = uv - 0.5;
	float ab = 0.0012 + fear * 0.006 + hit * 0.025;
	vec3 col = vec3(texture(screen_tex, uv + dir * ab).r, texture(screen_tex, uv).g, texture(screen_tex, uv - dir * ab).b);
	col += (rand(uv * vec2(1731.0, 977.0) + fract(t) * 91.0) - 0.5) * (0.01 + F * 0.05);
	float vig = smoothstep(0.95 - fear * 0.35, 0.25 - fear * 0.1, length(dir) * 1.25);
	col *= mix(1.0, vig, 0.5 + fear * 0.4);
	float beat = pow(max(0.0, sin(t * (2.6 + fear * 5.0))), 10.0) * fear;
	col += vec3(0.28, 0.0, 0.02) * beat * smoothstep(0.25, 0.85, length(dir) * 1.4);
	col *= 1.0 - F * 0.35 * step(0.965, rand(vec2(floor(t * 18.0), 3.0)));
	col = mix(col, vec3(1.0, 0.12, 0.08), hit * 0.45);
	COLOR = vec4(col, 1.0);
}
