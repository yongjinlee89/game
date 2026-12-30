#!/bin/sh
# 여러 판을 한꺼번에: sh tools/runs.sh 분 난이도 "전략 씨앗" ...
cd "$(dirname "$0")/.." ; m=$1; d=$2; shift 2
for a in "$@"; do set -- $a; node -e "const {play}=require('./tools/bot.js');const r=play($2,'$1',$m,$d);console.log(r.strat.padEnd(6),r.seed,'t',r.t,'won',r.won,'era',r.era,'| cap',r.cap,'| 초소',r.post,'| hull',r.hull,'| dead',r.dead,r.how,'|','kill',r.kill,'lv',r.lv,'pow',r.pow,'raid',r.raids)" & done; wait
