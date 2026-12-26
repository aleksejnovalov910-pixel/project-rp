<script>
    import { onMount, onDestroy } from 'svelte';
    import { executeClient } from 'api/rage';

    let canvasDraw;
    let canvasAfter;
    let markerEl;

    let points = [];
    let step = 0;
    const count = 20;

    const SHIRT_SVG_PATH =
        "M772.037 153.904C770.447 149.441 767.138 145.772 762.828 143.773L615.453 75.7395C584.104 65.1198 552.166 56.7314 519.918 50.6002C518.783 50.3779 517.653 50.2707 516.538 50.2707C508.555 50.2707 501.407 55.7819 499.628 63.8643C487.852 115.707 441.96 154.521 386.497 154.521C331.037 154.521 285.143 115.71 273.369 63.8643C271.57 55.7819 264.434 50.2707 256.456 50.2707C255.342 50.2707 254.212 50.3779 253.077 50.6002C220.831 56.7314 188.894 65.1198 157.495 75.7395L10.1724 143.771C5.83557 145.769 2.5032 149.439 0.988719 153.901C-0.57807 158.416 -0.295577 163.289 1.91205 167.547L65.8915 293.811C68.8864 299.803 74.9783 303.4 81.4233 303.4C83.0869 303.4 84.774 303.159 86.4376 302.66L157.498 281.598V705.259C157.498 714.88 165.347 722.727 174.994 722.727H598.009C607.629 722.727 615.455 714.877 615.455 705.259V281.604L686.565 302.665C688.229 303.165 689.913 303.405 691.574 303.405C698.006 303.405 704.074 299.809 707.111 293.816L771.114 167.552C773.269 163.291 773.578 158.418 772.037 153.904Z";

    const SHIRT_CANVAS_OFFSET_X = 121.5;
    const SHIRT_CANVAS_OFFSET_Y = 120;
    const SHIRT_VIEWBOX = 773;
    const SHIRT_DISPLAY = 600;

    let failTimer;

    const getRndInteger = (a, b) => Math.floor(Math.random() * (b - a)) + a;

    const canvasToShirtCoords = (cx, cy) => {
        return {
            x: (cx + SHIRT_CANVAS_OFFSET_X) * SHIRT_VIEWBOX / SHIRT_DISPLAY,
            y: (cy + SHIRT_CANVAS_OFFSET_Y) * SHIRT_VIEWBOX / SHIRT_DISPLAY,
        };
    };

    const createShirtHitTester = () => {
        const canvas = document.createElement("canvas");
        canvas.width = SHIRT_VIEWBOX;
        canvas.height = SHIRT_VIEWBOX;
        const ctx = canvas.getContext("2d");
        const path = new Path2D(SHIRT_SVG_PATH);
        return function (cx, cy, margin) {
            margin = margin || 0;
            const c = canvasToShirtCoords(cx, cy);
            if (!ctx.isPointInPath(path, c.x, c.y)) return false;
            if (margin <= 0) return true;
            const m = margin * SHIRT_VIEWBOX / SHIRT_DISPLAY;
            return (
                ctx.isPointInPath(path, c.x - m, c.y) &&
                ctx.isPointInPath(path, c.x + m, c.y) &&
                ctx.isPointInPath(path, c.x, c.y - m) &&
                ctx.isPointInPath(path, c.x, c.y + m)
            );
        };
    };

    const applyShirtClip = (ctx) => {
        ctx.save();
        ctx.setTransform(
            SHIRT_DISPLAY / SHIRT_VIEWBOX,
            0,
            0,
            SHIRT_DISPLAY / SHIRT_VIEWBOX,
            -SHIRT_CANVAS_OFFSET_X,
            -SHIRT_CANVAS_OFFSET_Y
        );
        ctx.clip(new Path2D(SHIRT_SVG_PATH));
        ctx.setTransform(1, 0, 0, 1, 0, 0);
    };

    const finish = (success) => {
        if (failTimer) clearTimeout(failTimer);
        executeClient("client.demorgan.seamstress.finish", success);
    };

    onMount(() => {
        const sqrt = Math.sqrt;
        const pow = Math.pow;
        const w = 357;
        const h = 441;
        const pointR = 20;
        const minDist = 15;
        const ctx = canvasDraw.getContext("2d");
        const ctxAfter = canvasAfter.getContext("2d");
        const isInsideShirt = createShirtHitTester();
        const labelFont = "500 15px Montserrat, sans-serif";

        const drawLine = (x1, y1, x2, y2) => {
            ctxAfter.beginPath();
            ctxAfter.setLineDash([3, 3]);
            ctxAfter.strokeStyle = "#fff";
            ctxAfter.lineWidth = 2;
            ctxAfter.moveTo(x1, y1);
            ctxAfter.lineTo(x2, y2);
            ctxAfter.stroke();
        };

        const drawPoint = (x, y, r) => {
            ctx.beginPath();
            ctx.arc(x, y, r, 0, 2 * Math.PI, false);
            ctx.fillStyle = "rgba(146, 158, 218, 0.3)";
            ctx.fill();
            ctx.setLineDash([]);
            ctx.lineWidth = 0;
            ctx.strokeStyle = "transparent";
            ctx.stroke();
        };

        const drawLabel = (x, y, text) => {
            ctx.font = labelFont;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillStyle = "#fff";
            ctx.fillText(text, x, y);
        };

        for (let i = 0; i < count; i++) {
            let placed = false;
            let tries = 1000;
            while (!placed && tries > 0) {
                tries--;
                const p = {
                    index: i,
                    x: getRndInteger(pointR + 4, w - pointR - 4),
                    y: getRndInteger(pointR + 4, h - pointR - 4),
                    selected: false,
                };
                if (!isInsideShirt(p.x, p.y, pointR)) continue;
                let ok = true;
                for (const q of points) {
                    if (sqrt(pow(q.x - p.x, 2) + pow(q.y - p.y, 2)) < 4.5 * minDist) {
                        ok = false;
                        break;
                    }
                }
                if (ok) {
                    points.push(p);
                    placed = true;
                }
            }
            if (!placed) {
                outer: for (let y = pointR + 8; y < h - pointR - 8; y += 10) {
                    for (let x = pointR + 8; x < w - pointR - 8; x += 10) {
                        if (!isInsideShirt(x, y, pointR)) continue;
                        let ok = true;
                        for (const q of points) {
                            if (sqrt(pow(q.x - x, 2) + pow(q.y - y, 2)) < 3 * minDist) {
                                ok = false;
                                break;
                            }
                        }
                        if (ok) {
                            points.push({ index: i, x: x, y: y, selected: false });
                            placed = true;
                            break outer;
                        }
                    }
                }
            }
        }

        const reset = () => {
            step = 0;
            markerEl.style.display = "none";
            ctx.save();
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.clearRect(0, 0, w, h);
            ctx.restore();
            ctxAfter.save();
            ctxAfter.setTransform(1, 0, 0, 1, 0, 0);
            ctxAfter.clearRect(0, 0, w, h);
            ctxAfter.restore();
            applyShirtClip(ctx);
            applyShirtClip(ctxAfter);
            points.forEach((p) => {
                p.selected = false;
                drawPoint(p.x, p.y, pointR);
                drawLabel(p.x, p.y, p.index + 1 + "");
            });
            ctx.restore();
            ctxAfter.restore();
        };

        document.fonts.load(labelFont).then(reset).catch(reset);

        const onClick = (ev) => {
            const rect = ev.target.getBoundingClientRect();
            const mx = ev.clientX - rect.left;
            const my = ev.clientY - rect.top;
            let best = pointR;
            let hit = null;
            for (const p of points) {
                const d = sqrt(pow(p.x - mx, 2) + pow(p.y - my, 2));
                if (d < best) {
                    best = d;
                    hit = p;
                }
            }
            if (!hit) return;
            if (hit.selected) {
                hit.selected = false;
                markerEl.style.display = "none";
                return;
            }
            const prev = points.find((p) => p.selected);
            if (prev) {
                if (hit.index - 1 === prev.index && step === prev.index) {
                    prev.selected = false;
                    markerEl.style.display = "none";
                    applyShirtClip(ctxAfter);
                    drawLine(prev.x, prev.y, hit.x, hit.y);
                    ctxAfter.restore();
                    step++;
                    if (step >= count - 1) return finish(true);
                } else {
                    reset();
                }
                return;
            }
            hit.selected = true;
            markerEl.style.left = hit.x - 2 * pointR + 152 + "px";
            markerEl.style.top = hit.y - 2 * pointR + 150 + "px";
            markerEl.style.display = "block";
        };

        canvasDraw.addEventListener("click", onClick);
        
        failTimer = setTimeout(() => finish(false), 65000);

        return () => {
            canvasDraw.removeEventListener("click", onClick);
            if (failTimer) clearTimeout(failTimer);
        };
    });
