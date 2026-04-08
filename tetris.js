"use strict";

const COLS = 10;
const ROWS = 20;

const BOARD_CANVAS_W = 360;
const BOARD_CANVAS_H = 720;
const TILE = BOARD_CANVAS_W / COLS;

const MINI_TILE = 24;

function gravityMsForLevel(level) {
	const ms = Math.max(60, 900 - (level - 1) * 70);
	return ms;
}

const LINE_SCORE = [0, 40, 100, 300, 1200];		//消行計分

const DAS_MS = 130;
const ARR_MS = 35;

const SOFT_DROP_MULTIPLIER = 20;	//按下方向鍵 ↓ 時，下落速度變成原本的 20 倍

const STORAGE_KEY_HIGH = "tetris_high_score";	//儲存最高分紀錄

const GameState = Object.freeze({
	READY: "ready",
	PLAYING: "playing",
	PAUSED: "paused",
	LINE_CLEAR_ANIM: "line_clear_anim",
	GAME_OVER: "game_over",
});

function randInt(min, max) {
	return Math.floor(Math.random() * (max - min)) + min;	//產生min到max的整數亂數
}

const COLORS = Object.freeze({
	I: "#00CCCC",
	O: "#E9DA03",
	T: "#990099",
	S: "#00CC00",
	Z: "#E10000",
	J: "#0066CC",
	L: "#FF8000",
	GHOST: "rgba(255,255,255,0.20)",
	GRID: "rgba(255,255,255,0.08)",
});

const SHAPES = {
	I: [
		// 0°（水平）
		[
			[0,0,0,0],
			[1,1,1,1],
			[0,0,0,0],
			[0,0,0,0],
		],
		// 90°（垂直）
		[
			[0,0,1,0],
			[0,0,1,0],
			[0,0,1,0],
			[0,0,1,0],
		],
		// 180°
		[
			[0,0,0,0],
			[0,0,0,0],
			[1,1,1,1],
			[0,0,0,0],
		],
		// 270°
		[
			[0,1,0,0],
			[0,1,0,0],
			[0,1,0,0],
			[0,1,0,0],
		],
	],

	// O 方塊（正方形，旋轉不變）
	O: [
		[
			[0,0,0,0],
			[0,1,1,0],
			[0,1,1,0],
			[0,0,0,0],
		],
		[
			[0,0,0,0],
			[0,1,1,0],
			[0,1,1,0],
			[0,0,0,0],
		],
		[
			[0,0,0,0],
			[0,1,1,0],
			[0,1,1,0],
			[0,0,0,0],
		],
		[
			[0,0,0,0],
			[0,1,1,0],
			[0,1,1,0],
			[0,0,0,0],
		],
	],

	// T 方塊
	T: [
		[
			[0,0,0,0],
			[1,1,1,0],
			[0,1,0,0],
			[0,0,0,0],
		],
		[
			[0,0,1,0],
			[0,1,1,0],
			[0,0,1,0],
			[0,0,0,0],
		],
		[
			[0,0,0,0],
			[0,1,0,0],
			[1,1,1,0],
			[0,0,0,0],
		],
		[
			[0,1,0,0],
			[0,1,1,0],
			[0,1,0,0],
			[0,0,0,0],
		],
	],

	// S 方塊
	S: [
		[
			[0,0,0,0],
			[0,1,1,0],
			[1,1,0,0],
			[0,0,0,0],
		],
		[
			[0,1,0,0],
			[0,1,1,0],
			[0,0,1,0],
			[0,0,0,0],
		],
		[
			[0,0,0,0],
			[0,1,1,0],
			[1,1,0,0],
			[0,0,0,0],
		],
		[
			[0,1,0,0],
			[0,1,1,0],
			[0,0,1,0],
			[0,0,0,0],
		],
	],

	// Z 方塊
	Z: [
		[
			[0,0,0,0],
			[1,1,0,0],
			[0,1,1,0],
			[0,0,0,0],
		],
		[
			[0,0,1,0],
			[0,1,1,0],
			[0,1,0,0],
			[0,0,0,0],
		],
		[
			[0,0,0,0],
			[1,1,0,0],
			[0,1,1,0],
			[0,0,0,0],
		],
		[
			[0,0,1,0],
			[0,1,1,0],
			[0,1,0,0],
			[0,0,0,0],
		],
	],

	// J 方塊
	J: [
		[
			[0,0,0,0],
			[1,1,1,0],
			[0,0,1,0],
			[0,0,0,0],
		],
		[
			[0,1,0,0],
			[0,1,0,0],
			[1,1,0,0],
			[0,0,0,0],
		],
		[
			[0,0,0,0],
			[1,0,0,0],
			[1,1,1,0],
			[0,0,0,0],
		],
		[
			[0,1,1,0],
			[0,1,0,0],
			[0,1,0,0],
			[0,0,0,0],
		],
	],

	// L 方塊
	L: [
		[
			[0,0,0,0],
			[1,1,1,0],
			[1,0,0,0],
			[0,0,0,0],
		],
		[
			[1,1,0,0],
			[0,1,0,0],
			[0,1,0,0],
			[0,0,0,0],
		],
		[
			[0,0,0,0],
			[0,0,1,0],
			[1,1,1,0],
			[0,0,0,0],
		],
		[
			[0,1,0,0],
			[0,1,0,0],
			[0,1,1,0],
			[0,0,0,0],
		],
	],
};

