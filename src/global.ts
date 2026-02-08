import { Box, Entity, MouseButton } from "./types";
export const DEBUG = false;

export const mouseStates = new Map<MouseButton, boolean>();
export const mousePos: { x?: number; y?: number } = {};
export const entities = new Map<number, Entity>();

export const canvas = document.getElementById("canvas") as HTMLCanvasElement;
const canvasRect = canvas.getBoundingClientRect();

export const dpr = window.devicePixelRatio || 1;
canvas.width = Math.floor(canvasRect.width * dpr);
canvas.height = Math.floor(canvasRect.height * dpr);

export const ctx = canvas.getContext("2d") as CanvasRenderingContext2D;
ctx.translate(0.5, 0.5);
ctx.scale(dpr, dpr);
if (DEBUG) ctx.strokeStyle = "green";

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
