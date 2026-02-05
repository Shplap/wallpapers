export class Vector {
  x = 0;
  y = 0;

  constructor(x = 0, y = 0) {
    this.x = x;
    this.y = y;
  }

  normalize() {
    const magnitude = Math.hypot(this.x, this.y);
    this.x /= magnitude;
    this.y /= magnitude;
    return this;
  }

  multiply(factor: number) {
    this.x *= factor;
    this.y *= factor;
    return this;
  }
}

export type Entity = {
  position: Vector;
  velocity: Vector;
};

export enum MouseButton {
  Left = "Left",
  Right = "Right",
  Middle = "Middle",
  Back = "Back",
  Forward = "Forward",
}

export type Box = {
  left: number;
  top: number;
  right: number;
  bottom: number;
};