</script>

<div class="prison-seamstress-bg">
    <div id="prisonSeamstressGame" class="jobsGame-outer">
        <div style="position: relative;">
            <img src="images/prison_seamstress/seamstress-shirt.svg" alt="футболка" width="600" height="600" style="display:block;">
            <canvas bind:this={canvasAfter} id="prisonSeamstressDrawAfter" height="441" width="357" style="height: 441px; width: 357px; position: absolute; top: 120px; left: 50%; transform: translate(-50%, 0);"></canvas>
            <canvas bind:this={canvasDraw} id="prisonSeamstressDraw" height="441" width="357" style="height: 441px; width: 357px; position: absolute; top: 120px; left: 50%; transform: translate(-50%, 0);"></canvas>
            <div bind:this={markerEl} id="prisonSeamstressMarker" style="height: 15px; width: 15px; position: absolute; top: 0px; left: 0px; transform: translate(-50%, -50%); display: none; background: red; border-radius: 50%; pointer-events: none;"></div>
        </div>
    </div>
</div>

<style>
    @import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@500&display=swap');

    .prison-seamstress-bg {
        position: absolute;
        width: 100%;
        height: 100%;
        left: 0;
        top: 0;
        background: transparent;
        font-family: "Montserrat", sans-serif;
    }
    .jobsGame-outer {
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translateX(-50%) translateY(-50%);
    }
</style>
