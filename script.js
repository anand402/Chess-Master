const boardEl=document.getElementById("board"),statusEl=document.getElementById("status"),newGameBtn=document.getElementById("newGameBtn"),difficultyEl=document.getElementById("difficulty"),lastMoveText=document.getElementById("lastMoveText"),backtraceBox=document.getElementById("backtraceBox"),overlay=document.getElementById("overlay"),overlayIcon=document.getElementById("overlayIcon"),overlayTitle=document.getElementById("overlayTitle"),overlayText=document.getElementById("overlayText"),lastMoveTrace=document.getElementById("lastMoveTrace"),boardTheme=document.getElementById("boardTheme"),pieceStyle=document.getElementById("pieceStyle"),whiteColor=document.getElementById("whiteColor"),blackColor=document.getElementById("blackColor"),okWinBtn=document.getElementById("okWinBtn");

const iconSets={
  unicode:{wK:"♔",wQ:"♕",wR:"♖",wB:"♗",wN:"♘",wP:"♙",bK:"♚",bQ:"♛",bR:"♜",bB:"♝",bN:"♞",bP:"♟"},
  letters:{wK:"K",wQ:"Q",wR:"R",wB:"B",wN:"N",wP:"P",bK:"k",bQ:"q",bR:"r",bB:"b",bN:"n",bP:"p"},
  emoji:{wK:"🤴",wQ:"👸",wR:"🏰",wB:"🎯",wN:"🐴",wP:"⚪",bK:"🧛",bQ:"🧙",bR:"🗼",bB:"🪄",bN:"🐺",bP:"⚫"}
};
let icons=iconSets.unicode;
const values={P:100,N:320,B:330,R:500,Q:900,K:20000},pieceNames={P:"Pawn",N:"Knight",B:"Bishop",R:"Rook",Q:"Queen",K:"King"};
let board=[],turn="w",selected=null,legalMovesForSelected=[],moveHistory=[],gameOver=false,lastMove=null;