const KICKS_JLSTZ = Object.freeze({
	"0>1": [[0,0],[-1,0],[-1,-1],[0,2],[-1,2]],
	"1>0": [[0,0],[1,0],[1,1],[0,-2],[1,-2]],
	"1>2": [[0,0],[1,0],[1,1],[0,-2],[1,-2]],
	"2>1": [[0,0],[-1,0],[-1,-1],[0,2],[-1,2]],
	"2>3": [[0,0],[1,0],[1,-1],[0,2],[1,2]],
	"3>2": [[0,0],[-1,0],[-1,1],[0,-2],[-1,-2]],
	"3>0": [[0,0],[-1,0],[-1,1],[0,-2],[-1,-2]],
	"0>3": [[0,0],[1,0],[1,-1],[0,2],[1,2]],
});

const KICKS_I = Object.freeze({
	"0>1": [[0,0],[-2,0],[1,0],[-2,1],[1,-2]],
	"1>0": [[0,0],[2,0],[-1,0],[2,-1],[-1,2]],
	"1>2": [[0,0],[-1,0],[2,0],[-1,-2],[2,1]],
	"2>1": [[0,0],[1,0],[-2,0],[1,2],[-2,-1]],
	"2>3": [[0,0],[2,0],[-1,0],[2,-1],[-1,2]],
	"3>2": [[0,0],[-2,0],[1,0],[-2,1],[1,-2]],
	"3>0": [[0,0],[1,0],[-2,0],[1,2],[-2,-1]],
	"0>3": [[0,0],[-1,0],[2,0],[-1,-2],[2,1]],
});

class BagRandomizer {
	constructor() {
		this.bag = [];
	}
	refill() {
		const types = ["I","O","T","S","Z","J","L"];
		for (let i = types.length - 1; i > 0; i--) {
			const j = randInt(0, i + 1);
			[types[i], types[j]] = [types[j], types[i]];
		}
		this.bag = types;
	}
	next() {
		if (this.bag.length === 0) this.refill();
		return this.bag.pop();
	}
}


function createEmptyBoard() {
	const b = [];
	for (let r = 0; r < ROWS; r++) {
		b.push(new Array(COLS).fill(null));
	}
	return b;
}

class Piece {
	constructor(type) {
		this.type = type;
		this.rot = 0;
		this.x = 3;
		this.y = 0;
	}
	matrix(rotOverride = null) {
		const r = rotOverride === null ? this.rot : rotOverride;
		return SHAPES[this.type][r];
	}
}

