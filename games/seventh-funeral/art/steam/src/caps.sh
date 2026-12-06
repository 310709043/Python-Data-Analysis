#!/bin/bash
# usage: caps.sh LOGO OUTDIR
L=$1; O=$2; mkdir -p $O
for spec in "header_capsule 920 430 wide 0" "small_capsule 462 174 small 0" "main_capsule 1232 706 wide 1" "vertical_capsule 748 896 vert 1" "library_capsule 600 900 vert 1" "library_header 920 430 wide 0" "library_hero 3840 1240 hero 1" "page_background 1438 810 bgpage 1"; do set -- $spec; node shot.js "capsule.html?w=$2&h=$3&layout=$4&logo=$L&sub=$5" $O/$1.png $2 $3 '#cap' 0; done
