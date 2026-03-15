(() => {
"use strict";

const W = 480, H = 800;


const CFG = {
    BASE_SPEED:   160,
    MAX_SPEED:    520,
    PLAYER_W:     34,
    PLAYER_H:     50,
    ROAD_W:       200,
    SIDEWALK_W:   22,
    LANE_COUNT:   3,
    PLAYER_LIVES: 3,
    INV_TIME:     2.0,
    STEER_SPEED:  280,
};


const ROAD_PRESETS = [
    { name:"Narrow Lane", road:"#2f2f2f", side:"#464646", widthMul:0.86, curveAmp:10, rain:0.05, fog:0.02, night:0.10, trafficMul:0.8, speedCap:420 },
    { name:"Flyover", road:"#34363a", side:"#4a4d52", widthMul:1.04, curveAmp:7, rain:0.12, fog:0.04, night:0.20, trafficMul:0.95, speedCap:500 },
    { name:"Market Road", road:"#2d2a28", side:"#4a3c33", widthMul:0.95, curveAmp:15, rain:0.20, fog:0.06, night:0.18, trafficMul:1.15, speedCap:450 },
    { name:"Construction Area", road:"#2a2623", side:"#3e352f", widthMul:0.90, curveAmp:16, rain:0.30, fog:0.10, night:0.22, trafficMul:1.25, speedCap:420 },
    { name:"Metro Diversion", road:"#2b2c30", side:"#404248", widthMul:0.92, curveAmp:18, rain:0.26, fog:0.10, night:0.24, trafficMul:1.30, speedCap:430 },
    { name:"Signal Corridor", road:"#2c2c2c", side:"#3d3d3d", widthMul:0.98, curveAmp:12, rain:0.18, fog:0.08, night:0.25, trafficMul:1.20, speedCap:440 },
];

const CITY_MODES = [
    { name:"Morning Rush", trafficMul:1.15, rainMul:0.0, fogMul:0.02, night:0.0 },
    { name:"Afternoon School", trafficMul:1.05, rainMul:0.0, fogMul:0.0, night:0.0 },
    { name:"Night Freight", trafficMul:1.25, rainMul:0.03, fogMul:0.07, night:0.75 },
    { name:"Rainy Surge", trafficMul:1.10, rainMul:0.35, fogMul:0.08, night:0.25 },
];


const OBS_DEF = {
    car:        { w:30, h:46, spd:0.30, colors:["#e74c3c","#3498db","#2ecc71","#9b59b6","#e67e22","#1abc9c"] },
    bus:        { w:34, h:70, spd:0.18, colors:["#c0392b","#d35400","#8e44ad"] },
    truck:      { w:32, h:58, spd:0.14, colors:["#7f8c8d","#2c3e50","#34495e"] },
    motorcycle: { w:12, h:28, spd:0.50, colors:["#e74c3c","#2c3e50","#e67e22"] },
    delivery:   { w:14, h:30, spd:0.55, colors:["#f39c12","#e74c3c","#3498db"], mv:"wander" },
    auto:       { w:28, h:42, spd:0.32, colors:["#FFD700"] },
    dog:        { w:14, h:14, spd:0.10, colors:["#8B4513","#A0522D"], mv:"wander" },
    cow:        { w:28, h:36, spd:0.04, colors:["#D2B48C","#F5F5DC"], mv:"slow" },
    barricade:  { w:44, h:14, spd:0,    colors:["#ff6600"], isStatic:true },
    fruitcart:  { w:30, h:18, spd:0,    colors:["#c97d34"], isStatic:true },
    signal:     { w:16, h:28, spd:0,    colors:["#444"], isStatic:true },
    pedestrian: { w:10, h:10, spd:0.10, colors:["#ecf0f1","#bdc3c7","#dfe6e9"], mv:"cross" },
};

const OBS_UNLOCK = [
    { d:0,    types:["car","auto"] },
    { d:300,  types:["auto"] },
    { d:600,  types:["motorcycle","pedestrian"] },
    { d:900,  types:["dog","delivery"] },
    { d:1300, types:["bus"] },
    { d:1900, types:["truck","cow","signal"] },
    { d:2600, types:["barricade","fruitcart"] },
];


const COL_DEF = [
    { id:"chai",    name:"Chai",     pts:50,  color:"#D2691E", sz:14 },
    { id:"vadapav", name:"Vada Pav", pts:75,  color:"#FF8C00", sz:14 },
    { id:"coin",    name:"Coin",     pts:25,  color:"#FFD700", sz:11 },
    { id:"samosa",  name:"Samosa",   pts:100, color:"#DAA520", sz:13 },
    { id:"fuel",    name:"Fuel Can", pts:45,  color:"#00d0a8", sz:13 },
    { id:"snack",   name:"Snack",    pts:35,  color:"#f7b267", sz:12 },
];


const ABL_DEF = [
    { id:"turbo",  name:"Turbo Boost",      icon:"⚡", dist:0,    cd:10, dur:2.2 },
    { id:"brake",  name:"Instant Brake",    icon:"🛑", dist:220,  cd:8,  dur:0.6 },
    { id:"drift",  name:"Drift Turn",       icon:"🌀", dist:650,  cd:9,  dur:1.8 },
    { id:"squeeze",name:"Narrow Gap",       icon:"🚗", dist:1100, cd:12, dur:2.4 },
    { id:"radar",  name:"Obstacle Radar",   icon:"📡", dist:1650, cd:14, dur:3.2 },
    { id:"shield", name:"Protective Shield",icon:"🛡", dist:2300, cd:16, dur:4.0 },
];


const lerp   = (a,b,t) => a+(b-a)*t;
const clamp  = (v,lo,hi) => Math.max(lo,Math.min(hi,v));
const rand   = (lo,hi) => lo+Math.random()*(hi-lo);
const randI  = (lo,hi) => Math.floor(rand(lo,hi+1));
const pick   = a => a[randI(0,a.length-1)];
const aabb   = (a,b) => a.x<b.x+b.w && a.x+a.w>b.x && a.y<b.y+b.h && a.y+a.h>b.y;

function hashInt(n) {
    n = ((n >> 16) ^ n) * 0x45d9f3b | 0;
    n = ((n >> 16) ^ n) * 0x45d9f3b | 0;
    return (n >> 16) ^ n;
}

function lerpColor(c1, c2, t) {
    const p = s => parseInt(s, 16);
    const r1=p(c1.slice(1,3)),g1=p(c1.slice(3,5)),b1=p(c1.slice(5,7));
    const r2=p(c2.slice(1,3)),g2=p(c2.slice(3,5)),b2=p(c2.slice(5,7));
    const h = v => Math.round(v).toString(16).padStart(2,"0");
    return "#"+h(lerp(r1,r2,t))+h(lerp(g1,g2,t))+h(lerp(b1,b2,t));
}

function fillRoundRect(ctx,x,y,w,h,r) {
    ctx.beginPath();
    ctx.moveTo(x+r,y);
    ctx.arcTo(x+w,y,x+w,y+h,r);
    ctx.arcTo(x+w,y+h,x,y+h,r);
    ctx.arcTo(x,y+h,x,y,r);
    ctx.arcTo(x,y,x+w,y,r);
    ctx.closePath();
    ctx.fill();
}


class Input {
    constructor(canvas) {
        this.keys = {};
        this.touchL = false;
        this.touchR = false;
        this._canvas = canvas;

        window.addEventListener("keydown", e => {
            this.keys[e.key.toLowerCase()] = true;
            if(["arrowleft","arrowright","arrowup","arrowdown"," ","tab"].includes(e.key.toLowerCase()))
                e.preventDefault();
        });
        window.addEventListener("keyup", e => { this.keys[e.key.toLowerCase()] = false; });

        canvas.addEventListener("touchstart", e => this._touch(e,true), {passive:false});
        canvas.addEventListener("touchend",   e => this._touch(e,false), {passive:false});
        canvas.addEventListener("touchcancel", e => { this.touchL=false; this.touchR=false; }, {passive:false});
        canvas.addEventListener("touchmove",  e => e.preventDefault(), {passive:false});
    }

    _touch(e, down) {
        e.preventDefault();
        const r = this._canvas.getBoundingClientRect();
        this.touchL = false; this.touchR = false;
        for (const t of e.touches) {
            const x = (t.clientX - r.left) / r.width;
            if (x < 0.5) this.touchL = true; else this.touchR = true;
        }
    }

    left()  { return this.keys["arrowleft"]  || this.keys["a"] || this.touchL; }
    right() { return this.keys["arrowright"] || this.keys["d"] || this.touchR; }
    up()    { return this.keys["arrowup"]    || this.keys["w"]; }
    down()  { return this.keys["arrowdown"]  || this.keys["s"]; }
    space() { return this.keys[" "]; }
    key(k)  { return !!this.keys[k.toLowerCase()]; }
    consume(k) { const v = this.keys[k.toLowerCase()]; this.keys[k.toLowerCase()]=false; return v; }
}


class SFX {
    constructor() { this.ctx = null; this.on = true; }

    init() {
        try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); }
        catch(_) { this.on = false; }
    }

    _tone(freq, dur, type, vol) {
        if (!this.ctx || !this.on) return;
        if (this.ctx.state === "suspended") this.ctx.resume();
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = type; o.frequency.value = freq;
        g.gain.setValueAtTime(vol, this.ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + dur);
        o.connect(g); g.connect(this.ctx.destination);
        o.start(); o.stop(this.ctx.currentTime + dur);
    }

    collect()  { this._tone(880,0.12,"sine",0.18); setTimeout(()=>this._tone(1100,0.1,"sine",0.12),70); }
    crash()    { this._tone(90,0.25,"sawtooth",0.25); this._tone(60,0.3,"square",0.15); }
    horn()     { this._tone(440,0.4,"square",0.15); this._tone(554,0.35,"square",0.10); }
    unlock()   { this._tone(523,0.1,"sine",0.15); setTimeout(()=>this._tone(659,0.1,"sine",0.12),90); setTimeout(()=>this._tone(784,0.18,"sine",0.12),180); }
    dash()     { this._tone(300,0.15,"triangle",0.12); }
}


class Particle {
    constructor(x,y,vx,vy,life,sz,color) {
        this.x=x; this.y=y; this.vx=vx; this.vy=vy;
        this.life=life; this.max=life; this.sz=sz; this.color=color;
    }
    update(dt) { this.x+=this.vx*dt; this.y+=this.vy*dt; this.life-=dt; }
    get alpha() { return clamp(this.life/this.max,0,1); }
    get alive() { return this.life>0; }
}

class Particles {
    constructor() { this.list = []; }

    emit(x,y,count,cfg) {
        for(let i=0;i<count;i++) {
            this.list.push(new Particle(
                x+(Math.random()-0.5)*(cfg.spread||10),
                y+(Math.random()-0.5)*(cfg.spread||10),
                (Math.random()-0.5)*(cfg.sx||50),
                (Math.random()-0.5)*(cfg.sy||50)+(cfg.by||0),
                cfg.life||0.8,
                cfg.sz||3,
                cfg.color||"#fff"
            ));
        }
    }