class TetrisGame {
	constructor() {
		this.boardCanvas = document.getElementById("boardCanvas");
		this.boardCtx = this.boardCanvas.getContext("2d");
		
		this.nextCanvas = document.getElementById("nextCanvas");
		this.nextCtx = this.nextCanvas.getContext("2d");
		
		this.holdCanvas = document.getElementById("holdCanvas");
		this.holdCtx = this.holdCanvas.getContext("2d");

		this.scoreEl = document.getElementById("scoreEl");
		this.linesEl = document.getElementById("linesEl");
		this.levelEl = document.getElementById("levelEl");
		this.highEl = document.getElementById("highEl");

		this.overlay = document.getElementById("overlay");
		this.overlayTitle = document.getElementById("overlayTitle");
		this.overlayText = document.getElementById("overlayText");
		
		document.getElementById("btnStart").addEventListener("click", () => this.startGame());
		document.getElementById("btnPause").addEventListener("click", () => this.togglePause());

		this.highScore = this.loadHighScore();

		this.board = createEmptyBoard();
		this.rng = new BagRandomizer();
		
		this.queue = [];	//儲存尚未出現的方塊類型
		this.queueSize = 5;	//同時顯示5個Next方塊

		this.holdType = null;	//目前被保留的方塊
		this.canHold = true;	//防止一個方塊被連續交換
		
		this.current = null;

		this.score = 0;
		this.lines = 0;
		this.level = 1;

		this.gravityMs = gravityMsForLevel(this.level);

		this.dropAccumulator = 0;
		this.lockAccumulator = 0;
		this.onGround = false;

		this.clearingRows = [];
		this.clearAnimMs = 140;
		this.clearAnimAcc = 0;

		this.input = new InputManager(this);

		this.lastTs = 0;
		this.rafId = 0;
		
		this.fillQueue();
		this.spawnPiece();

		this.updateUI();
		this.renderAll();

		this.state = GameState.READY;
		this.setOverlay(true, "READY", "Press Start to play");
	}

	loadHighScore() {
		const raw = localStorage.getItem(STORAGE_KEY_HIGH);
		const n = raw ? Number(raw) : 0;
		return Number.isFinite(n) ? n : 0;
	}

	saveHighScore() {
		localStorage.setItem(STORAGE_KEY_HIGH, String(this.highScore));
	}
	
	startGame() {
		// READY → 開始遊戲
		if (this.state === GameState.READY) {
			this.resetGame();
			this.spawnPiece();
			this.state = GameState.PLAYING;
			this.setOverlay(false);   
			this.startLoop();
			return;
		}
		// PAUSED → 繼續
		if (this.state === GameState.PAUSED) {
			this.resumeGame();       
			return;
		}
		// GAME OVER → 重新開始
		if (this.state === GameState.GAME_OVER) {
			this.resetGame();
			this.spawnPiece();
			this.state = GameState.PLAYING;
			this.setOverlay(false); 
			this.startLoop();
			return;
		}
	}

	resetGame() {
		this.board = createEmptyBoard();
		this.rng = new BagRandomizer();
		this.queue = [];
		this.holdType = null;
		this.canHold = true;

		this.score = 0;
		this.lines = 0;
		this.level = 1;

		this.gravityMs = gravityMsForLevel(this.level);
		this.dropAccumulator = 0;
		this.lockAccumulator = 0;
		this.onGround = false;

		this.clearingRows = [];
		this.clearAnimAcc = 0;

		this.fillQueue();
		this.spawnPiece();

		this.state = GameState.READY;
		this.setOverlay(true, "READY", "Press Start to play");
		this.current = null;	
		
		this.updateUI();
		this.renderAll();
	}

	togglePause() {
		if (this.state === GameState.PLAYING) {
			this.state = GameState.PAUSED;
			this.setOverlay("PAUSED", "Press Start to resume");
			this.stopLoop();
		}
		else if (this.state === GameState.PAUSED) {
			this.resumeGame();
		}
	}

	resumeGame() {
		if (this.state !== GameState.PAUSED) return;
		this.state = GameState.PLAYING;
		this.setOverlay(false);
		this.startLoop();
	}

	gameOver() {
		this.state = GameState.GAME_OVER;
		this.setOverlay(true, "GAME OVER", "Press Start to restart");
		this.stopLoop();
	}



	setOverlay(show, title = "", text = "") {
		if (!this.overlay) return;
		if (show) {
			this.overlay.classList.add("show");
			this.overlayTitle.textContent = title;
			this.overlayText.textContent = text;
		} else {
			this.overlay.classList.remove("show");
		}
	}

