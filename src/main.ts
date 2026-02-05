import { listen } from "@tauri-apps/api/event";
import { Box, Entity, MouseButton, Vector } from "./types";
import {
  onPlay,
  onMouseMove,
  onMouseDown,
  onMouseUp,
  onStart,
  onEntityUpdate,
  onUpdate,
} from "./emojibounce";
export const DEBUG = false;

let playing = true;
listen<boolean>("playing", (event) => {
  playing = event.payload;
  onPlay();
  if (playing) {
    lastTime = 0;
    requestAnimationFrame(step);
  }
});

export const mousePos: { x?: number; y?: number } = {};

listen<Vector>("mousemove", (event) => {
  mousePos.x = event.payload.x;
  mousePos.y = event.payload.y;

  onMouseMove();
});

export const mouseStates = new Map<MouseButton, boolean>();
listen<MouseButton>("mousedown", (event) => {
  mouseStates.set(event.payload, true);
  onMouseDown();
});
listen<MouseButton>("mouseup", (event) => {
  mouseStates.set(event.payload, false);
  onMouseUp();
});

export const entities = new Map<number, Entity>();

export const canvas = document.getElementById("canvas") as HTMLCanvasElement;
const canvasRect = canvas.getBoundingClientRect();
export const dpr = window.devicePixelRatio || 1;
canvas.width = Math.floor(canvasRect.width * dpr);
canvas.height = Math.floor(canvasRect.height * dpr);

export const ctx = canvas.getContext("2d") as CanvasRenderingContext2D;
ctx.scale(dpr, dpr);
ctx.font = "1em serif";
if (DEBUG) ctx.strokeStyle = "green";

onStart();

export function drawBox(box: Box, fill = false) {
  ctx.beginPath();
  ctx.moveTo(box.left, box.top);
  ctx.lineTo(box.right, box.top);
  ctx.lineTo(box.right, box.bottom);
  ctx.lineTo(box.left, box.bottom);
  ctx.closePath();

  if (fill) ctx.fill();
  ctx.stroke();
}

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

    onEntityUpdate(entity);
  });

  onUpdate();

  if (playing) requestAnimationFrame(step);
}

// Start running
if (playing) requestAnimationFrame(step);
