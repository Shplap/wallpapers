import { listen } from "@tauri-apps/api/event";
import { mouseStates, mousePos, entities, canvas, ctx } from "./global";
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

WALLPAPER.onStart();

// Update entities
let lastTime = 0;
function step(currentTime: number) {
  if (lastTime === 0) lastTime = currentTime;
  const deltaTime = (currentTime - lastTime) / 10;
  lastTime = currentTime;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  entities.forEach((entity) => {
    const { position, velocity } = entity;

    position.x += velocity.x * deltaTime;
    position.y += velocity.y * deltaTime;

    WALLPAPER.onEntityUpdate(entity);
  });

  WALLPAPER.onUpdate();

  if (playing) requestAnimationFrame(step);
}

// Start running
if (playing) requestAnimationFrame(step);