	startLoop() {
		this.lastTs = performance.now();
		const tick = (ts) => {
			this.rafId = requestAnimationFrame(tick);
			const dt = ts - this.lastTs;
			this.lastTs = ts;

			this.update(dt);
			this.renderAll();
		};
		this.rafId = requestAnimationFrame(tick);
	}
	
	fillQueue() {
		while (this.queue.length < this.queueSize) {
			this.queue.push(this.rng.next());
		}
	}

	spawnPiece() {
		this.fillQueue();
		const t = this.queue.shift();
		this.fillQueue();

		this.current = new Piece(t);
		this.canHold = true;

		if (t === "I") this.current.x = 3;
		if (t === "O") this.current.x = 3;

		if (!this.canPlace(this.current, this.current.x, this.current.y, this.current.rot)) {
			this.gameOver();
		}

		this.onGround = false;
		this.lockAccumulator = 0;
	}
	
	hold() {
		if (this.state !== GameState.PLAYING) return;
		if (!this.canHold) return;
		if (!this.current) return;

		const curType = this.current.type;
		if (this.holdType === null) {
			this.holdType = curType;
			this.spawnPiece();
		} else {
			const temp = this.holdType;
			this.holdType = curType;
			this.current = new Piece(temp);
			this.current.x = 3;
			this.current.y = 0;
			this.current.rot = 0;

			if (!this.canPlace(this.current, this.current.x, this.current.y, this.current.rot)) {
				this.gameOver();
			}
		}

		this.canHold = false;
		this.onGround = false;
		this.lockAccumulator = 0;
	}

	canPlace(piece, x, y, rot) {
		const m = piece.matrix(rot);
		for (let r = 0; r < 4; r++) {
			for (let c = 0; c < 4; c++) {
				if (m[r][c] === 0) continue;

				const br = y + r;
				const bc = x + c;

				if (bc < 0 || bc >= COLS) return false;
				if (br >= ROWS) return false;

				if (br < 0) continue;

				if (this.board[br][bc] !== null) return false;
			}
		}
		return true;
	}

	tryMove(dx, dy) {
		if (this.state !== GameState.PLAYING) return false;
		if (!this.current) return false;

		const nx = this.current.x + dx;
		const ny = this.current.y + dy;
		if (this.canPlace(this.current, nx, ny, this.current.rot)) {
			this.current.x = nx;
			this.current.y = ny;

			if (this.onGround) this.lockAccumulator = 0;
			return true;
		}
		return false;
	}

	tryRotate(dir) {
		if (this.state !== GameState.PLAYING) return false;
		if (!this.current) return false;

		if (this.current.type === "O") {
			this.current.rot = (this.current.rot + dir + 4) % 4;
			if (this.onGround) this.lockAccumulator = 0;
			return true;
		}

		const from = this.current.rot;
		const to = (from + dir + 4) % 4;
		const key = `${from}>${to}`;

		const kicks = (this.current.type === "I")
			? (KICKS_I[key] || [[0,0]])
			: (KICKS_JLSTZ[key] || [[0,0]]);

		for (const [dx, dy] of kicks) {
			const nx = this.current.x + dx;
			const ny = this.current.y + dy;
			if (this.canPlace(this.current, nx, ny, to)) {
				this.current.x = nx;
				this.current.y = ny;
				this.current.rot = to;
				if (this.onGround) this.lockAccumulator = 0;
				return true;
			}
		}
		return false;
	}

	tryRotate180() {
		const ok1 = this.tryRotate(+1);
		if (!ok1) return false;
		const ok2 = this.tryRotate(+1);
		return ok2;
	}

	hardDrop() {
		if (this.state !== GameState.PLAYING) return;
		if (!this.current) return;

		let dist = 0;
		while (this.tryMove(0, 1)) dist++;

		if (dist > 0) this.score += dist * 2;

		this.lockPiece();
	}

	getGhostY() {
		if (!this.current) return 0;
		let gy = this.current.y;
		while (this.canPlace(this.current, this.current.x, gy + 1, this.current.rot)) {
			gy++;
		}
		return gy;
	}

