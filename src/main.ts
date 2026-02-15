import { listen } from "@tauri-apps/api/event";
import { mouseStates, mousePos, entities, canvas, ctx, dpr } from "./global";
import { MouseButton, Vector } from "./types";
import * as WALLPAPER from "./emojibounce";

let playing = true;
listen<boolean>("playing", (event) => {
  playing = event.payload;
  WALLPAPER.onPlay();
  if (playing) {
    lastTime = 0;
    requestAnimationFrame(step);
  }
});

listen<Vector>("mousemove", (event) => {
  mousePos.x = event.payload.x;
  mousePos.y = event.payload.y;

  WALLPAPER.onMouseMove();
});

listen<MouseButton>("mousedown", (event) => {
  mouseStates.set(event.payload, true);
  WALLPAPER.onMouseDown();
});
listen<MouseButton>("mouseup", (event) => {
  mouseStates.set(event.payload, false);
  WALLPAPER.onMouseUp();
});

let audio: number[] = [];
listen<number[]>("audio", (event) => {
  audio = event.payload;
});

WALLPAPER.onStart();

// Update entities
let lastTime = 0;
function step(currentTime: number) {
  if (lastTime === 0) lastTime = currentTime;
  const deltaTime = (currentTime - lastTime) / 10;
  lastTime = currentTime;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "black";

  entities.forEach((entity) => {
    const { position, velocity } = entity;

    position.x += velocity.x * deltaTime;
    position.y += velocity.y * deltaTime;

    WALLPAPER.onEntityUpdate(entity);
  });

  WALLPAPER.onUpdate();

  // Wallpaper Engine Audio Visualisation code (for testing)
  if (audio.length > 0) {
    const canvasWidth = canvas.width / dpr;
    const canvasHeight = canvas.height / dpr;

    var barWidth = Math.round((1.0 / 128.0) * canvasWidth);
    var halfCount = audio.length / 2;

    ctx.fillStyle = "red";
    for (var i = 0; i < halfCount; ++i) {
      var height = canvasHeight * Math.min(audio[i] / 2, 1);
      ctx.fillRect(barWidth * i, canvasHeight - height, barWidth, height);
    }
    ctx.fillStyle = "blue";
    for (var i = halfCount; i < audio.length; ++i) {
      var height = canvasHeight * Math.min(audio[191 - i] / 2, 1);
      ctx.fillRect(barWidth * i, canvasHeight - height, barWidth, height);
    }
  }

  if (playing) requestAnimationFrame(step);
}

// Start running
if (playing) requestAnimationFrame(step);
