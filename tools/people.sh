# tools/people.sh name  -> .shots/<name>-body.png and -face.png
u="http://localhost:5199/the-crew-game/people.html"
node tools/shot.mjs .shots/$1-body.png "$u?n=$1&v=idle,1,0,full;idle,1,50,full;idle,1,180,full;run,.35,60,full;yay,.5,0,wide;hammer,.1,40,wide" 2100 700 &
node tools/shot.mjs .shots/$1-face.png "$u?n=$1&v=idle,1,0,face;idle,1,40,face;idle,1,90,face;yay,.5,15,face;scream,.4,0,face" 2000 560; wait