    update(dt) { for(let i=this.list.length-1;i>=0;i--) { this.list[i].update(dt); if(!this.list[i].alive) this.list.splice(i,1); } }

    render(ctx) {
        for(const p of this.list) {
            ctx.globalAlpha = p.alpha;
            ctx.fillStyle = p.color;
            ctx.fillRect(p.x-p.sz/2, p.y-p.sz/2, p.sz, p.sz);
        }
        ctx.globalAlpha = 1;
    }
}


class Popups {
    constructor() { this.list = []; }
    add(x,y,text,color) { this.list.push({x,y,text,color,life:1.0,vy:-55}); }
    update(dt) {
        for(let i=this.list.length-1;i>=0;i--) {
            const p=this.list[i]; p.y+=p.vy*dt; p.life-=dt;
            if(p.life<=0) this.list.splice(i,1);
        }
    }
    render(ctx) {
        ctx.font = "bold 16px Rajdhani, sans-serif";
        ctx.textAlign = "center";
        for(const p of this.list) {
            ctx.globalAlpha = clamp(p.life,0,1);
            ctx.fillStyle = p.color;
            ctx.fillText(p.text, p.x, p.y);
        }
        ctx.globalAlpha = 1;
    }
}


class Road {
    constructor(G) { this.G = G; }

    getWidth() {
        const seg = this.G.currentRoadSegment || ROAD_PRESETS[0];
        const base = CFG.ROAD_W * (seg.widthMul || 1);
        const phase = (seg.seed || 0) + this.G.dist * 0.0004;
        const wave = Math.sin(phase) * (seg.curveAmp || 12);
        return clamp(base + wave, 155, 250);
    }
    left()  { return (W - this.getWidth()) / 2; }
    right() { return (W + this.getWidth()) / 2; }
    laneW() { return this.getWidth() / CFG.LANE_COUNT; }
    laneX(i){ return this.left() + this.laneW() * (i + 0.5); }

    render(ctx) {
        const l = this.left(), r = this.right(), rw = this.getWidth();
        const seg = this.G.currentRoadSegment || ROAD_PRESETS[0];
        const nxt = this.G.nextRoadSegment || seg;
        const blend = this.G.roadBlend || 0;
        const roadCol = lerpColor(seg.road, nxt.road, blend);
        const sideCol = lerpColor(seg.side, nxt.side, blend);

        ctx.fillStyle = sideCol;
        ctx.fillRect(l - CFG.SIDEWALK_W, 0, CFG.SIDEWALK_W, H);
        ctx.fillRect(r, 0, CFG.SIDEWALK_W, H);

        ctx.fillStyle = roadCol;
        ctx.fillRect(l, 0, rw, H);

        ctx.fillStyle = "#444";
        ctx.fillRect(l-1, 0, 2, H);
        ctx.fillRect(r-1, 0, 2, H);

        const dash = 28, gap = 18, total = dash + gap;
        const off = this.G.dist % total;
        ctx.fillStyle = "rgba(255,255,255,0.35)";
        for(let lane=1; lane<CFG.LANE_COUNT; lane++) {
            const x = l + lane * this.laneW();
            for(let y = -dash + off; y < H + dash; y += total)
                ctx.fillRect(x-1, y, 2, dash);
        }
    }
}


class Buildings {
    constructor(G) {
        this.G = G;
        this.leftB = [];
        this.rightB = [];
        this._seed = Math.random()*99999|0;
        this._id = 0;
        for(let y=-200; y<H+200;) {
            const h = rand(45,130);
            this.leftB.push(this._make(y,h));
            this.rightB.push(this._make(y,h));
            y += h + rand(4,14);
        }
    }

    _make(y,h) {
        const id = this._id++;
        const hash = Math.abs(hashInt(id * 7919 + this._seed));
        const dark = ["#2c1810","#1a2a3a","#2a1a2a","#1c2820","#3a2a1a","#1a1a2e","#2a1a1a","#1a2a20"];
        return {
            y, h, id, hash,
            w: 38 + (hash % 50),
            color: dark[hash % dark.length],
            winCols: 2 + (hash % 4),
            winRows: 1 + ((hash >> 4) % 5),
            hasSign: (hash % 5) < 2,
            signColor: ["#ff3366","#33ff99","#ffcc00","#ff6600","#00ccff","#ff44cc","#44ffaa"][(hash>>8)%7],
        };
    }

    update(dt) {
        const dy = this.G.speed * dt;
        const move = arr => {
            for(const b of arr) b.y += dy;
            for(let i=0;i<arr.length;i++) {
                if(arr[i].y > H+120) {
                    const h = rand(45,130);
                    arr[i] = this._make(-rand(50,200), h);
                }
            }
        };
        move(this.leftB);
        move(this.rightB);
    }

    render(ctx) {
        const rl = this.G.road.left() - CFG.SIDEWALK_W;
        const rr = this.G.road.right() + CFG.SIDEWALK_W;
        for(const b of this.leftB) this._draw(ctx, rl - b.w, b);
        for(const b of this.rightB) this._draw(ctx, rr, b);
    }

    _draw(ctx, x, b) {
        ctx.fillStyle = b.color;
        ctx.fillRect(x, b.y, b.w, b.h);

        const ww=5, wh=6;
        const padX = (b.w - b.winCols*ww) / (b.winCols+1);
        const padY = (b.h - b.winRows*wh) / (b.winRows+1);
        if(padX < 2 || padY < 2) return;

        for(let r=0;r<b.winRows;r++) {
            for(let c=0;c<b.winCols;c++) {
                const wx = x + padX + c*(ww+padX);
                const wy = b.y + padY + r*(wh+padY);
                const lit = ((b.hash + r*7 + c*13) % 10) < 6;
                ctx.fillStyle = lit ? "rgba(255,230,150,0.75)" : "rgba(30,30,50,0.5)";
                ctx.fillRect(wx, wy, ww, wh);
            }
        }

        if(b.hasSign) {
            ctx.fillStyle = b.signColor;
            ctx.fillRect(x+2, b.y+b.h-9, b.w-4, 7);
            ctx.save();
            ctx.shadowColor = b.signColor;
            ctx.shadowBlur = 10;
            ctx.fillRect(x+2, b.y+b.h-9, b.w-4, 7);
            ctx.restore();
        }
    }
}


class Lamps {
    constructor(G) {
        this.G = G;
        this.list = [];
        for(let y=-100;y<H+200;y+=rand(90,160)) this.list.push({y});
    }
    update(dt) {
        const dy = this.G.speed * dt;
        for(const l of this.list) l.y += dy;
        for(let i=0;i<this.list.length;i++) {
            if(this.list[i].y > H+80) this.list[i].y = -rand(60,140);
        }
    }
    render(ctx) {
        const rl = this.G.road.left() - CFG.SIDEWALK_W/2;
        const rr = this.G.road.right() + CFG.SIDEWALK_W/2;
        for(const l of this.list) {
            this._drawLamp(ctx, rl, l.y);
            this._drawLamp(ctx, rr, l.y);
        }
    }
    _drawLamp(ctx, x, y) {
        ctx.fillStyle = "#555";
        ctx.fillRect(x-1, y, 2, 12);
        ctx.save();
        ctx.fillStyle = "#FFE4B5";
        ctx.shadowColor = "#FFE4B5";
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI*2);
        ctx.fill();
        ctx.restore();
        const g = ctx.createRadialGradient(x, y, 0, x, y, 35);
        g.addColorStop(0, "rgba(255,228,181,0.12)");
        g.addColorStop(1, "rgba(255,228,181,0)");
        ctx.fillStyle = g;
        ctx.fillRect(x-35, y-35, 70, 70);
    }
}


class Player {
    constructor(G) {
        this.G = G;
        this.w = CFG.PLAYER_W;
        this.h = CFG.PLAYER_H;
        this.x = W/2;
        this.y = H - 110;
        this.lives = CFG.PLAYER_LIVES;
        this.maxLives = CFG.PLAYER_LIVES;
        this.inv = false;
        this.invTimer = 0;
        this.tilt = 0;
        this.exhaustTimer = 0;
    }

    update(dt) {
        let steer = 0;
        if(this.G.input.left())  steer = -1;
        if(this.G.input.right()) steer =  1;

        const rainGrip = 1 - this.G.weather.rain * 0.28;
        const driftBoost = this.G.abilities.effects["drift"] > 0 ? 1.35 : 1;
        const steerSpeed = CFG.STEER_SPEED * rainGrip * driftBoost;
        this.x += steer * steerSpeed * dt;

        if(this.G.weather.rain > 0.45 && Math.abs(steer) > 0) {
            this.x += Math.sin(this.G.dist * 0.03) * this.G.weather.rain * 0.55;
        }

        if(this.G.input.down()) {
            this.G.speed = Math.max(CFG.BASE_SPEED * 0.55, this.G.speed - 260 * dt);
        }

        const pad = this.w/2 + 4;
        this.x = clamp(this.x, this.G.road.left()+pad, this.G.road.right()-pad);

        this.tilt = lerp(this.tilt, steer * 0.22, dt * 10);

        if(this.inv) {
            this.invTimer -= dt;
            if(this.invTimer <= 0) this.inv = false;
        }

        this.exhaustTimer -= dt;
        if(this.exhaustTimer <= 0) {
            this.exhaustTimer = 0.08;
            this.G.particles.emit(this.x, this.y + this.h/2 + 2, 1, {
                sx:15, sy:10, by:40, life:0.4, sz:2, color:"rgba(100,100,100,0.6)", spread:4,
            });
        }
    }

    hit() {
        if(this.inv) return false;
        this.lives--;
        this.inv = true;
        this.invTimer = CFG.INV_TIME;
        this.G.audio.crash();
        this.G.shake = 1;
        return true;
    }

    setInvincible(dur) {
        this.inv = true;
        this.invTimer = Math.max(this.invTimer, dur);
    }

    dash(dir) {
        this.x += dir * 70;
        const pad = this.w/2 + 4;
        this.x = clamp(this.x, this.G.road.left()+pad, this.G.road.right()-pad);
        this.G.audio.dash();
    }

    render(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.tilt);

        if(this.inv && (Math.floor(Date.now()/80)%2===0)) ctx.globalAlpha = 0.35;

        const bw=this.w, bh=this.h;

        
        ctx.fillStyle = "rgba(0,0,0,0.4)";
        ctx.beginPath();
        ctx.ellipse(3, 4, bw/2+4, bh/2+4, 0, 0, Math.PI*2);
        ctx.fill();

        
        ctx.fillStyle = "#111";
        fillRoundRect(ctx, -bw/2-5, 8, 8, 16, 3);
        fillRoundRect(ctx, bw/2-3, 8, 8, 16, 3);
        
        fillRoundRect(ctx, -3, -bh/2-2, 6, 12, 2);

        
        ctx.fillStyle = "#222";
        fillRoundRect(ctx, -bw/2, -bh/2+4, bw, bh-4, 4);

        
        ctx.fillStyle = "#111";
        fillRoundRect(ctx, -bw/2+2, -2, bw-4, bh/2+2, 3);

