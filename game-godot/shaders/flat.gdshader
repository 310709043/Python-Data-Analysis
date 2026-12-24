// 角色、音核、出口：單色發光（顏色可以超過 1，搭配泛光）
shader_type spatial;
render_mode unshaded;
uniform vec3 color = vec3(0.0);
void fragment() { ALBEDO = color; }