function initialBoard(){return [["bR","bN","bB","bQ","bK","bB","bN","bR"],["bP","bP","bP","bP","bP","bP","bP","bP"],[null,null,null,null,null,null,null,null],[null,null,null,null,null,null,null,null],[null,null,null,null,null,null,null,null],[null,null,null,null,null,null,null,null],["wP","wP","wP","wP","wP","wP","wP","wP"],["wR","wN","wB","wQ","wK","wB","wN","wR"]]}
function cloneBoard(b){return b.map(row=>row.slice())}function inBounds(r,c){return r>=0&&r<8&&c>=0&&c<8}function colorOf(p){return p?p[0]:null}function typeOf(p){return p?p[1]:null}function enemy(c){return c==="w"?"b":"w"}function squareName(r,c){return"abcdefgh"[c]+(8-r)}
function render(){icons=iconSets[pieceStyle.value];boardEl.innerHTML="";const checkedKing=isInCheck(board,turn)?findKing(board,turn):null;for(let r=0;r<8;r++){for(let c=0;c<8;c++){const sq=document.createElement("div");sq.className=`square ${(r+c)%2===0?"light":"dark"}`;if(selected&&selected.r===r&&selected.c===c)sq.classList.add("selected");if(lastMove&&lastMove.from.r===r&&lastMove.from.c===c)sq.classList.add("last-from");if(lastMove&&lastMove.to.r===r&&lastMove.to.c===c)sq.classList.add("last-to");if(checkedKing&&checkedKing.r===r&&checkedKing.c===c)sq.classList.add("check-king");const legal=legalMovesForSelected.find(m=>m.to.r===r&&m.to.c===c);if(legal)sq.classList.add(legal.capture?"capture":"legal");const p=board[r][c];if(p){const span=document.createElement("span");span.className=`piece ${colorOf(p)==="w"?"white-piece":"black-piece"}`;span.textContent=icons[p];sq.appendChild(span)}sq.addEventListener("click",()=>onSquareClick(r,c));boardEl.appendChild(sq)}}}
function onSquareClick(r,c){if(gameOver||turn!=="w")return;const p=board[r][c];if(selected){const mv=legalMovesForSelected.find(m=>m.to.r===r&&m.to.c===c);if(mv){makeMove(mv);selected=null;legalMovesForSelected=[];render();if(!gameOver){setStatus("Computer thinking...");setTimeout(computerMove,450)}return}}if(p&&colorOf(p)==="w"){selected={r,c};legalMovesForSelected=getLegalMoves(board,"w").filter(m=>m.from.r===r&&m.from.c===c)}else{selected=null;legalMovesForSelected=[]}render()}
function getPseudoMoves(b,color){const moves=[];for(let r=0;r<8;r++){for(let c=0;c<8;c++){const p=b[r][c];if(!p||colorOf(p)!==color)continue;const t=typeOf(p);if(t==="P")addPawnMoves(b,moves,r,c,color);if(t==="N")addKnightMoves(b,moves,r,c,color);if(t==="B")addSlidingMoves(b,moves,r,c,color,[[1,1],[1,-1],[-1,1],[-1,-1]]);if(t==="R")addSlidingMoves(b,moves,r,c,color,[[1,0],[-1,0],[0,1],[0,-1]]);if(t==="Q")addSlidingMoves(b,moves,r,c,color,[[1,1],[1,-1],[-1,1],[-1,-1],[1,0],[-1,0],[0,1],[0,-1]]);if(t==="K")addKingMoves(b,moves,r,c,color)}}return moves}
function pushMove(b,moves,r,c,nr,nc,promotion=null){moves.push({from:{r,c},to:{r:nr,c:nc},piece:b[r][c],capture:b[nr][nc],promotion})}
function addPawnMoves(b,moves,r,c,color){const dir=color==="w"?-1:1,start=color==="w"?6:1,promote=color==="w"?0:7,one=r+dir;if(inBounds(one,c)&&!b[one][c]){pushMove(b,moves,r,c,one,c,one===promote?color+"Q":null);const two=r+dir*2;if(r===start&&!b[two][c])pushMove(b,moves,r,c,two,c)}for(const dc of[-1,1]){const nr=r+dir,nc=c+dc;if(inBounds(nr,nc)&&b[nr][nc]&&colorOf(b[nr][nc])!==color)pushMove(b,moves,r,c,nr,nc,nr===promote?color+"Q":null)}}
function addKnightMoves(b,moves,r,c,color){for(const[dr,dc]of[[2,1],[2,-1],[-2,1],[-2,-1],[1,2],[1,-2],[-1,2],[-1,-2]]){const nr=r+dr,nc=c+dc;if(inBounds(nr,nc)&&(!b[nr][nc]||colorOf(b[nr][nc])!==color))pushMove(b,moves,r,c,nr,nc)}}
function addSlidingMoves(b,moves,r,c,color,dirs){for(const[dr,dc]of dirs){let nr=r+dr,nc=c+dc;while(inBounds(nr,nc)){if(!b[nr][nc])pushMove(b,moves,r,c,nr,nc);else{if(colorOf(b[nr][nc])!==color)pushMove(b,moves,r,c,nr,nc);break}nr+=dr;nc+=dc}}}
function addKingMoves(b,moves,r,c,color){for(let dr=-1;dr<=1;dr++){for(let dc=-1;dc<=1;dc++){if(dr===0&&dc===0)continue;const nr=r+dr,nc=c+dc;if(inBounds(nr,nc)&&(!b[nr][nc]||colorOf(b[nr][nc])!==color))pushMove(b,moves,r,c,nr,nc)}}}
function findKing(b,color){const k=color+"K";for(let r=0;r<8;r++)for(let c=0;c<8;c++)if(b[r][c]===k)return{r,c};return null}
function isInCheck(b,color){const k=findKing(b,color);if(!k)return true;return getPseudoMoves(b,enemy(color)).some(m=>m.to.r===k.r&&m.to.c===k.c)}
function getLegalMoves(b,color){return getPseudoMoves(b,color).filter(m=>!isInCheck(applyMoveToBoard(b,m),color))}
function applyMoveToBoard(b,m){const next=cloneBoard(b);next[m.to.r][m.to.c]=m.promotion||m.piece;next[m.from.r][m.from.c]=null;return next}
function makeMove(m){const captured=m.capture;board=applyMoveToBoard(board,m);lastMove={from:{...m.from},to:{...m.to},piece:m.piece,capture:captured,promotion:m.promotion,side:turn};const text=`${turn==="w"?"White":"Black"} ${pieceNames[typeOf(m.piece)]}: ${squareName(m.from.r,m.from.c)} to ${squareName(m.to.r,m.to.c)}${captured?" captures "+pieceNames[typeOf(captured)]:""}${m.promotion?" and promotes to Queen":""}`;moveHistory.push(text);updateLastMoveUI(text,m,captured);if(captured&&typeOf(captured)==="K"){gameOver=true;const userWon=turn==="w";setStatus(userWon?"You win!":"Computer wins.");if(userWon)showOverlay("win","🏆","You Win!","White wins the game.",m,captured);return}turn=enemy(turn);checkGameState()}
function checkGameState(){
  const moves=getLegalMoves(board,turn);

  if(moves.length===0){
    gameOver=true;

    if(isInCheck(board,turn)){
      if(turn==="w"){
        setStatus("Checkmate. Computer wins.");
      }else{
        setStatus("Checkmate. You win!");
        showOverlay("win","🏆","You Win!","White wins the game.",lastMove,lastMove?.capture);
      }
    }else{
      setStatus("Stalemate. Draw game.");
    }
    return;
  }

  if(isInCheck(board,turn)){
    setStatus(turn==="w" ? "Your king is in check." : "Computer king is in check.");
    return;
  }

  setStatus(turn==="w" ? "White to move." : "Black to move.");
}
function computerMove(){if(gameOver||turn!=="b")return;const moves=getLegalMoves(board,"b");if(!moves.length){checkGameState();render();return}const d=difficultyEl.value;let chosen=d==="easy"?moves[Math.floor(Math.random()*moves.length)]:(d==="normal"?chooseNormalMove(moves):chooseHardMove(moves));makeMove(chosen);render()}
function moveScore(m){let s=0;if(m.capture)s+=values[typeOf(m.capture)]-values[typeOf(m.piece)]*.05;if(m.promotion)s+=800;const center=Math.abs(3.5-m.to.r)+Math.abs(3.5-m.to.c);s+=(7-center)*4;return s}
function chooseNormalMove(moves){let best=-1e9,arr=[];for(const m of moves){const s=moveScore(m)+Math.random()*12;if(s>best){best=s;arr=[m]}else if(s===best)arr.push(m)}return arr[Math.floor(Math.random()*arr.length)]}
function evaluateBoard(b){let s=0;for(let r=0;r<8;r++)for(let c=0;c<8;c++){const p=b[r][c];if(!p)continue;const center=7-(Math.abs(3.5-r)+Math.abs(3.5-c));const total=values[typeOf(p)]+center*3;s+=colorOf(p)==="b"?total:-total}return s}
function chooseHardMove(moves){let best=-1e9,arr=[];for(const m of moves){const after=applyMoveToBoard(board,m);let s=evaluateBoard(after)+moveScore(m);const replies=getLegalMoves(after,"w");if(replies.length){let worst=1e9;for(const r of replies){const rs=evaluateBoard(applyMoveToBoard(after,r));if(rs<worst)worst=rs}s=worst+moveScore(m)*.2}s+=Math.random()*8;if(s>best){best=s;arr=[m]}else if(Math.abs(s-best)<.001)arr.push(m)}return arr[Math.floor(Math.random()*arr.length)]}
function updateLastMoveUI(text,m,captured){lastMoveText.textContent=`Last move: ${text}`;const html=`<b>Piece:</b> ${icons[m.piece]} ${m.side==="w"?"White":"Black"} ${pieceNames[typeOf(m.piece)]}<br><b>From:</b> ${squareName(m.from.r,m.from.c)} &nbsp; <b>To:</b> ${squareName(m.to.r,m.to.c)}<br><b>Action:</b> ${captured?`Captured ${icons[captured]} ${pieceNames[typeOf(captured)]}`:"Normal move"}`;backtraceBox.innerHTML=html;lastMoveTrace.innerHTML=html}
function setStatus(t){statusEl.textContent=t}
function showOverlay(type,icon,title,text,m,captured){
  overlayIcon.textContent=icon;
  overlayTitle.textContent=title;
  overlayText.textContent=text||"";
  lastMoveTrace.innerHTML="";
  overlay.querySelector(".overlay-card").className=`overlay-card ${type}`;
  overlay.classList.remove("hidden");
}
function applyAppearance(){document.body.className=`theme-${boardTheme.value} white-${whiteColor.value} black-${blackColor.value}`;if(board&&board.length)render()}
function newGame(){overlay.classList.add("hidden");board=initialBoard();turn="w";selected=null;legalMovesForSelected=[];moveHistory=[];gameOver=false;lastMove=null;lastMoveText.textContent="Last move: none";backtraceBox.textContent="No move yet.";lastMoveTrace.textContent="";setStatus("White to move.");render()}
newGameBtn.addEventListener("click",newGame);
okWinBtn.addEventListener("click",()=>overlay.classList.add("hidden"));

[boardTheme,pieceStyle,whiteColor,blackColor].forEach(el=>el.addEventListener("change",applyAppearance));
difficultyEl.addEventListener("change",()=>{if(!gameOver)setStatus(`Difficulty changed to ${difficultyEl.options[difficultyEl.selectedIndex].text}. White to move.`)});
applyAppearance();
newGame();
render();
render();
