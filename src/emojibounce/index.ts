import { Box, Entity, MouseButton, Vector } from "../types";
import {
  DEBUG,
  mouseStates,
  mousePos,
  entities,
  canvas,
  ctx,
  dpr,
  drawBox,
} from "../main";

interface EmojiEntity extends Entity {
  content: string;
  metrics: TextMetrics;
  inMouseBox: boolean;
}

const light = document.getElementById("light") as HTMLDivElement;
const emojis: string[] = ["💀", "🥀", "🔥"];

let mouseBoxCollisions = false;
let mouseBoxCollisionsTimeout: number | null = null;
const mouseBox: {
  left?: number;
  top?: number;
  right?: number;
  bottom?: number;
} = {};

export function onPlay() {
  light.style.opacity = "0";
}

function isInside(a: Box, b: Box) {
  return (
    a.left >= b.left &&
    a.top >= b.top &&
    a.right <= b.right &&
    a.bottom <= b.bottom
  );
}

export function onMouseMove() {
  if (mouseStates.get(MouseButton.Left)) {
    if (mouseBoxCollisionsTimeout) {
      clearTimeout(mouseBoxCollisionsTimeout);
      mouseBoxCollisionsTimeout = null;
    }
    mouseBoxCollisions = false;

    if (!mouseBox.left || !mouseBox.top) {
      mouseBox.left = mousePos.x;
      mouseBox.top = mousePos.y;
    } else {
      mouseBox.right = mousePos.x;
      mouseBox.bottom = mousePos.y;
    }

    mouseBoxCollisionsTimeout = setTimeout(() => {
      mouseBoxCollisions = true;
      mouseBoxCollisionsTimeout = null;

      entities.forEach((entity) => {
        const { position, metrics } = entity as EmojiEntity;

        const collisionBox: Box = {
          left: position.x - metrics.actualBoundingBoxLeft,
          top: position.y - metrics.actualBoundingBoxAscent,
          right: position.x + metrics.actualBoundingBoxRight,
          bottom: position.y + metrics.actualBoundingBoxDescent,
        };

        if (isInside(collisionBox, mouseBox as Box))
          (entity as EmojiEntity).inMouseBox = true;
      });
    }, 50);
  }

  light.style.opacity = "1";
  light.style.setProperty("--x", `${mousePos.x}px`);
  light.style.setProperty("--y", `${mousePos.y}px`);
}

export function onMouseDown() {
  if (!mouseBox.left || !mouseBox.top) {
    mouseBox.left = mousePos.x;
    mouseBox.top = mousePos.y;
  } else {
    mouseBox.right = mousePos.x;
    mouseBox.bottom = mousePos.y;
  }
}

export function onMouseUp() {
  mouseBox.left = undefined;
  mouseBox.top = undefined;
  mouseBox.right = undefined;
  mouseBox.bottom = undefined;

  entities.forEach((entity) => {
    (entity as EmojiEntity).inMouseBox = false;
  });
}

export function onStart() {
  for (let i = 0; i < 100; i++) {
    const content = emojis[Math.floor(Math.random() * emojis.length)];
    const metrics = ctx.measureText(content);

    const position = new Vector(
      Math.random() *
        (window.innerWidth -
          (metrics.actualBoundingBoxLeft + metrics.actualBoundingBoxRight)) +
        metrics.actualBoundingBoxLeft,
      Math.random() *
        (window.innerHeight -
          metrics.actualBoundingBoxDescent -
          metrics.actualBoundingBoxAscent) +
        metrics.actualBoundingBoxAscent,
    );
    const velocity = new Vector(
      Math.random() - 0.5,
      Math.random() - 0.5,
    ).normalize();

    entities.set(entities.size, {
      content,
      metrics,
      position,
      velocity,
      inMouseBox: false,
    } as EmojiEntity);
  }
}

export function onEntityUpdate(entity: Entity) {
  const { content, position, metrics } = entity as EmojiEntity;

  const collisionBox: Box = {
    left: position.x - metrics.actualBoundingBoxLeft,
    top: position.y - metrics.actualBoundingBoxAscent,
    right: position.x + metrics.actualBoundingBoxRight,
    bottom: position.y + metrics.actualBoundingBoxDescent,
  };

  handleCollisions(entity, collisionBox, mouseBox as Box);

  if (DEBUG) drawBox(collisionBox);
  ctx.fillText(content, position.x, position.y);
}

function handleCollisions(entity: Entity, collisionBox: Box, mouseBox: Box) {
  const { position, velocity, metrics } = entity as EmojiEntity;
  const bounds = (entity as EmojiEntity).inMouseBox
    ? mouseBox
    : {
        top: 0,
        bottom: canvas.height / dpr,
        left: 0,
        right: canvas.width / dpr,
      };

  // Bounce inside box
  if (collisionBox.top < bounds.top) {
    velocity.y = Math.abs(velocity.y);
    position.y =
      bounds.top +
      metrics.actualBoundingBoxAscent +
      metrics.actualBoundingBoxDescent;
  } else if (collisionBox.bottom > bounds.bottom) {
    velocity.y = -Math.abs(velocity.y);
    position.y = bounds.bottom - metrics.actualBoundingBoxDescent;
  } else if (collisionBox.left < bounds.left) {
    velocity.x = Math.abs(velocity.x);
    position.x = bounds.left;
  } else if (collisionBox.right > bounds.right) {
    velocity.x = -Math.abs(velocity.x);
    position.x = bounds.right - metrics.width;
  }

  // Bounce outside mouseBox
  if (mouseBoxCollisions && !(entity as EmojiEntity).inMouseBox) {
    if (
      collisionBox.bottom >= mouseBox.top &&
      collisionBox.top < mouseBox.top &&
      collisionBox.left < mouseBox.right &&
      collisionBox.right > mouseBox.left
    ) {
      velocity.y = -Math.abs(velocity.y);
      position.y = mouseBox.top - metrics.actualBoundingBoxDescent;
    } else if (
      collisionBox.top <= mouseBox.bottom &&
      collisionBox.bottom > mouseBox.bottom &&
      collisionBox.left < mouseBox.right &&
      collisionBox.right > mouseBox.left
    ) {
      velocity.y = Math.abs(velocity.y);
      position.y =
        mouseBox.bottom +
        metrics.actualBoundingBoxAscent +
        metrics.actualBoundingBoxDescent;
    } else if (
      collisionBox.right >= mouseBox.left &&
      collisionBox.left < mouseBox.left &&
      collisionBox.top < mouseBox.bottom &&
      collisionBox.bottom > mouseBox.top
    ) {
      velocity.x = -Math.abs(velocity.x);
      position.x = mouseBox.left - metrics.actualBoundingBoxRight;
    } else if (
      collisionBox.left <= mouseBox.right &&
      collisionBox.right > mouseBox.right &&
      collisionBox.top < mouseBox.bottom &&
      collisionBox.bottom > mouseBox.top
    ) {
      velocity.x = Math.abs(velocity.x);
      position.x = mouseBox.right;
    }
  }
}

export function onUpdate() {
  if (DEBUG)
    if (mouseBox.left && mouseBox.top && mouseBox.right && mouseBox.bottom)
      drawBox(mouseBox as Box);
}