	lockPiece() {
		if (!this.current) return;

		const m = this.current.matrix();
		for (let r = 0; r < 4; r++) {
			for (let c = 0; c < 4; c++) {
				if (m[r][c] === 0) continue;
				const br = this.current.y + r;
				const bc = this.current.x + c;
				if (br >= 0 && br < ROWS && bc >= 0 && bc < COLS) {
					this.board[br][bc] = this.current.type;
				}
			}
		}

		const rows = this.findFullRows();
		if (rows.length > 0) {
			this.state = GameState.LINE_CLEAR_ANIM;
			this.clearingRows = rows;	//記錄要消的列
			this.clearAnimAcc = 0;
		} else {
			this.spawnPiece();	//如果沒有消行 → 直接出新方塊
		}

		this.onGround = false;
		this.lockAccumulator = 0;

		this.highScore = Math.max(this.highScore, this.score);	//如果這次分數更高 → 更新，否則維持原本最高分
		this.saveHighScore();
		this.updateUI();	//更新畫面上的數字
	}

	findFullRows() {
		const full = [];
		for (let r = 0; r < ROWS; r++) {
			let ok = true;
			for (let c = 0; c < COLS; c++) {
				if (this.board[r][c] === null) {
					ok = false;
					break;
				}
			}
			if (ok) full.push(r);
		}
		return full;
	}

	applyClearRows(rows) {
		const set = new Set(rows);
		const newBoard = [];
		for (let r = 0; r < ROWS; r++) {
			if (!set.has(r)) newBoard.push(this.board[r]);
		}

		const clearedCount = rows.length;
		for (let i = 0; i < clearedCount; i++) {
			newBoard.unshift(new Array(COLS).fill(null));
		}

		this.board = newBoard;

		this.lines += clearedCount;	//每成功消除一行就累加
		this.score += (LINE_SCORE[clearedCount] || 0) * this.level;

		const newLevel = Math.floor(this.lines / 10) + 1;	//每消10行升1個Level
		if (newLevel !== this.level) {
			this.level = newLevel;
			this.gravityMs = gravityMsForLevel(this.level);	//Level 越高，方塊下落越快
		}

		this.highScore = Math.max(this.highScore, this.score);
		this.saveHighScore();
		this.updateUI();
	}

	update(dt) {
		if (this.state === GameState.READY) return;
		if (this.state === GameState.PAUSED || this.state === GameState.GAME_OVER) return;

		if (this.state === GameState.LINE_CLEAR_ANIM) {
			this.clearAnimAcc += dt;
			if (this.clearAnimAcc >= this.clearAnimMs) {
				const rows = this.clearingRows.slice();
				this.clearingRows = [];
				this.applyClearRows(rows);
				this.spawnPiece();
				this.state = GameState.PLAYING;
			}
			return;
		}

		this.input.update(dt);

		const isSoftDrop = this.input.isKeyDown("ArrowDown");
		const g = isSoftDrop ? (this.gravityMs / SOFT_DROP_MULTIPLIER) : this.gravityMs;

		this.dropAccumulator += dt;

		while (this.dropAccumulator >= g) {
			this.dropAccumulator -= g;

			const moved = this.tryMove(0, 1);
			if (moved) {
				this.onGround = false;
				if (isSoftDrop) this.score += 1;
				this.updateUI();
			} else {
				this.onGround = true;
				break;
			}
		}

		if (this.onGround) {
			this.lockAccumulator += dt;
			if (this.lockAccumulator >= LOCK_DELAY_MS) {
				this.lockPiece();
			}
		} else {
			this.lockAccumulator = 0;
		}
	}

	renderAll() {
		this.renderBoard();
		this.renderNext();
		this.renderHold();
	}