        ctx.fillStyle = "#FFD700";
        ctx.beginPath();
        ctx.moveTo(-bw/2+2, 0);
        ctx.lineTo(-bw/2+6, -bh/2+4);
        ctx.quadraticCurveTo(0, -bh/2-2, bw/2-6, -bh/2+4);
        ctx.lineTo(bw/2-2, 0);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "#B8860B";
        ctx.lineWidth = 1;
        ctx.stroke();

        
        ctx.fillStyle = "#2E8B57";
        ctx.beginPath();
        ctx.moveTo(-bw/2+4, bh/2-2);
        ctx.lineTo(-bw/2+2, 2);
        ctx.lineTo(-bw/2+8, -bh/2+10);
        ctx.quadraticCurveTo(0, -bh/2+6, bw/2-8, -bh/2+10);
        ctx.lineTo(bw/2-2, 2);
        ctx.lineTo(bw/2-4, bh/2-2);
        ctx.closePath();
        ctx.fill();
        
        ctx.strokeStyle = "#1e6b3a";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-bw/4, bh/2-2); ctx.lineTo(-bw/4+2, -bh/2+9);
        ctx.moveTo(bw/4, bh/2-2); ctx.lineTo(bw/4-2, -bh/2+9);
        ctx.stroke();

        
        ctx.fillStyle = "#87CEFA";
        ctx.beginPath();
        ctx.moveTo(-bw/2+10, -bh/2+8);
        ctx.quadraticCurveTo(0, -bh/2+4, bw/2-10, -bh/2+8);
        ctx.lineTo(bw/2-5, -2);
        ctx.lineTo(-bw/2+5, -2);
        ctx.closePath();
        ctx.fill();
        
        
        ctx.fillStyle = "rgba(255,255,255,0.4)";
        ctx.beginPath();
        ctx.moveTo(-bw/2+11, -bh/2+9);
        ctx.lineTo(0, -bh/2+6);
        ctx.lineTo(-2, -3);
        ctx.lineTo(-bw/2+6, -3);
        ctx.closePath();
        ctx.fill();

        
        ctx.fillStyle = "#FFFACD";
        ctx.beginPath(); ctx.arc(0, -bh/2+3, 4, 0, Math.PI*2); ctx.fill();
        ctx.strokeStyle = "#ccc"; ctx.lineWidth=1; ctx.stroke();

        
        const lg = ctx.createLinearGradient(0, -bh/2, 0, -bh/2-120);
        lg.addColorStop(0, "rgba(255,250,205,0.25)");
        lg.addColorStop(1, "rgba(255,250,205,0)");
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.moveTo(-6, -bh/2);
        ctx.lineTo(6, -bh/2);
        ctx.lineTo(40, -bh/2-120);
        ctx.lineTo(-40, -bh/2-120);
        ctx.closePath();
        ctx.fill();

        
        ctx.fillStyle = "#ff3333";
        ctx.fillRect(-bw/2+4, bh/2-2, 4, 3);
        ctx.fillRect(bw/2-8, bh/2-2, 4, 3);

        ctx.restore();
    }
}


class Obstacles {
    constructor(G) {
        this.G = G;
        this.list = [];
        this.timer = 1.5;
    }

    _interval() {
        const d = this.G.trafficDensity;
        return clamp(rand(0.75, 1.55) / d, 0.34, 1.6);
    }

    _types() {
        const d = this.G.dist;
        const level = this.G.trafficLevel;
        const t = [];
        for(const u of OBS_UNLOCK) { if(d >= u.d) t.push(...u.types); }

        if(level >= 2) t.push("motorcycle", "delivery");
        if(level >= 3) t.push("bus", "truck", "barricade", "signal", "fruitcart");

        const segName = (this.G.currentRoadSegment && this.G.currentRoadSegment.name) || "";
        if(segName.includes("Construction") || segName.includes("Metro")) {
            t.push("barricade", "truck", "signal");
        }
        if(segName.includes("Market")) {
            t.push("pedestrian", "fruitcart");
        }

        return t.length ? t : ["car", "auto"];
    }

    spawn() {
        const type = pick(this._types());
        const def = OBS_DEF[type];
        const rl = this.G.road.left(), rr = this.G.road.right();
        const vehicle = ["car","bus","truck","motorcycle","auto","delivery"].includes(type);
        let x = rand(rl + def.w/2 + 6, rr - def.w/2 - 6);
        if(vehicle) {
            const lane = randI(0, CFG.LANE_COUNT - 1);
            x = this.G.road.laneX(lane) + rand(-3, 3);
        }

        if(this.list.length >= 12) return;
        if(vehicle) {
            const vehicleCount = this.list.reduce((n,o)=>n + (o.vehicle ? 1 : 0), 0);
            const maxVehicles = 2 + this.G.trafficLevel;
            if(vehicleCount >= maxVehicles) return;
        }

        let vx = 0;
        if(def.mv === "cross")  vx = (Math.random()<0.5?-1:1) * rand(24,52);
        if(def.mv === "wander") vx = (Math.random()-0.5) * 38;

        this.list.push({
            type, x, y: -def.h,
            w:def.w, h:def.h,
            color: pick(def.colors),
            vx,
            relSpd: def.spd || 0,
            isStatic: !!def.isStatic,
            vehicle,
            laneBias: false,
            targetX: x,
            laneChangeCd: 999,
            stopTimer: 0,
            prevX: x,
            lateralSpeed: 0,
            cutInGrace: 0,
        });
    }

    update(dt) {
        this.timer -= dt;
        if(this.timer <= 0) { this.spawn(); this.timer = this._interval(); }

        const spd = this.G.speed;
        for(const o of this.list) {
            o.prevX = o.x;
            o.laneChangeCd -= dt;

            const crossingNpc = o.type === "dog" || o.type === "pedestrian";
            if(crossingNpc) {
                const dyToPlayer = Math.abs(o.y - this.G.player.y);
                if(dyToPlayer < 210) {
                    o.vx = lerp(o.vx, 0, dt * 1.9);
                }
            }

            // Vehicles stay in lane for predictable traffic and smoother gameplay.
            if(o.vehicle && this.G.trafficLevel >= 3 && Math.random() < dt * 0.25) {
                o.stopTimer = rand(0.2, 0.7);
            }

            if(o.stopTimer > 0) o.stopTimer -= dt;
            if(o.cutInGrace > 0) o.cutInGrace -= dt;

            const ease = o.vehicle ? 1.9 : 1.15;
            if(o.targetX !== undefined) {
                o.x = lerp(o.x, o.targetX, dt * ease);
                if(Math.abs(o.targetX - o.x) < 1.5) o.targetX = o.x;
            }

            if(!o.vehicle) {
                o.vx = lerp(o.vx, 0, dt * 0.6);
            }

            o.lateralSpeed = Math.abs(o.x - o.prevX) / Math.max(dt, 0.001);

            const stopFactor = o.stopTimer > 0 ? 0.25 : 1;
            o.y += (o.isStatic ? spd : spd * (1 - o.relSpd)) * dt;
            o.y -= (o.vehicle ? spd * (1 - stopFactor) * dt * 0.35 : 0);
            o.x += o.vx * dt;
            const rl = this.G.road.left(), rr = this.G.road.right();
            if(o.x - o.w/2 < rl)  {
                o.x = rl + o.w/2;
                o.vx = Math.abs(o.vx) * 0.6;
                o.targetX = Math.max(o.targetX || o.x, o.x);
            }
            if(o.x + o.w/2 > rr)  {
                o.x = rr - o.w/2;
                o.vx = -Math.abs(o.vx) * 0.6;
                o.targetX = Math.min(o.targetX || o.x, o.x);
            }
        }
        this.list = this.list.filter(o => o.y < H+60);
    }

    clearAhead(px, py) {
        for(let i=this.list.length-1;i>=0;i--) {
            const o=this.list[i];
            if(Math.abs(o.x-px)<90 && py-o.y>0 && py-o.y<220) {
                this.G.particles.emit(o.x,o.y,6,{sx:60,sy:40,life:0.5,sz:3,color:"#FFD700"});
                this.list.splice(i,1);
            }
        }
    }

    render(ctx) { for(const o of this.list) this._draw(ctx, o); }

