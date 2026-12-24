// 聲波顯影：所有表面共用。聲波資料放在一張 32×2 的浮點貼圖裡（每幀更新）
//   第 0 列：x, y, z, 開始時間　第 1 列：速度, 壽命, 強度, 顏色種類
uniform sampler2D pulse_data : filter_nearest, repeat_disable;
uniform float game_time = 0.0;
uniform vec3 player_pos = vec3(9999.0);
uniform vec4 tint = vec4(1.0, 1.0, 1.0, 0.0);   // 章節色調（rgb + 強度）

const int MAXP = 32;

vec3 pulse_color(float k) {
	if (k < 0.5) return vec3(0.45, 0.9, 1.0);   // 0 藍：你的聲音
	if (k < 1.5) return vec3(1.0, 0.72, 0.32);  // 1 金：音核
	if (k < 2.5) return vec3(1.0, 0.28, 0.34);  // 2 紅：守衛
	if (k < 3.5) return vec3(0.7, 0.45, 1.0);   // 3 紫：幽影
	return vec3(1.0, 0.92, 0.86);               // 4 白熱：尖嘯
}

vec3 reveal(vec3 p) {
	vec3 acc = vec3(0.0), mine = vec3(0.0);
	for (int i = 0; i < MAXP; i++) {
		vec4 a = texelFetch(pulse_data, ivec2(i, 0), 0);
		vec4 b = texelFetch(pulse_data, ivec2(i, 1), 0);
		float age = game_time - a.w;
		if (age < 0.0 || age > b.y) continue;
		float r = age * b.x;
		float d = distance(p, a.xyz);
		float fade = 1.0 - age / b.y; fade *= fade;
		float ring = exp(-pow((d - r) / 0.3, 2.0));
		float trail = d < r ? exp(-(r - d) * 0.5) * 0.22 : 0.0;
		vec3 v = pulse_color(b.w) * (ring * 1.5 + trail) * fade * b.z;
		if (b.w < 0.5) mine += v; else acc += v;
	}
	mine += vec3(0.45, 0.9, 1.0) * smoothstep(3.2, 0.0, distance(p, player_pos)) * 0.16;
	float lum = dot(mine, vec3(0.3, 0.55, 0.15));
	return acc + mix(mine, tint.rgb * lum * 1.5, tint.a);
}