	renderBoard() {
		const ctx = this.boardCtx;
		ctx.clearRect(0, 0, this.boardCanvas.width, this.boardCanvas.height);

		this.drawGrid(ctx, COLS, ROWS, TILE, 0, 0);

		for (let r = 0; r < ROWS; r++) {
			for (let c = 0; c < COLS; c++) {
				const t = this.board[r][c];
				if (t) {
					this.drawCell(ctx, c, r, TILE, COLORS[t], 1);
				}
			}
		}

		if (this.state === GameState.LINE_CLEAR_ANIM) {
			const p = this.clearAnimAcc / this.clearAnimMs;
			const blink = Math.floor(p * 8) % 2 === 0;
			if (blink) {
				for (const r of this.clearingRows) {
					if (r < 0 || r >= ROWS) continue;
					for (let c = 0; c < COLS; c++) {
						this.drawCell(ctx, c, r, TILE, "rgba(255,255,255,0.35)", 0);
					}
				}
			}
		}

		if (this.current && this.state !== GameState.GAME_OVER) {
			const gy = this.getGhostY();
			this.drawPiece(ctx, this.current, this.current.x, gy, this.current.rot, COLORS.GHOST, true);
			this.drawPiece(ctx, this.current, this.current.x, this.current.y, this.current.rot, COLORS[this.current.type], false);
		}
	}
	
	
	renderNext() {
		const ctx = this.nextCtx;
		ctx.clearRect(0, 0, this.nextCanvas.width, this.nextCanvas.height);

		const padding = 10;
		const blockSize = MINI_TILE;
		const startY = 10;
		const gapY = 70;

		for (let i = 0; i < this.queueSize; i++) {
			const type = this.queue[i];
			if (!type) continue;
			const x = padding;
			const y = startY + i * gapY;
			this.drawMiniPiece(ctx, type, x, y, blockSize);
		}
	}

	renderHold() {
		const ctx = this.holdCtx;
		ctx.clearRect(0, 0, this.holdCanvas.width, this.holdCanvas.height);

		if (!this.holdType) return;

		const padding = 10;
		this.drawMiniPiece(ctx, this.holdType, padding, padding, MINI_TILE);
	}



	drawGrid(ctx, cols, rows, tile, offX, offY) {
		ctx.save();
		ctx.strokeStyle = COLORS.GRID;
		ctx.lineWidth = 1;

		for (let c = 0; c <= cols; c++) {
			const x = offX + c * tile;
			ctx.beginPath();
			ctx.moveTo(x, offY);
			ctx.lineTo(x, offY + rows * tile);
			ctx.stroke();
		}

		for (let r = 0; r <= rows; r++) {
			const y = offY + r * tile;
			ctx.beginPath();
			ctx.moveTo(offX, y);
			ctx.lineTo(offX + cols * tile, y);
			ctx.stroke();
		}

		ctx.restore();
	}

	drawCell(ctx, x, y, tile, color, inset = 1) {
	const px = x * tile;
	const py = y * tile;

	const inner = 2; // 固定內縮，給立體邊空間
	const size = tile - inner * 2;

	// 主體
	ctx.fillStyle = color;
	ctx.fillRect(px + inner, py + inner, size, size);

	// 左 / 上亮邊
	ctx.strokeStyle = "rgba(255,255,255,0.4)";
	ctx.lineWidth = 2;
	ctx.beginPath();
	ctx.moveTo(px + inner, py + inner + size);
	ctx.lineTo(px + inner, py + inner);
	ctx.lineTo(px + inner + size, py + inner);
	ctx.stroke();

	// 右 / 下暗邊
	ctx.strokeStyle = "rgba(0,0,0,0.4)";
	ctx.beginPath();
	ctx.moveTo(px + inner + size, py + inner);
	ctx.lineTo(px + inner + size, py + inner + size);
	ctx.lineTo(px + inner, py + inner + size);
	ctx.stroke();

	// Ghost 額外淡化
	if (inset > 1) {
		ctx.globalAlpha = 0.35;
		ctx.strokeStyle = "rgba(255,255,255,0.3)";
		ctx.strokeRect(px + inner + 1, py + inner + 1, size - 2, size - 2);
		ctx.globalAlpha = 1;
	}
}


	drawPiece(ctx, piece, px, py, rot, color, isGhost) {
		const m = piece.matrix(rot);
		for (let r = 0; r < 4; r++) {
			for (let c = 0; c < 4; c++) {
				if (m[r][c] === 0) continue;
				const x = px + c;
				const y = py + r;
				this.drawCell(ctx, x, y, TILE, color, isGhost ? 4 : 1);
			}
		}
	}