    _draw(ctx, o) {
        ctx.save();
        ctx.translate(o.x, o.y);

        switch(o.type) {
            case "car": {
                ctx.fillStyle = "rgba(0,0,0,0.35)";
                ctx.beginPath();
                ctx.ellipse(1, o.h/2-1, o.w*0.42, 4, 0, 0, Math.PI*2);
                ctx.fill();

                ctx.fillStyle = o.color;
                fillRoundRect(ctx, -o.w/2, -o.h/2+4, o.w, o.h-8, 6);

                const cg = ctx.createLinearGradient(0, -o.h/2, 0, o.h/2);
                cg.addColorStop(0, "rgba(255,255,255,0.18)");
                cg.addColorStop(1, "rgba(0,0,0,0.12)");
                ctx.fillStyle = cg;
                fillRoundRect(ctx, -o.w/2+1, -o.h/2+5, o.w-2, o.h-10, 5);

                ctx.fillStyle = "#111";
                fillRoundRect(ctx, -o.w/2+2, -o.h/2+8, o.w-4, o.h-16, 4);

                ctx.fillStyle = "rgba(120,190,230,0.82)";
                fillRoundRect(ctx, -o.w/2+5, -o.h/2+10, o.w-10, 8, 2);
                fillRoundRect(ctx, -o.w/2+5, o.h/2-18, o.w-10, 8, 2);

                ctx.fillStyle = "#f6f1c8";
                ctx.fillRect(-o.w/2+2, -o.h/2+6, 4, 3);
                ctx.fillRect(o.w/2-6, -o.h/2+6, 4, 3);
                ctx.fillStyle = "#d64545";
                ctx.fillRect(-o.w/2+2, o.h/2-9, 4, 3);
                ctx.fillRect(o.w/2-6, o.h/2-9, 4, 3);
                break;
            }
            case "bus": {
                ctx.fillStyle = "rgba(0,0,0,0.4)";
                fillRoundRect(ctx,-o.w/2+4,-o.h/2+4,o.w,o.h,3);
                ctx.fillStyle = o.color;
                fillRoundRect(ctx,-o.w/2,-o.h/2,o.w,o.h,3);
                
                ctx.fillStyle = "#ddd";
                fillRoundRect(ctx,-o.w/2+8,-o.h/4,o.w-16,o.h/2,2);
                ctx.fillStyle = "#aaa";
                ctx.fillRect(-o.w/2+10,-o.h/4+4,o.w-20,10);
                
                ctx.fillStyle = "rgba(135,206,250,0.6)";
                ctx.fillRect(-o.w/2+2,-o.h/2+4,o.w-4,8);
                
                ctx.fillStyle = "#FFFACD";
                ctx.fillRect(-o.w/2+2, -o.h/2+1, 4, 2);
                ctx.fillRect(o.w/2-6, -o.h/2+1, 4, 2);
                
                ctx.fillStyle = "#FFD700";
                ctx.fillRect(-o.w/2,-o.h/2+14,o.w,3);
                break;
            }
            case "truck": {
                ctx.fillStyle = "rgba(0,0,0,0.4)";
                fillRoundRect(ctx,-o.w/2+4,-o.h/2+4,o.w,o.h,2);
                
                ctx.fillStyle = o.color;
                fillRoundRect(ctx,-o.w/2+2,-o.h/2,o.w-4,o.h*0.35,3);
                ctx.fillStyle = "rgba(135,206,250,0.6)";
                ctx.fillRect(-o.w/2+4,-o.h/2+4,o.w-8,6);
                
                ctx.fillStyle = "#8B4513";
                fillRoundRect(ctx,-o.w/2,-o.h/2+o.h*0.35,o.w,o.h*0.65,2);
                ctx.fillStyle = "#A0522D";
                ctx.fillRect(-o.w/2+2,-o.h/2+o.h*0.35+2,o.w-4,o.h*0.65-4);
                
                ctx.fillStyle = "#FFD700";
                ctx.fillRect(-o.w/2, -o.h/2+o.h*0.35, o.w, 4);
                ctx.fillStyle = "#ff3333";
                ctx.fillRect(-o.w/2, o.h/2-4, o.w, 4);
                break;
            }
            case "motorcycle": {
                
                ctx.fillStyle = "rgba(0,0,0,0.4)";
                fillRoundRect(ctx,-o.w/2+2,-o.h/2+2,o.w,o.h,3);
                
                ctx.fillStyle = "#111";
                fillRoundRect(ctx,-2,-o.h/2,4,8,2);
                fillRoundRect(ctx,-2,o.h/2-8,4,8,2);
                
                ctx.fillStyle = o.color;
                fillRoundRect(ctx,-o.w/2,-o.h/2+6,o.w,o.h-12,3);
                
                ctx.fillStyle = "#ecf0f1";
                ctx.beginPath(); ctx.arc(0,2,5,0,Math.PI*2); ctx.fill();
                ctx.fillStyle = "#111"; 
                ctx.fillRect(-3,0,6,2);
                break;
            }
            case "delivery": {
                ctx.fillStyle = "rgba(0,0,0,0.38)";
                fillRoundRect(ctx,-o.w/2+2,-o.h/2+3,o.w,o.h,3);

                ctx.fillStyle = o.color;
                fillRoundRect(ctx,-o.w/2,-o.h/2+6,o.w,o.h-12,3);

                ctx.fillStyle = "#ffdd55";
                fillRoundRect(ctx,-o.w/2+1,-o.h/2+1,o.w-2,7,2);

                ctx.fillStyle = "#8B4513";
                fillRoundRect(ctx,-o.w/2+2,o.h/2-10,o.w-4,8,2);

                ctx.fillStyle = "#111";
                ctx.fillRect(-3,-o.h/2+1,6,2);
                ctx.fillRect(-3,o.h/2-3,6,2);
                break;
            }
            case "auto": {
                ctx.fillStyle = "rgba(0,0,0,0.35)";
                ctx.beginPath();
                ctx.ellipse(1, o.h/2-1, o.w*0.44, 4, 0, 0, Math.PI*2);
                ctx.fill();

                ctx.fillStyle = "#1e1e1e";
                fillRoundRect(ctx, -o.w/2+1, -o.h/2+5, o.w-2, o.h-8, 4);

                ctx.fillStyle = "#f4c40f";
                ctx.beginPath();
                ctx.moveTo(-o.w/2+2, o.h/2-3);
                ctx.lineTo(-o.w/2+3, -o.h/4);
                ctx.quadraticCurveTo(0, -o.h/2-1, o.w/2-3, -o.h/4);
                ctx.lineTo(o.w/2-2, o.h/2-3);
                ctx.closePath();
                ctx.fill();

                ctx.fillStyle = "#2f7c3c";
                fillRoundRect(ctx, -o.w/2+3, -o.h/4+1, o.w-6, o.h/2+2, 2);

                ctx.fillStyle = "rgba(170,220,240,0.8)";
                fillRoundRect(ctx, -o.w/2+5, -o.h/4+3, o.w-10, 7, 2);

                ctx.fillStyle = "#111";
                ctx.fillRect(-o.w/2+2, o.h/2-7, 4, 4);
                ctx.fillRect(o.w/2-6, o.h/2-7, 4, 4);
                break;
            }
            case "dog": {
                ctx.fillStyle = "rgba(0,0,0,0.28)";
                ctx.beginPath(); ctx.ellipse(1, o.h/2-1, o.w*0.42, 3, 0, 0, Math.PI*2); ctx.fill();

                ctx.fillStyle = o.color;
                fillRoundRect(ctx, -o.w/2+1, -1, o.w-2, o.h*0.42, 3);

                ctx.beginPath();
                ctx.ellipse(o.w*0.22, -o.h*0.16, o.w*0.2, o.h*0.18, 0, 0, Math.PI*2);
                ctx.fill();

                ctx.fillStyle = "#4b2f1f";
                ctx.beginPath();
                ctx.moveTo(o.w*0.14, -o.h*0.26);
                ctx.lineTo(o.w*0.06, -o.h*0.42);
                ctx.lineTo(o.w*0.20, -o.h*0.30);
                ctx.closePath();
                ctx.fill();

                ctx.fillStyle = "#111";
                ctx.beginPath(); ctx.arc(o.w*0.28, -o.h*0.18, 1.2, 0, Math.PI*2); ctx.fill();
                ctx.beginPath(); ctx.arc(o.w*0.36, -o.h*0.06, 1.2, 0, Math.PI*2); ctx.fill();

                ctx.fillStyle = "#5a3a27";
                ctx.fillRect(-o.w*0.26, o.h*0.2, 2.5, o.h*0.3);
                ctx.fillRect(-o.w*0.02, o.h*0.2, 2.5, o.h*0.3);

                ctx.strokeStyle = "#5a3a27";
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.moveTo(-o.w*0.48, 0);
                ctx.quadraticCurveTo(-o.w*0.62, -o.h*0.12, -o.w*0.52, -o.h*0.2);
                ctx.stroke();
                break;
            }
            case "cow": {
                const body = o.color;
                const spot = body === "#F5F5DC" ? "#8B4513" : "#F5F5DC";

                ctx.fillStyle = "rgba(0,0,0,0.28)";
                ctx.beginPath();
                ctx.ellipse(2, o.h/2-1, o.w*0.42, 4, 0, 0, Math.PI*2);
                ctx.fill();

                ctx.fillStyle = body;
                fillRoundRect(ctx, -o.w/2, -o.h*0.22, o.w, o.h*0.58, 7);

                const bodyShade = ctx.createLinearGradient(0, -o.h*0.22, 0, o.h*0.36);
                bodyShade.addColorStop(0, "rgba(255,255,255,0.16)");
                bodyShade.addColorStop(1, "rgba(0,0,0,0.12)");
                ctx.fillStyle = bodyShade;
                fillRoundRect(ctx, -o.w/2+1, -o.h*0.22+1, o.w-2, o.h*0.58-2, 6);

                ctx.fillStyle = body;
                ctx.beginPath();
                ctx.ellipse(o.w*0.28, -o.h*0.08, o.w*0.22, o.h*0.18, 0, 0, Math.PI*2);
                ctx.fill();

                ctx.fillStyle = "#fff";
                ctx.beginPath();
                ctx.moveTo(o.w*0.22, -o.h*0.22);
                ctx.lineTo(o.w*0.11, -o.h*0.32);
                ctx.lineTo(o.w*0.26, -o.h*0.28);
                ctx.closePath();
                ctx.fill();
                ctx.beginPath();
                ctx.moveTo(o.w*0.34, -o.h*0.22);
                ctx.lineTo(o.w*0.45, -o.h*0.32);
                ctx.lineTo(o.w*0.30, -o.h*0.28);
                ctx.closePath();
                ctx.fill();

                ctx.fillStyle = "#f2c8c8";
                fillRoundRect(ctx, o.w*0.18, -o.h*0.03, o.w*0.2, o.h*0.12, 3);

                ctx.fillStyle = "#7f5a5a";
                ctx.beginPath(); ctx.arc(o.w*0.24, o.h*0.02, 0.9, 0, Math.PI*2); ctx.fill();
                ctx.beginPath(); ctx.arc(o.w*0.31, o.h*0.02, 0.9, 0, Math.PI*2); ctx.fill();

                ctx.fillStyle = "#2f2f2f";
                ctx.beginPath(); ctx.arc(o.w*0.33, -o.h*0.10, 1.5, 0, Math.PI*2); ctx.fill();

                ctx.fillStyle = spot;
                ctx.beginPath(); ctx.ellipse(-o.w*0.18, -o.h*0.03, o.w*0.16, o.h*0.12, 0.5, 0, Math.PI*2); ctx.fill();
                ctx.beginPath(); ctx.ellipse(0, o.h*0.06, o.w*0.14, o.h*0.1, -0.2, 0, Math.PI*2); ctx.fill();

                ctx.fillStyle = "#5f5348";
                fillRoundRect(ctx, -o.w*0.28, o.h*0.18, 4, o.h*0.3, 2);
                fillRoundRect(ctx, -o.w*0.05, o.h*0.18, 4, o.h*0.3, 2);
                fillRoundRect(ctx, o.w*0.14, o.h*0.12, 4, o.h*0.3, 2);

                ctx.strokeStyle = "#5f5348";
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(-o.w*0.5, -o.h*0.06);
                ctx.quadraticCurveTo(-o.w*0.64, -o.h*0.18, -o.w*0.56, -o.h*0.3);
                ctx.stroke();

                ctx.strokeStyle = "rgba(255,255,255,0.32)";
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(-o.w*0.30, -o.h*0.14);
                ctx.quadraticCurveTo(0, -o.h*0.24, o.w*0.18, -o.h*0.10);
                ctx.stroke();
                break;
            }
            case "barricade": {
                ctx.fillStyle = "rgba(0,0,0,0.4)";
                fillRoundRect(ctx,-o.w/2+2,-o.h/2+4,o.w,o.h,2);
                
                ctx.fillStyle = "#555";
                ctx.fillRect(-o.w/2,-o.h/2+2,o.w,o.h-4);
                
                for(let i=0;i<o.w;i+=8) {
                    ctx.fillStyle = (i/8)%2===0 ? "#ff6600" : "#fff";
                    ctx.fillRect(-o.w/2+i,-o.h/2,8,o.h);
                }
                
                ctx.fillStyle = "#333";
                ctx.fillRect(-o.w/2+2,-o.h/2-2,4,o.h+4);
                ctx.fillRect(o.w/2-6,-o.h/2-2,4,o.h+4);
                
                const blink = Math.floor(Date.now() / 300) % 2 === 0;
                ctx.fillStyle = blink ? "#ff3333" : "#550000";
                ctx.beginPath(); ctx.arc(0,-o.h/2-2,4,0,Math.PI*2); ctx.fill();
                if(blink) {
                    ctx.shadowColor = "#ff3333";
                    ctx.shadowBlur = 10;
                    ctx.fill();
                    ctx.shadowBlur = 0;
                }
                break;
            }
            case "fruitcart": {
                ctx.fillStyle = "rgba(0,0,0,0.35)";
                fillRoundRect(ctx,-o.w/2+2,-o.h/2+3,o.w,o.h,2);

                ctx.fillStyle = "#8B4513";
                fillRoundRect(ctx,-o.w/2,-o.h/2,o.w,o.h,2);

                ctx.fillStyle = "#CD853F";
                fillRoundRect(ctx,-o.w/2+2,-o.h/2+2,o.w-4,o.h-6,1);

                ctx.fillStyle = "#ffcc00"; ctx.beginPath(); ctx.arc(-6,-2,2,0,Math.PI*2); ctx.fill();
                ctx.fillStyle = "#32CD32"; ctx.beginPath(); ctx.arc(0,-3,2,0,Math.PI*2); ctx.fill();
                ctx.fillStyle = "#FF4500"; ctx.beginPath(); ctx.arc(6,-1,2,0,Math.PI*2); ctx.fill();

                ctx.fillStyle = "#333";
                ctx.beginPath(); ctx.arc(-o.w/2+5,o.h/2-1,3,0,Math.PI*2); ctx.fill();
                ctx.beginPath(); ctx.arc(o.w/2-5,o.h/2-1,3,0,Math.PI*2); ctx.fill();
                break;
            }
            case "signal": {
                ctx.fillStyle = "rgba(0,0,0,0.35)";
                fillRoundRect(ctx,-o.w/2+2,-o.h/2+3,o.w,o.h,3);

                ctx.fillStyle = "#2f2f2f";
                fillRoundRect(ctx,-o.w/2,-o.h/2,o.w,o.h,3);

                ctx.fillStyle = "#ff3b30";
                ctx.beginPath(); ctx.arc(0,-o.h/2+6,3,0,Math.PI*2); ctx.fill();
                ctx.fillStyle = "#8a8a8a";
                ctx.beginPath(); ctx.arc(0,0,3,0,Math.PI*2); ctx.fill();
                ctx.fillStyle = "#8a8a8a";
                ctx.beginPath(); ctx.arc(0,o.h/2-6,3,0,Math.PI*2); ctx.fill();

                ctx.fillStyle = "#444";
                ctx.fillRect(-1,o.h/2,2,6);
                break;
            }
            case "pedestrian": {
                ctx.fillStyle = "rgba(0,0,0,0.3)";
                ctx.beginPath(); ctx.ellipse(2,3,5,3,0,0,Math.PI*2); ctx.fill();
                
                
                const swing = Math.sin(o.x * 0.2) * 3;
                
                
                ctx.fillStyle = o.color;
                fillRoundRect(ctx,-4,-2,8,6,2);
                
                
                ctx.fillStyle = "#34495e";
                ctx.fillRect(-3,4,3,4 + swing);
                ctx.fillRect(0,4,3,4 - swing);
                
                
                ctx.fillStyle = "#f1c40f";
                ctx.beginPath(); ctx.arc(0,-4,3.5,0,Math.PI*2); ctx.fill();
                break;
            }
        }

        const dangerY = this.G.player.y - o.y;
        const crossingDanger = (o.type === "dog" || o.type === "pedestrian")
            && dangerY > 30 && dangerY < 230;
        if(crossingDanger) {
            ctx.fillStyle = "rgba(255, 200, 0, 0.9)";
            ctx.beginPath();
            ctx.moveTo(0, -o.h/2 - 12);
            ctx.lineTo(-5, -o.h/2 - 3);
            ctx.lineTo(5, -o.h/2 - 3);
            ctx.closePath();
            ctx.fill();
        }
        ctx.restore();
    }
}


