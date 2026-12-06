mkdir -p cards
c(){ node shot.js "card.html?zh=$(python3 -c "import urllib.parse,sys;print(urllib.parse.quote(sys.argv[1]))" "$2")&en=$(python3 -c "import urllib.parse,sys;print(urllib.parse.quote(sys.argv[1]))" "$3")$4" cards/$1.png 1920 1080 '#c' 1; }
c c1 "白坑村的規矩是這樣的：" "In Baikeng Village, the rule is this"
c c2 "死人要辦七次葬禮，<br>釘七根鎮魂釘，才不會回來。" "The dead get seven funerals and seven nails, so they never come back"
c c3 "你是陳阿生。<br>二十四歲，死在本命年。" "You are Chen A-Sheng. Twenty-four. Dead in your zodiac year." "&low=1"
c c4 "嗩吶響了。<br>有人在門外，喊你的名字。" "The suona plays. Someone outside is calling your name."
c c5 "不要回應。" "Do not answer."
node shot.js endcard.html cards/end.png 1920 1080 '#c' 1
