#!/bin/bash
# 輸出遊戲用的劇情影片（每支 × 每種語言）：Remotion 算圖 → 1280×720 的 mp4（H.264＋AAC）和 webm（VP9＋Opus）
# 放到 ../prototype/video/<檔名>[.<語言>].mp4|webm（繁中沒有語言後綴）。
# 用法：bash tools/render-game-videos.sh                       （全部）
#       LANGS="zh-TW en" FILMS="StayEnding:bad-stay" bash tools/render-game-videos.sh
# 需要：ffmpeg；先跑過 npm run audio（產生 public/*.wav）和 node tools/fetch-fonts.mjs（字型子集）
cd "$(dirname "$0")/.."
VID=../prototype/video
ALL="Opening:opening SurfaceEnding:surface-ending TrueEnding:true-ending StayEnding:bad-stay AnswerEnding:bad-answer YanluoFilm:yanluo Chapter1:ch1 Chapter2:ch2 Chapter3:ch3 Chapter4:ch4 Chapter5:ch5 Chapter6:ch6"
mkdir -p out
for lang in ${LANGS:-zh-TW en ja ko zh-CN}; do
  sfx=$([ "$lang" = zh-TW ] && echo "" || echo ".$lang")
  for pair in ${FILMS:-$ALL}; do
    id=${pair%%:*}; f=${pair##*:}
    npx remotion render src/index.js "$id" "out/$f-full$sfx.mp4" --codec=h264 --crf=22 --scale=0.75 --concurrency=4 --props="{\"lang\":\"$lang\"}" --log=error || { echo "FAIL render $lang $f"; continue; }
    ffmpeg -y -loglevel error -i "out/$f-full$sfx.mp4" -vf scale=1280:720 -c:v libx264 -preset slow -crf 27 -pix_fmt yuv420p -c:a aac -b:a 112k -movflags +faststart "$VID/$f$sfx.mp4" \
    && ffmpeg -y -loglevel error -i "out/$f-full$sfx.mp4" -vf scale=1280:720 -c:v libvpx-vp9 -b:v 0 -crf 38 -deadline good -cpu-used 4 -row-mt 1 -c:a libopus -b:a 96k "$VID/$f$sfx.webm" \
    && echo "ok $lang $f" || echo "FAIL encode $lang $f"
  done
done