class Collectibles {
    constructor(G) {
        this.G = G;
        this.list = [];
        this.timer = rand(2,4);
        this.counts = {};
        for(const c of COL_DEF) this.counts[c.id] = 0;
    }

    update(dt) {
        this.timer -= dt;
        if(this.timer <= 0) { this._spawn(); this.timer = rand(1.8, 5); }
        for(const c of this.list) {
            c.y += this.G.speed * dt;
            c.bob += dt * 3.5;
        }
        this.list = this.list.filter(c => c.y < H+40);
    }

    _spawn() {
        const def = pick(COL_DEF);
        const rl = this.G.road.left(), rr = this.G.road.right();
        this.list.push({
            ...def,
            x: rand(rl+16, rr-16),
            y: -20,
            bob: Math.random()*Math.PI*2,
        });
    }

    collect(c) {
        this.counts[c.id]++;
        this.G.score += c.pts;

        if(c.id === "fuel") {
            this.G.speed = Math.min(this.G.speed + 85, this.G.dynamicSpeedCap + 55);
            this.G.popups.add(c.x, c.y+8, "Speed +", "#00d0a8");
        }
        if(c.id === "snack") {
            this.G.player.lives = Math.min(this.G.player.maxLives, this.G.player.lives + 1);
            this.G.popups.add(c.x, c.y+8, "Life +1", "#f7b267");
        }

        this.G.popups.add(c.x, c.y-10, "+"+c.pts, c.color);
        this.G.particles.emit(c.x,c.y,10,{sx:70,sy:70,life:0.5,sz:3,color:c.color});
        this.G.audio.collect();
    }

    render(ctx) {
        for(const c of this.list) {
            const by = Math.sin(c.bob)*3;
            ctx.save();
            ctx.translate(c.x, c.y+by);

            const glow = ctx.createRadialGradient(0,0,0, 0,0,c.sz+6);
            glow.addColorStop(0, c.color+"55");
            glow.addColorStop(1, c.color+"00");
            ctx.fillStyle = glow;
            ctx.fillRect(-c.sz-6,-c.sz-6,(c.sz+6)*2,(c.sz+6)*2);

            switch(c.id) {
                case "chai":
                    ctx.fillStyle = "rgba(0,0,0,0.22)";
                    ctx.beginPath();
                    ctx.ellipse(0, c.sz*0.52, c.sz*0.36, c.sz*0.12, 0, 0, Math.PI*2);
                    ctx.fill();

                    ctx.strokeStyle = "rgba(255,255,255,0.7)";
                    ctx.lineWidth = 1.4;
                    ctx.fillStyle = "#f0f4ff";
                    ctx.beginPath();
                    ctx.moveTo(-c.sz*0.45, -c.sz*0.42);
                    ctx.lineTo(c.sz*0.45, -c.sz*0.42);
                    ctx.lineTo(c.sz*0.30, c.sz*0.50);
                    ctx.lineTo(-c.sz*0.30, c.sz*0.50);
                    ctx.closePath();
                    ctx.fill();
                    ctx.stroke();
                    ctx.fillStyle = "#8B4513";
                    ctx.beginPath();
                    ctx.moveTo(-c.sz*0.34, -c.sz*0.20);
                    ctx.lineTo(c.sz*0.34, -c.sz*0.20);
                    ctx.lineTo(c.sz*0.24, c.sz*0.44);
                    ctx.lineTo(-c.sz*0.24, c.sz*0.44);
                    ctx.closePath();
                    ctx.fill();

                    ctx.strokeStyle = "rgba(255,255,255,0.75)";
                    ctx.lineWidth = 1.2;
                    ctx.beginPath();
                    ctx.moveTo(-3, -c.sz*0.56); ctx.quadraticCurveTo(-5, -c.sz*0.84, -3, -c.sz*1.22);
                    ctx.moveTo(3, -c.sz*0.56); ctx.quadraticCurveTo(5, -c.sz*0.84, 3, -c.sz*1.22);
                    ctx.stroke();

                    ctx.strokeStyle = "rgba(255,255,255,0.4)";
                    ctx.lineWidth = 1;
                    ctx.beginPath();
                    ctx.moveTo(-c.sz*0.30, -c.sz*0.32);
                    ctx.quadraticCurveTo(0, -c.sz*0.45, c.sz*0.28, -c.sz*0.30);
                    ctx.stroke();
                    break;
                case "vadapav":
                    ctx.fillStyle = "rgba(0,0,0,0.2)";
                    ctx.beginPath();
                    ctx.ellipse(0, c.sz*0.38, c.sz*0.52, c.sz*0.16, 0, 0, Math.PI*2);
                    ctx.fill();

                    ctx.fillStyle = "#f3d5a6";
                    ctx.beginPath();
                    ctx.ellipse(0, -c.sz*0.12, c.sz*0.56, c.sz*0.30, 0, Math.PI, 0);
                    ctx.fill();

                    ctx.fillStyle = "#d1972f";
                    fillRoundRect(ctx, -c.sz*0.50, -c.sz*0.06, c.sz, c.sz*0.28, 3);

                    ctx.fillStyle = "rgba(255,200,120,0.35)";
                    fillRoundRect(ctx, -c.sz*0.46, -c.sz*0.03, c.sz*0.92, c.sz*0.08, 2);

                    ctx.fillStyle = "#2e8b57";
                    fillRoundRect(ctx, -c.sz*0.36, -c.sz*0.04, c.sz*0.72, c.sz*0.08, 2);

                    ctx.fillStyle = "#f3d5a6";
                    ctx.beginPath();
                    ctx.ellipse(0, c.sz*0.20, c.sz*0.56, c.sz*0.30, 0, 0, Math.PI);
                    ctx.fill();

                    ctx.strokeStyle = "rgba(120,80,30,0.5)";
                    ctx.lineWidth = 1;
                    ctx.beginPath();
                    ctx.moveTo(-c.sz*0.42, c.sz*0.14);
                    ctx.quadraticCurveTo(0, c.sz*0.24, c.sz*0.42, c.sz*0.14);
                    ctx.stroke();
                    break;
                case "samosa":
                    ctx.fillStyle = "#DAA520";
                    ctx.beginPath();
                    ctx.moveTo(0, -c.sz/2);
                    ctx.lineTo(-c.sz/2, c.sz/2);
                    ctx.lineTo(c.sz/2, c.sz/2);
                    ctx.closePath(); ctx.fill();
                    ctx.strokeStyle = "#B8860B"; ctx.lineWidth = 1;
                    ctx.beginPath(); ctx.moveTo(-c.sz/3, c.sz/2); ctx.lineTo(0, 0); ctx.lineTo(c.sz/3, c.sz/2); ctx.stroke();
                    break;
                case "coin":
                    ctx.fillStyle = "#FFD700";
                    ctx.beginPath(); ctx.arc(0,0,c.sz/2,0,Math.PI*2); ctx.fill();
                    ctx.fillStyle = "#DAA520";
                    ctx.beginPath(); ctx.arc(0,0,c.sz/2-2,0,Math.PI*2); ctx.fill();
                    ctx.fillStyle = "#fff";
                    ctx.font = "bold 10px Arial"; ctx.textAlign="center"; ctx.textBaseline="middle";
                    ctx.fillText("₹", 0, 1);
                    break;
                case "fuel":
                    ctx.fillStyle = "#00d0a8";
                    fillRoundRect(ctx, -c.sz*0.33, -c.sz*0.45, c.sz*0.66, c.sz*0.9, 2);
                    ctx.fillStyle = "#fff";
                    ctx.fillRect(-2, -c.sz*0.15, 4, c.sz*0.34);
                    ctx.fillRect(-c.sz*0.15, -1, c.sz*0.3, 4);
                    ctx.strokeStyle = "#0b6";
                    ctx.lineWidth = 1;
                    ctx.strokeRect(-c.sz*0.28, -c.sz*0.36, c.sz*0.56, c.sz*0.72);
                    break;
                case "snack":
                    ctx.fillStyle = "#f7b267";
                    ctx.beginPath();
                    ctx.ellipse(0,0,c.sz*0.42,c.sz*0.3,0,0,Math.PI*2);
                    ctx.fill();
                    ctx.fillStyle = "#8B4513";
                    ctx.beginPath(); ctx.arc(-2,-1,1.2,0,Math.PI*2); ctx.fill();
                    ctx.beginPath(); ctx.arc(2,1,1.2,0,Math.PI*2); ctx.fill();
                    ctx.beginPath(); ctx.arc(1,-3,1.1,0,Math.PI*2); ctx.fill();
                    break;
                default:
                    ctx.fillStyle = c.color;
                    ctx.beginPath(); ctx.arc(0,0,c.sz/2,0,Math.PI*2); ctx.fill();
            }

            const sp = Math.sin(c.bob*2)*0.5+0.5;
            ctx.globalAlpha = sp*0.9;
            ctx.fillStyle = "#fff";
            ctx.beginPath(); ctx.arc(c.sz/4,-c.sz/4,1.5,0,Math.PI*2); ctx.fill();
            ctx.globalAlpha = 1;

            ctx.restore();
        }
    }
}