	drawMiniPiece(ctx, type, x, y, tile) {
		const m = SHAPES[type][0];
		const bounds = this.getMatrixBounds(m);
		const bw = bounds.maxC - bounds.minC + 1;
		const bh = bounds.maxR - bounds.minR + 1;

		const canvasW = 160;
		const offX = x + Math.floor((canvasW / 2 - (bw * tile) / 2));
		const offY = y + Math.floor((bh * tile) / 2);

		for (let r = 0; r < 4; r++) {
			for (let c = 0; c < 4; c++) {
				if (m[r][c] === 0) continue;
				const px = offX + (c - bounds.minC) * tile;
				const py = offY + (r - bounds.minR) * tile;

				this.drawCell(ctx, px / tile, py / tile, tile, COLORS[type], 2);
			}
		}
	}

	getMatrixBounds(m) {
		let minR = 99, minC = 99, maxR = -1, maxC = -1;
		for (let r = 0; r < 4; r++) {
			for (let c = 0; c < 4; c++) {
				if (m[r][c] === 0) continue;
				minR = Math.min(minR, r);
				minC = Math.min(minC, c);
				maxR = Math.max(maxR, r);
				maxC = Math.max(maxC, c);
			}
		}
		if (maxR === -1) return { minR:0, minC:0, maxR:0, maxC:0 };
		return { minR, minC, maxR, maxC };
	}

	updateUI() {
		this.scoreEl.textContent = String(this.score);
		this.linesEl.textContent = String(this.lines);
		this.levelEl.textContent = String(this.level);
		this.highEl.textContent = String(this.highScore);
	}
}

class InputManager {
	constructor(game) {
		this.game = game;
		this.down = new Map();

		this.leftHeldMs = 0;
		this.rightHeldMs = 0;

		window.addEventListener("keydown", (e) => this.onKeyDown(e));
		window.addEventListener("keyup", (e) => this.onKeyUp(e));
	}

	isKeyDown(key) {
		return this.down.get(key) === true;
	}

	onKeyDown(e) {
		const key = e.key;

		if (["ArrowLeft","ArrowRight","ArrowDown","ArrowUp"," "].includes(key)) {
			e.preventDefault();
		}

		if (this.down.get(key) === true) return;
		this.down.set(key, true);

		this.handleImmediatePress(key);
	}

	onKeyUp(e) {
		const key = e.key;
		this.down.set(key, false);

		if (key === "ArrowLeft") this.leftHeldMs = 0;
		if (key === "ArrowRight") this.rightHeldMs = 0;
	}

	handleImmediatePress(key) {
		const g = this.game;
		
		if (key === "Enter") {
			g.startGame();
			return;
		}

		if (g.state !== GameState.PLAYING) return;

		switch (key) {
			case "ArrowLeft":
				g.tryMove(-1, 0);
				break;
			case "ArrowRight":
				g.tryMove(1, 0);
				break;
			case "ArrowUp":
			case "x":
			case "X":
				g.tryRotate(+1);
				break;
			case "z":
			case "Z":
				g.tryRotate(-1);
				break;
			case "a":
			case "A":
				g.tryRotate180();
				break;
			case "c":
			case "C":
				g.hold();
				break;
			case " ":
				g.hardDrop();
				break;
			default:
				break;
		}
	}

	update(dt) {
		if (this.state === GameState.READY) return;
		if (this.game.state !== GameState.PLAYING) return;

		const left = this.isKeyDown("ArrowLeft");
		const right = this.isKeyDown("ArrowRight");

		if (left && right) {
			this.leftHeldMs += dt;
			this.rightHeldMs += dt;
			return;
		}

		if (left) {
			this.leftHeldMs += dt;
			if (this.leftHeldMs >= DAS_MS) {
				while (this.leftHeldMs >= DAS_MS + ARR_MS) {
					this.leftHeldMs -= ARR_MS;
					this.game.tryMove(-1, 0);
				}
			}
		} else {
			this.leftHeldMs = 0;
		}

		if (right) {
			this.rightHeldMs += dt;
			if (this.rightHeldMs >= DAS_MS) {
				while (this.rightHeldMs >= DAS_MS + ARR_MS) {
					this.rightHeldMs -= ARR_MS;
					this.game.tryMove(1, 0);
				}
			}
		} else {
			this.rightHeldMs = 0;
		}
	}
}

window.addEventListener("load", () => {
	const game = new TetrisGame();
	window.__tetris = game;
});
