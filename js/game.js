// parametri igre
const ROWS = 5;
const COLS = 10;
const BALL_SPEED = 5;
const MAX_SPEED = 9;
const BALL_SIZE = 10;
const BRICK_W = 60;
const BRICK_H = 20;
const GAP_X = 30;
const GAP_Y = 15;
const PADDLE_W = 110;
const PADDLE_H = 14;
const PADDLE_SPEED = 8;
const COLORS = ['rgb(153,51,0)', 'rgb(255,0,0)', 'rgb(255,153,204)', 'rgb(0,255,0)', 'rgb(255,255,153)'];

// canvas i kontekst za crtanje
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = canvas.width;
const H = canvas.height;

// stanje igre
let state = 'start';
let bricks, paddle, ball, score;
let best = Number(localStorage.getItem('best')) || 0;
const keys = {};

// nova igra, stvara cigle, palicu i lopticu
function start() {
    bricks = [];
    const left = (W - (COLS * BRICK_W + (COLS - 1) * GAP_X)) / 2;
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            bricks.push({ x: left + c * (BRICK_W + GAP_X), y: 70 + r * (BRICK_H + GAP_Y), w: BRICK_W, h: BRICK_H, color: COLORS[r] });
        }
    }
    paddle = { x: (W - PADDLE_W) / 2, y: H - 40, w: PADDLE_W, h: PADDLE_H };

    // loptica krece s palice lijevo ili desno gore pod 45 stupnjeva
    const v = BALL_SPEED / Math.SQRT2;
    const dir = Math.random() < 0.5 ? -1 : 1;
    ball = { x: paddle.x + PADDLE_W / 2 - BALL_SIZE / 2, y: paddle.y - BALL_SIZE, w: BALL_SIZE, h: BALL_SIZE, dx: dir * v, dy: -v, speed: BALL_SPEED };

    score = 0;
    state = 'play';
}

// provjerava dodiruju li se dva pravokutnika
function hit(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

// pomice objekte i provjerava kolizije
function update() {
    // pomicanje palice
    if (keys.ArrowLeft) paddle.x -= PADDLE_SPEED;
    if (keys.ArrowRight) paddle.x += PADDLE_SPEED;
    paddle.x = Math.max(0, Math.min(W - paddle.w, paddle.x));

    // pomicanje loptice
    ball.x += ball.dx;
    ball.y += ball.dy;

    // lijevi, desni i gornji rub
    if (ball.x < 0 || ball.x + BALL_SIZE > W) {
        ball.dx = -ball.dx;
        ball.x = Math.max(0, Math.min(W - BALL_SIZE, ball.x));
    }
    if (ball.y < 0) {
        ball.dy = -ball.dy;
        ball.y = 0;
    }

    // donji rub, kraj igre
    if (ball.y > H) {
        state = 'over';
        return;
    }

    // palica, loptica se odbija prema gore
    if (ball.dy > 0 && hit(ball, paddle)) {
        ball.dy = -ball.dy;
        ball.y = paddle.y - BALL_SIZE;
    }

    // cigle
    for (const b of bricks) {
        if (!hit(ball, b)) continue;

        // koliko je loptica usla u ciglu po x i po y
        const ox = Math.min(ball.x + BALL_SIZE - b.x, b.x + b.w - ball.x);
        const oy = Math.min(ball.y + BALL_SIZE - b.y, b.y + b.h - ball.y);

        if (Math.abs(ox - oy) < 2) {
            // udarac u kut, loptica se odbija natrag i ubrzava
            const s = Math.min(ball.speed * 1.1, MAX_SPEED);
            ball.dx = -ball.dx * s / ball.speed;
            ball.dy = -ball.dy * s / ball.speed;
            ball.speed = s;
        } else if (ox < oy) {
            ball.dx = -ball.dx;
        } else {
            ball.dy = -ball.dy;
        }

        // cigla nestaje, bod se dodaje i sprema najbolji rezultat
        bricks.splice(bricks.indexOf(b), 1);
        score++;
        if (score > best) {
            best = score;
            localStorage.setItem('best', best);
        }
        if (bricks.length === 0) state = 'win';
        break;
    }
}

// crta pravokutnik sa sjencanim rubom
function box(o, color) {
    ctx.shadowColor = 'gray';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetX = 3;
    ctx.shadowOffsetY = 3;
    ctx.fillStyle = color;
    ctx.fillRect(o.x, o.y, o.w, o.h);
    ctx.shadowColor = 'transparent';
}

// ispisuje tekst vodoravno centriran
function text(t, font, color, y) {
    ctx.font = font + ' Helvetica, Verdana';
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.fillText(t, W / 2, y);
}

// crta cijeli ekran
function draw() {
    ctx.fillStyle = 'black';
    ctx.fillRect(0, 0, W, H);

    // pocetni ekran
    if (state === 'start') {
        ctx.textBaseline = 'middle';
        text('BREAKOUT', 'bold 36px', 'white', H / 2);
        ctx.textBaseline = 'top';
        text('Press SPACE to begin', 'italic bold 18px', 'white', H / 2 + 18 + 10);
        return;
    }

    // cigle, palica i loptica
    bricks.forEach(b => box(b, b.color));
    box(paddle, 'lightgray');
    if (state !== 'over') box(ball, 'white');

    // bodovi gore lijevo i najbolji rezultat gore desno
    ctx.font = 'bold 18px Helvetica, Verdana';
    ctx.fillStyle = 'white';
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.fillText(score, 20, 20);
    ctx.textAlign = 'right';
    ctx.fillText(best, W - 100, 20);

    // zavrsna poruka
    ctx.textBaseline = 'middle';
    if (state === 'over') text('GAME OVER', 'bold 40px', 'yellow', H / 2);
    if (state === 'win') text('YOU WIN!', 'bold 40px', 'yellow', H / 2);
}

// glavna petlja, poziva se za svaki frame
function loop() {
    if (state === 'play') update();
    draw();
    requestAnimationFrame(loop);
}

// tipkovnica, space pokrece igru, strelice pomicu palicu
document.addEventListener('keydown', e => {
    if (e.code === 'Space' || e.key.startsWith('Arrow')) e.preventDefault();
    if (e.code === 'Space' && state !== 'play') start();
    keys[e.key] = true;
});
document.addEventListener('keyup', e => keys[e.key] = false);

// pokretanje petlje
loop();