class Weather {
    constructor(G) {
        this.G = G;
        this.rain = 0; this.tRain = 0;
        this.fog  = 0; this.tFog  = 0;
        this.night = 0; this.tNight = 0;
        this.drops = [];
        this.flash = 0;
        this.nextFlash = rand(8,20);
        this.puddles = [];
        this._puddleTimer = 0;
    }

    set(r,f,n) { this.tRain = r; this.tFog = f; this.tNight = n || 0; }

    update(dt) {
        this.rain = lerp(this.rain, this.tRain, dt*0.4);
        this.fog  = lerp(this.fog,  this.tFog,  dt*0.3);
        this.night = lerp(this.night, this.tNight, dt*0.25);

        const want = Math.floor(this.rain * 220);
        while(this.drops.length < want) {
            this.drops.push({
                x:rand(0,W), y:rand(-H,0),
                spd:rand(550,950), len:rand(7,18), op:rand(0.15,0.5),
            });
        }
        while(this.drops.length > want) this.drops.pop();

        for(const d of this.drops) {
            d.y += d.spd * dt;
            if(d.y > H) { d.y = rand(-40,-5); d.x = rand(0,W); }
        }

        if(this.rain > 0.5) {
            this.nextFlash -= dt;
            if(this.nextFlash <= 0) {
                this.flash = 0.7;
                this.nextFlash = rand(4,12);
            }
        }
        if(this.flash > 0) this.flash -= dt*3;

        if(this.rain > 0.3) {
            this._puddleTimer -= dt;
            if(this._puddleTimer <= 0) {
                this._puddleTimer = rand(0.5,2);
                const rl=this.G.road.left(), rr=this.G.road.right();
                this.puddles.push({ x:rand(rl+10,rr-10), y:-10, w:rand(20,40), h:rand(6,12) });
            }
        }
        for(const p of this.puddles) p.y += this.G.speed * dt;
        this.puddles = this.puddles.filter(p => p.y < H+20);
    }

    render(ctx) {
        
        if(this.rain > 0.01) {
            ctx.save();
            ctx.lineCap = "round";
            for(const d of this.drops) {
                
                ctx.strokeStyle = `rgba(180,200,255,${d.op * this.rain})`;
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.moveTo(d.x, d.y);
                ctx.lineTo(d.x-2, d.y+d.len);
                ctx.stroke();
                
                
                if(d.y > H - 100 && Math.random() < 0.1) {
                    ctx.fillStyle = `rgba(200,220,255,${d.op * this.rain * 0.8})`;
                    ctx.beginPath();
                    ctx.ellipse(d.x-2, d.y+d.len, 3, 1, 0, 0, Math.PI*2);
                    ctx.fill();
                }
            }
            ctx.restore();
        }

        if(this.fog > 0.005) {
            const fogGrad = ctx.createLinearGradient(0,0,0,H);
            fogGrad.addColorStop(0, `rgba(100,110,125,${this.fog})`);
            fogGrad.addColorStop(1, `rgba(100,110,125,${this.fog * 0.4})`);
            ctx.fillStyle = fogGrad;
            ctx.fillRect(0,0,W,H);
        }

        if(this.flash > 0) {
            ctx.fillStyle = `rgba(255,255,255,${clamp(this.flash,0,1)})`;
            ctx.fillRect(0,0,W,H);
            
            if(this.flash > 0.4) {
                ctx.strokeStyle = "rgba(255,255,255,0.8)";
                ctx.lineWidth = 3;
                ctx.beginPath();
                let bx = W/2 + rand(-100,100), by = 0;
                ctx.moveTo(bx, by);
                for(let i=0;i<5;i++) {
                    bx += rand(-40,40);
                    by += rand(20,80);
                    ctx.lineTo(bx, by);
                }
                ctx.stroke();
            }
        }

        if(this.night > 0.01) {
            const dark = clamp(this.night * 0.75, 0, 0.75);
            ctx.fillStyle = `rgba(5,8,20,${dark})`;
            ctx.fillRect(0,0,W,H);

            const px = this.G.player.x;
            const py = this.G.player.y - 30;
            const hg = ctx.createRadialGradient(px, py, 35, px, py, 220);
            hg.addColorStop(0, `rgba(255,245,210,${0.48 * this.night})`);
            hg.addColorStop(0.35, `rgba(255,245,210,${0.18 * this.night})`);
            hg.addColorStop(1, "rgba(255,245,210,0)");
            ctx.fillStyle = hg;
            ctx.fillRect(px-230, py-230, 460, 460);
        }
    }
}


class Abilities {
    constructor(G) {
        this.G = G;
        this.unlocked = [];
        this.active = 0;
        this.cds = {};
        this.effects = {};
        this.radarPing = 0;
    }

    checkUnlocks() {
        for(const a of ABL_DEF) {
            if(this.G.dist >= a.dist && !this.unlocked.includes(a.id)) {
                this.unlocked.push(a.id);
                this.cds[a.id] = 0;
                this.G.hud.notify(a.icon+" "+a.name+" Unlocked!");
                this.G.audio.unlock();
            }
        }
    }

    use() {
        this.checkUnlocks();
        if(!this.unlocked.length) return;
        const id = this.unlocked[this.active];
        if(this.cds[id] > 0) return;
        const def = ABL_DEF.find(a=>a.id===id);
        this.cds[id] = def.cd;
        this.effects[id] = def.dur;

        switch(id) {
            case "turbo":
                this.G.hud.notify("⚡ Turbo engaged");
                this.G.audio.dash();
                break;
            case "brake":
                this.G.speed = Math.max(CFG.BASE_SPEED * 0.45, this.G.speed * 0.45);
                this.G.player.setInvincible(0.45);
                this.G.hud.notify("🛑 Emergency brake");
                this.G.audio.crash();
                break;
            case "drift": {
                const dir = this.G.input.left() ? -1 : (this.G.input.right() ? 1 : (Math.random() < 0.5 ? -1 : 1));
                this.G.player.dash(dir);
                this.G.hud.notify("🌀 Drift ready");
                this.G.audio.dash();
                break;
            }
            case "squeeze":
                this.G.hud.notify("🚗 Narrow-gap mode");
                break;
            case "radar":
                this.radarPing = 0;
                this.G.hud.notify("📡 Radar online");
                break;
            case "shield":
                this.G.player.setInvincible(def.dur);
                this.G.particles.emit(this.G.player.x, this.G.player.y, 20,
                    {sx:80,sy:80,life:0.6,sz:4,color:"#00e5ff",spread:30});
                break;
        }
    }

    update(dt) {
        this.checkUnlocks();
        for(const id of this.unlocked) {
            if(this.cds[id] > 0) this.cds[id] -= dt;
            if(this.effects[id] > 0) {
                this.effects[id] -= dt;

                if(id === "turbo") {
                    this.G.speed = Math.min(this.G.speed + 110 * dt, this.G.dynamicSpeedCap + 80);
                }

                if(id === "radar") {
                    this.radarPing -= dt;
                    if(this.radarPing <= 0) {
                        this.radarPing = 0.7;
                        const ahead = this.G.obstacles.list
                            .filter(o => o.y < this.G.player.y && this.G.player.y - o.y < 220)
                            .sort((a,b)=>b.y-a.y)[0];
                        if(ahead) this.G.hud.notify("Alert: " + ahead.type + " ahead");
                    }
                }
            }
        }
    }

    select(i) { if(i < this.unlocked.length) this.active = i; }
    next()    { if(this.unlocked.length) this.active = (this.active+1) % this.unlocked.length; }
}


class HUD {
    constructor(G) {
        this.G = G;
        this.notifs = [];
        this.zoneName = "";
        this.zoneTimer = 0;
    }

    notify(text) { this.notifs.push({text, t:3, max:3}); }
    showZone(name) { this.zoneName = name; this.zoneTimer = 3.5; }

    update(dt) {
        for(let i=this.notifs.length-1;i>=0;i--) { this.notifs[i].t -= dt; if(this.notifs[i].t<=0) this.notifs.splice(i,1); }
        if(this.zoneTimer > 0) this.zoneTimer -= dt;
    }

    render(ctx) {
        ctx.save();

        ctx.font = "bold 22px Rajdhani, sans-serif";
        ctx.textAlign = "left";
        ctx.fillStyle = "#fff";
        ctx.fillText(Math.floor(this.G.dist)+"m", 14, 28);

        ctx.textAlign = "right";
        ctx.fillStyle = "#FFD700";
        ctx.fillText(this.G.score.toString(), W-14, 28);

        for(let i=0;i<this.G.player.maxLives;i++) {
            const fill = i < this.G.player.lives;
            ctx.fillStyle = fill ? "#e74c3c" : "#444";
            this._heart(ctx, 14+i*20, 38, 7);
        }

        const pct = clamp((this.G.speed - CFG.BASE_SPEED)/(CFG.MAX_SPEED-CFG.BASE_SPEED),0,1);
        ctx.fillStyle = "#333";
        fillRoundRect(ctx,W-74, 38, 60, 6, 3);
        ctx.fillStyle = pct>0.7?"#e74c3c":pct>0.4?"#f39c12":"#2ecc71";
        fillRoundRect(ctx,W-74, 38, 60*pct, 6, 3);
        ctx.fillStyle = "rgba(255,255,255,0.4)";
        ctx.font = "11px Rajdhani, sans-serif";
        ctx.textAlign = "right";
        ctx.fillText(Math.floor(this.G.speed)+" km/h", W-14, 56);

        this._abilities(ctx);

        if(this.zoneTimer > 0) {
            const a = Math.min(1, this.zoneTimer, (3.5-this.zoneTimer)*3);
            ctx.globalAlpha = a;
            ctx.fillStyle = "#fff";
            ctx.font = "bold 26px Teko, sans-serif";
            ctx.textAlign = "center";
            ctx.fillText(this.zoneName, W/2, H*0.28);
            ctx.font = "14px Rajdhani, sans-serif";
            ctx.fillStyle = "rgba(255,255,255,0.5)";
            ctx.fillText("Road Shift " + (this.G.roadChangeCount || 1), W/2, H*0.28+22);
            ctx.globalAlpha = 1;
        }

        let ny = 72;
        for(const n of this.notifs) {
            const a = clamp(n.t/n.max*3, 0, 1);
            ctx.globalAlpha = a;
            ctx.fillStyle = "rgba(0,0,0,0.55)";
            fillRoundRect(ctx, W/2-110, ny-14, 220, 24, 6);
            ctx.fillStyle = "#FFD700";
            ctx.font = "bold 15px Rajdhani, sans-serif";
            ctx.textAlign = "center";
            ctx.fillText(n.text, W/2, ny+3);
            ctx.globalAlpha = 1;
            ny += 28;
        }

        ctx.restore();
    }

