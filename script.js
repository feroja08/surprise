
const canvas = document.getElementById("matrix");
const ctx = canvas.getContext("2d");
const message = document.getElementById("message");

const image = new Image();

// More detailed ASCII shading
const chars = "@%#*+=-:. ";

const columns = 160;
const rows = 200;

let particles = [];
let rainDrops = [];
let startTime = 0;
let animationStarted = false;

const sampleCanvas = document.createElement("canvas");
sampleCanvas.width = columns;
sampleCanvas.height = rows;

const sampleCtx = sampleCanvas.getContext("2d", {
  willReadFrequently: true
});

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

window.addEventListener("resize", resizeCanvas);
resizeCanvas();

function getPortraitLayout() {
  const cell = Math.min(
    canvas.width / columns,
    canvas.height / rows
  );

  return {
    cell,
    left: (canvas.width - columns * cell) / 2,
    top: (canvas.height - rows * cell) / 2
  };
}

// Blue and purple colour palette
function getColor(brightness, x, y) {
  const mix = (x / columns + y / rows) / 2;

  const blue = [65, 175, 255];
  const purple = [190, 105, 255];

  const r = Math.round(
    blue[0] * (1 - mix) + purple[0] * mix
  );

  const g = Math.round(
    blue[1] * (1 - mix) + purple[1] * mix
  );

  const b = Math.round(
    blue[2] * (1 - mix) + purple[2] * mix
  );

  const intensity = 0.65 + (brightness / 255) * 0.65;

  return `rgb(
    ${Math.min(255, Math.round(r * intensity))},
    ${Math.min(255, Math.round(g * intensity))},
    ${Math.min(255, Math.round(b * intensity))}
  )`;
}

function createPortrait() {
  try {
    sampleCtx.fillStyle = "#03010b";
    sampleCtx.fillRect(0, 0, columns, rows);

    // Preserve the original image proportions
    const scale = Math.min(
      columns / image.naturalWidth,
      rows / image.naturalHeight
    );

    const width = image.naturalWidth * scale;
    const height = image.naturalHeight * scale;

    const x = (columns - width) / 2;
    const y = (rows - height) / 2;

    // Draw photo with enhanced contrast
    sampleCtx.filter = "contrast(1.4) brightness(1.08) saturate(0.8)";
    sampleCtx.drawImage(image, x, y, width, height);
    sampleCtx.filter = "none";

    const pixels = sampleCtx.getImageData(
      0, 0, columns, rows
    ).data;

    particles = [];

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < columns; col++) {
        const index = (row * columns + col) * 4;

        const r = pixels[index];
        const g = pixels[index + 1];
        const b = pixels[index + 2];

        let brightness =
          0.299 * r +
          0.587 * g +
          0.114 * b;

        // Stronger contrast to bring out facial features
        brightness = Math.max(
          0,
          Math.min(255, (brightness - 12) * 1.65)
        );

        const charIndex = Math.floor(
          (1 - brightness / 255) * (chars.length - 1)
        );

        particles.push({
          x: col,
          y: row,
          char: chars[charIndex],
          brightness,
          currentY: -Math.random() * rows,
          delay: Math.random() * 1200
        });
      }
    }

    rainDrops = Array.from(
      { length: columns },
      () => Math.random() * rows
    );

    startTime = performance.now();
    animationStarted = true;
    message.style.opacity = "0";

    requestAnimationFrame(animate);

  } catch (error) {
    console.error("Portrait error:", error);
    message.textContent = "Could not create portrait.";
    message.style.opacity = "1";
  }
}

function drawRain() {
  ctx.fillStyle = "#03010b";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const layout = getPortraitLayout();
  const { cell, left, top } = layout;

  ctx.font = `${Math.max(7, cell)}px monospace`;

  for (let i = 0; i < columns; i++) {
    const color = Math.random() > 0.5
      ? "#38bdf8"
      : "#a855f7";

    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 10;

    ctx.fillText(
      chars[Math.floor(Math.random() * chars.length)],
      left + i * cell,
      top + rainDrops[i] * cell
    );

    rainDrops[i] += 0.8 + Math.random();

    if (rainDrops[i] > rows) {
      rainDrops[i] = 0;
    }
  }

  ctx.shadowBlur = 0;
}

function animate(now) {
  if (!animationStarted) return;

  const elapsed = now - startTime;

  // Stage 1: Blue and purple digital rain
  if (elapsed < 3000) {
    drawRain();
    requestAnimationFrame(animate);
    return;
  }

  // Stage 2: Face forms from ASCII characters
  ctx.fillStyle = "#03010b";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const layout = getPortraitLayout();
  const { cell, left, top } = layout;

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `${Math.max(6, cell * 0.92)}px monospace`;

  let stillMoving = false;

  for (const p of particles) {
    const particleTime = elapsed - 3000 - p.delay;

    if (particleTime < 0) {
      stillMoving = true;
      continue;
    }

    p.currentY += (p.y - p.currentY) * 0.12;

    if (Math.abs(p.y - p.currentY) > 0.5) {
      stillMoving = true;
    } else {
      p.currentY = p.y;
    }

    const color = getColor(
      p.brightness,
      p.x,
      p.y
    );

    ctx.fillStyle = color;
    ctx.shadowColor = color;

    // Softer glow helps keep the face details visible
    ctx.shadowBlur = 1.5;

    ctx.fillText(
      p.char,
      left + (p.x + 0.5) * cell,
      top + (p.currentY + 0.5) * cell
    );
  }

  ctx.shadowBlur = 0;

  if (stillMoving) {
    requestAnimationFrame(animate);
  }
}

image.onload = createPortrait;

image.onerror = () => {
  message.textContent = "Cannot find portrait.jpg";
  message.style.opacity = "1";
};

image.src = "./portrait.jpg";