    _abilities(ctx) {
        const abl = this.G.abilities;
        if(!abl.unlocked.length) return;
        const y = H - 44;
        const total = abl.unlocked.length;
        const startX = W/2 - (total-1)*25;

        for(let i=0;i<total;i++) {
            const id = abl.unlocked[i];
            const def = ABL_DEF.find(a=>a.id===id);
            const x = startX + i*50;
            const sel = i === abl.active;
            const cd = abl.cds[id] > 0;

            ctx.fillStyle = sel ? "rgba(255,215,0,0.25)" : "rgba(0,0,0,0.35)";
            ctx.strokeStyle = sel ? "#FFD700" : "#555";
            ctx.lineWidth = sel ? 2 : 1;
            ctx.beginPath(); ctx.arc(x,y,18,0,Math.PI*2); ctx.fill(); ctx.stroke();

            if(cd) {
                const p = clamp(abl.cds[id]/def.cd, 0, 1);
                ctx.fillStyle = "rgba(0,0,0,0.45)";
                ctx.beginPath();
                ctx.moveTo(x,y);
                ctx.arc(x,y,18, -Math.PI/2, -Math.PI/2+Math.PI*2*p);
                ctx.closePath(); ctx.fill();
            }

            ctx.fillStyle = cd ? "#777" : "#fff";
            ctx.font = "16px sans-serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(def.icon, x, y);

            ctx.fillStyle = "#999";
            ctx.font = "10px Rajdhani, sans-serif";
            ctx.textBaseline = "alphabetic";
            ctx.fillText(""+(i+1), x, y+28);
        }
        ctx.textBaseline = "alphabetic";
    }

    _heart(ctx, cx, cy, s) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.beginPath();
        ctx.moveTo(0, s*0.3);
        ctx.bezierCurveTo(-s,-s*0.3, -s*2,-s*0.1, 0,s);
        ctx.bezierCurveTo(s*2,-s*0.1, s,-s*0.3, 0,s*0.3);
        ctx.fill();
        ctx.restore();
    }
}


class Game {
    constructor(canvas) {
        this.cvs = canvas;
        this.ctx = canvas.getContext("2d");
        canvas.width = W;
        canvas.height = H;

        this.input  = new Input(canvas);
        this.audio  = new SFX();

        this.state  = "menu";
        this.dist   = 0;
        this.score  = 0;
        this.speed  = CFG.BASE_SPEED;
        this.timeScale = 1;
        this.shake  = 0;
        this.lastT  = 0;

        this.roadSegments = [];
        this.currentRoadSegment = null;
        this.nextRoadSegment = null;
        this.roadBlend = 0;
        this.roadChangeCount = 0;
        this.cityMode = CITY_MODES[0];
        this.trafficLevel = 1;
        this.trafficDensity = 1;
        this.dynamicSpeedCap = CFG.MAX_SPEED;
        this.ecoTimer = rand(8, 12);
        this.difficulty = 0;
        this.assistText = "";
        this.assistLane = -1;
        this.assistTimer = 0;
        this.assistBrakeCd = 0;

        this._initSystems();

        this._boundLoop = t => this._loop(t);
        requestAnimationFrame(this._boundLoop);
    }

    _initSystems() {
        this.particles   = new Particles();
        this.popups      = new Popups();
        this.road        = new Road(this);
        this.buildings   = new Buildings(this);
        this.lamps       = new Lamps(this);
        this.player      = new Player(this);
        this.obstacles   = new Obstacles(this);
        this.collectibles= new Collectibles(this);
        this.weather     = new Weather(this);
        this.abilities   = new Abilities(this);
        this.hud         = new HUD(this);
        this.shockwaves  = [];
    }

    start() {
        this.audio.init();
        this.dist = 0;
        this.score = 0;
        this.speed = CFG.BASE_SPEED;
        this.timeScale = 1;
        this.shake = 0;

        this.roadSegments = [];
        this.currentRoadSegment = null;
        this.nextRoadSegment = null;
        this.roadBlend = 0;
        this.roadChangeCount = 0;
        this.cityMode = CITY_MODES[0];
        this.trafficLevel = 1;
        this.trafficDensity = 1;
        this.dynamicSpeedCap = CFG.MAX_SPEED;
        this.ecoTimer = rand(8, 12);
        this.difficulty = 0;
        this.assistText = "";
        this.assistLane = -1;
        this.assistTimer = 0;
        this.assistBrakeCd = 0;

        this._initSystems();
        this.state = "playing";
        this.hud.notify("Tip: Use Down key to avoid side cuts");
    }

    _nextRoadPreset() {
        const prev = this.roadSegments.length ? this.roadSegments[this.roadSegments.length - 1].name : "";
        const pool = ROAD_PRESETS.filter(p => p.name !== prev);
        const idx = clamp(Math.floor(this.dist / 1200), 0, pool.length - 1);
        const bias = Math.random() < 0.55 ? idx : randI(0, pool.length - 1);
        return pool[bias] || pick(pool);
    }

    _appendRoadSegment(startDist) {
        const p = this._nextRoadPreset();
        const len = rand(220, 460);
        this.roadSegments.push({
            ...p,
            start: startDist,
            end: startDist + len,
            seed: Math.random() * Math.PI * 2,
        });
    }

    _refreshRoadState() {
        if(!this.roadSegments.length) this._appendRoadSegment(0);

        while(this.roadSegments[this.roadSegments.length - 1].end < this.dist + 1800) {
            const last = this.roadSegments[this.roadSegments.length - 1];
            this._appendRoadSegment(last.end);
        }

        while(this.roadSegments.length > 2 && this.roadSegments[0].end < this.dist - 80) {
            this.roadSegments.shift();
        }

        let idx = 0;
        for(let i=0;i<this.roadSegments.length;i++) {
            const s = this.roadSegments[i];
            if(this.dist >= s.start && this.dist < s.end) { idx = i; break; }
        }

        const seg = this.roadSegments[idx];
        const nxt = this.roadSegments[Math.min(idx + 1, this.roadSegments.length - 1)] || seg;
        const blend = clamp((this.dist - (seg.end - 120)) / 120, 0, 1);

        if(this.currentRoadSegment !== seg) {
            this.currentRoadSegment = seg;
            this.roadChangeCount++;
            this.hud.showZone(seg.name);
        }

        this.nextRoadSegment = nxt;
        this.roadBlend = blend;

        const mode = this.cityMode || CITY_MODES[0];
        const rain = clamp(lerp(seg.rain, nxt.rain, blend) + mode.rainMul, 0, 1);
        const fog = clamp(lerp(seg.fog, nxt.fog, blend) + mode.fogMul, 0, 0.45);
        const night = clamp(lerp(seg.night, nxt.night, blend) + mode.night, 0, 1);
        this.weather.set(rain, fog, night);

        this.dynamicSpeedCap = lerp(seg.speedCap, nxt.speedCap, blend);
        this.trafficDensity = clamp((seg.trafficMul * 0.55 + mode.trafficMul * 0.45) * (1 + this.difficulty * 0.1), 0.65, 1.85);
    }

    _updateCityMode() {
        const idx = Math.floor(this.dist / 1400) % CITY_MODES.length;
        const mode = CITY_MODES[idx];
        if(this.cityMode !== mode) {
            this.cityMode = mode;
            this.hud.notify("City Mood: " + mode.name);
        }
    }

    _triggerEcosystemEvent() {
        const ev = pick([
            "Street crossing alert",
            "Festival lights active",
            "Police checking ahead",
            "Metro construction surge",
            "School traffic burst",
        ]);
        this.hud.notify(ev);

        if((ev.includes("construction") || ev.includes("Police")) && Math.random() < 0.55) {
            this.obstacles.spawn();
        }
    }

    _bestSafeLane() {
        let bestLane = 1;
        let bestScore = -Infinity;
        for(let lane=0; lane<CFG.LANE_COUNT; lane++) {
            const laneX = this.road.laneX(lane);
            let score = 100;
            for(const o of this.obstacles.list) {
                const dy = this.player.y - o.y;
                if(dy < 0 || dy > 220) continue;
                const xDist = Math.abs(o.x - laneX);
                if(xDist < 28) score -= (220 - dy) * 1.0;
                else if(xDist < 44) score -= (220 - dy) * 0.35;
            }
            if(score > bestScore) {
                bestScore = score;
                bestLane = lane;
            }
        }
        return bestLane;
    }

    _updateDriverAssist(dt) {
        if(this.assistBrakeCd > 0) this.assistBrakeCd -= dt;
        if(this.assistTimer > 0) this.assistTimer -= dt;

        const p = this.player;
        let threat = null;
        for(const o of this.obstacles.list) {
            const dy = p.y - o.y;
            if(dy < 20 || dy > 220) continue;
            const dx = Math.abs(o.x - p.x);
            if(dx > 88) continue;
            if(!threat || o.y > threat.y) threat = o;
        }

        if(!threat) return;

        const lane = this._bestSafeLane();
        this.assistLane = lane;

        const laneName = lane === 0 ? "Left" : (lane === 1 ? "Center" : "Right");
        const labelMap = {
            dog: "Dog crossing",
            pedestrian: "Pedestrian crossing",
            bus: "Bus block",
            truck: "Truck block",
            fruitcart: "Cart obstacle",
            signal: "Broken signal",
        };
        const label = labelMap[threat.type] || "Obstacle ahead";
        this.assistText = `${label} -> ${laneName} lane`;
        this.assistTimer = 0.3;

        const urgent = (threat.type === "dog" || threat.type === "pedestrian")
            && (p.y - threat.y) < 95
            && Math.abs(threat.x - p.x) < 46;

        if(urgent && this.assistBrakeCd <= 0 && !this.input.down()) {
            this.speed = Math.max(CFG.BASE_SPEED * 0.52, this.speed - 260 * dt);
            this.assistBrakeCd = 0.35;
        }
    }

    _loop(ts) {
        const rawDt = this.lastT ? (ts - this.lastT)/1000 : 0.016;
        this.lastT = ts;
        const dt = Math.min(rawDt, 0.05) * this.timeScale;

        if(this.state === "playing") this._update(dt);
        this._render();
        requestAnimationFrame(this._boundLoop);
    }

    _update(dt) {
        this.difficulty = this.dist / 500;
        this.trafficLevel = this.difficulty < 1 ? 1 : (this.difficulty < 2.2 ? 2 : 3);

        this._updateCityMode();
        this._refreshRoadState();

        const target = clamp(CFG.BASE_SPEED + this.dist * 0.02, CFG.BASE_SPEED * 0.8, this.dynamicSpeedCap);
        this.speed = lerp(this.speed, target, dt * 1.1);

        if(this.input.up()) this.speed = Math.min(this.dynamicSpeedCap + 45, this.speed + 140 * dt);
        if(this.input.down()) this.speed = Math.max(CFG.BASE_SPEED * 0.55, this.speed - 250 * dt);

        this.speed *= (1 - this.weather.rain * 0.03);
        this.speed = clamp(this.speed, CFG.BASE_SPEED * 0.52, this.dynamicSpeedCap + 60);

        this.dist += this.speed * dt;

        this.ecoTimer -= dt;
        if(this.ecoTimer <= 0) {
            this.ecoTimer = rand(8, 12);
            this._triggerEcosystemEvent();
        }

        this._updateDriverAssist(dt);

        this.buildings.update(dt);
        this.lamps.update(dt);
        this.player.update(dt);
        this.obstacles.update(dt);
        this.collectibles.update(dt);
        this.weather.update(dt);
        this.abilities.update(dt);
        this.particles.update(dt);
        this.popups.update(dt);
        this.hud.update(dt);

        for(let i=this.shockwaves.length-1; i>=0; i--) {
            this.shockwaves[i].r += 600 * dt;
            this.shockwaves[i].life -= dt;
            if(this.shockwaves[i].life <= 0) this.shockwaves.splice(i,1);
        }

        if(this.shake > 0) this.shake -= dt*5;

        if(this.input.consume(" ")) this.abilities.use();
        if(this.input.consume("tab")) this.abilities.next();
        for(let i=1;i<=6;i++) { if(this.input.consume(""+i)) this.abilities.select(i-1); }

        this._collisions();

        if(this.player.lives <= 0) this._gameOver();
    }

    _collisions() {
        const p = this.player;
        const hitScale = this.abilities.effects["squeeze"] > 0 ? 0.72 : 1;
        const pw = p.w * hitScale;
        const ph = p.h * hitScale;
        const pb = { x:p.x-pw/2, y:p.y-ph/2, w:pw, h:ph };

        for(let i=this.obstacles.list.length-1;i>=0;i--) {
            const o = this.obstacles.list[i];
            let ow = o.w;
            let oh = o.h;
            const sideCut = o.vehicle && o.cutInGrace > 0 && o.lateralSpeed > 80 && Math.abs(o.y - p.y) < 80;
            if(sideCut) {
                ow *= 0.72;
                oh *= 0.9;
            }

            const ob = { x:o.x-ow/2, y:o.y-oh/2, w:ow, h:oh };
            if(aabb(pb,ob)) {
                if(sideCut) {
                    const overlapX = Math.min(pb.x + pb.w, ob.x + ob.w) - Math.max(pb.x, ob.x);
                    const neededX = Math.min(pb.w, ob.w) * 0.45;
                    if(overlapX < neededX) continue;
                }

                if(p.hit()) {
                    this.particles.emit(o.x,o.y,14,{sx:90,sy:90,life:0.7,sz:4,color:"#ff6633",spread:12});
                    this.obstacles.list.splice(i,1);
                }
            }
        }

        for(let i=this.collectibles.list.length-1;i>=0;i--) {
            const c = this.collectibles.list[i];
            const cb = { x:c.x-c.sz/2, y:c.y-c.sz/2, w:c.sz, h:c.sz };
            if(aabb(pb,cb)) {
                this.collectibles.collect(c);
                this.collectibles.list.splice(i,1);
            }
        }
    }

    _render() {
        const ctx = this.ctx;
        ctx.clearRect(0,0,W,H);

        ctx.fillStyle = "#0a0a15";
        ctx.fillRect(0,0,W,H);

        ctx.save();
        const sway = Math.sin(this.dist*0.0008)*14 + Math.sin(this.dist*0.00047)*8;
        ctx.translate(sway, 0);
        if(this.shake > 0) {
            ctx.translate(
                (Math.random()-0.5)*this.shake*10,
                (Math.random()-0.5)*this.shake*10
            );
        }

        this.road.render(ctx);
        this.buildings.render(ctx);
        this.lamps.render(ctx);
        this._renderPuddles(ctx);
        this.obstacles.render(ctx);
        this.collectibles.render(ctx);
        this.player.render(ctx);
        this.particles.render(ctx);
        this.popups.render(ctx);

        for(const sw of this.shockwaves) {
            ctx.beginPath();
            ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI*2);
            ctx.lineWidth = 4 * sw.life;
            ctx.strokeStyle = `rgba(255, 255, 255, ${sw.life})`;
            ctx.stroke();
            
            ctx.beginPath();
            ctx.arc(sw.x, sw.y, sw.r*0.8, 0, Math.PI*2);
            ctx.lineWidth = 2 * sw.life;
            ctx.strokeStyle = `rgba(255, 215, 0, ${sw.life})`;
            ctx.stroke();
        }

        ctx.restore();

        this.weather.render(ctx);

        if(this.abilities.effects["shield"] > 0) {
            ctx.save();
            const px = this.player.x, py = this.player.y;
            ctx.translate(px, py);
            
            
            const t = Date.now() / 150;
            const r = this.player.w * 0.8 + Math.sin(t)*3;
            
            ctx.beginPath();
            for(let i=0; i<6; i++) {
                const a = i * Math.PI / 3 + t*0.5;
                ctx.lineTo(Math.cos(a)*r, Math.sin(a)*r);
            }
            ctx.closePath();
            
            ctx.fillStyle = "rgba(0, 229, 255, 0.15)";
            ctx.fill();
            ctx.strokeStyle = "rgba(0, 229, 255, 0.8)";
            ctx.lineWidth = 2;
            ctx.stroke();
            
            
            ctx.globalCompositeOperation = "lighter";
            const g = ctx.createRadialGradient(0,0,r*0.5, 0,0,r);
            g.addColorStop(0, "rgba(0, 229, 255, 0)");
            g.addColorStop(1, "rgba(0, 229, 255, 0.4)");
            ctx.fillStyle = g;
            ctx.fill();
            
            ctx.restore();
        }

        if(this.abilities.effects["radar"] > 0) {
            
            const scanY = (Date.now() / 2) % H;
            
            ctx.fillStyle = "rgba(0, 10, 30, 0.25)";
            ctx.fillRect(0,0,W,H);
            
            
            ctx.fillStyle = "rgba(0, 229, 255, 0.15)";
            ctx.fillRect(0, scanY, W, 30);
            ctx.fillStyle = "rgba(0, 229, 255, 0.4)";
            ctx.fillRect(0, scanY+14, W, 2);
            
            
            ctx.strokeStyle = "rgba(0,229,255,0.06)";
            ctx.lineWidth = 1.5;
            for(let y=0;y<H;y+=5) { 
                ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(W,y); ctx.stroke(); 
            }
            
            
            const smvg = ctx.createRadialGradient(W/2,H/2,H*0.2, W/2,H/2,H*0.8);
            smvg.addColorStop(0,"rgba(0,229,255,0)");
            smvg.addColorStop(1,"rgba(0,50,150,0.5)");
            ctx.fillStyle = smvg;
            ctx.fillRect(0,0,W,H);
        }

        this.hud.render(ctx);

        if(this.assistTimer > 0 && this.assistText) {
            const alpha = clamp(this.assistTimer / 0.3, 0, 1);
            const laneColor = this.assistLane === 0 ? "#4FC3F7" : (this.assistLane === 1 ? "#FFD54F" : "#81C784");
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.fillStyle = "rgba(6,10,16,0.78)";
            fillRoundRect(ctx, W/2 - 144, 84, 288, 32, 8);
            ctx.fillStyle = laneColor;
            ctx.font = "bold 14px Rajdhani, sans-serif";
            ctx.textAlign = "center";
            ctx.fillText(this.assistText, W/2, 105);
            ctx.restore();
        }

        const vg = ctx.createRadialGradient(W/2,H/2,H*0.35, W/2,H/2,H*0.75);
        vg.addColorStop(0,"rgba(0,0,0,0)");
        vg.addColorStop(1,"rgba(0,0,0,0.35)");
        ctx.fillStyle = vg;
        ctx.fillRect(0,0,W,H);
    }

    _renderPuddles(ctx) {
        for(const p of this.weather.puddles) {
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.scale(1, p.h/p.w);
            ctx.beginPath();
            ctx.arc(0, 0, p.w/2, 0, Math.PI*2);
            ctx.fillStyle = "rgba(40, 50, 60, 0.5)"; 
            ctx.fill();
            
            const grad = ctx.createLinearGradient(0, -p.w/2, 0, p.w/2);
            grad.addColorStop(0, "rgba(255,255,255,0.15)");
            grad.addColorStop(0.5, "rgba(255,255,255,0.0)");
            ctx.fillStyle = grad;
            ctx.fill();
            
            ctx.strokeStyle = "rgba(0,0,0,0.3)";
            ctx.lineWidth = 1;
            ctx.stroke();
            ctx.restore();
        }
    }

    _gameOver() {
        this.state = "gameover";
        const el = document.getElementById("finalStats");
        const s = (label, val) =>
            `<div class="stat"><div class="stat-label">${label}</div><div class="stat-value">${val}</div></div>`;
        el.innerHTML =
            s("Distance", Math.floor(this.dist)+"m") +
            s("Score", this.score) +
            s("Top Speed", Math.floor(this.speed)+" km/h") +
            s("Chai", this.collectibles.counts.chai) +
            s("Vada Pav", this.collectibles.counts.vadapav) +
            s("Coins", this.collectibles.counts.coin) +
            s("Fuel", this.collectibles.counts.fuel) +
            s("Snack", this.collectibles.counts.snack);
        document.getElementById("gameOverScreen").classList.remove("hidden");
    }
}


window.addEventListener("DOMContentLoaded", () => {
    const canvas = document.getElementById("gameCanvas");
    const touchControls = document.getElementById("touchControls");
    const powerBtn = document.getElementById("powerBtn");
    const nextPowerBtn = document.getElementById("nextPowerBtn");

    function fitCanvas() {
        const aspect = W / H;
        let cw = window.innerWidth, ch = window.innerHeight;
        if (cw / ch > aspect) { cw = ch * aspect; } else { ch = cw / aspect; }
        canvas.style.width  = Math.floor(cw) + "px";
        canvas.style.height = Math.floor(ch) + "px";
    }
    fitCanvas();
    window.addEventListener("resize", fitCanvas);

    const game = new Game(canvas);

    document.getElementById("startBtn").addEventListener("click", () => {
        document.getElementById("startScreen").classList.add("hidden");
        touchControls.classList.remove("hidden");
        game.start();
    });

    document.getElementById("restartBtn").addEventListener("click", () => {
        document.getElementById("gameOverScreen").classList.add("hidden");
        touchControls.classList.remove("hidden");
        game.start();
    });

    powerBtn.addEventListener("click", () => {
        if(game.state !== "playing") return;
        game.abilities.use();
    });

    nextPowerBtn.addEventListener("click", () => {
        if(game.state !== "playing") return;
        game.abilities.next();
    });
});

})();
