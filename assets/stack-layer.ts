// assets/stack-layer.ts — generic, depth-bounded stack layer (soft mode aware)
//
// StackLayer<T> wraps a regular array as a bounded stack with overflow
// / underflow guards. By default the guards throw RangeError. Set the
// second constructor argument `softMode = true` to instead log a
// warning and return a boolean so callers can recover without a
// try/catch:
//
//     const s = new StackLayer<Token>(64, true);
//     if (!s.push(next)) {  // noisy warning was already emitted
//       // try a smaller recovery branch
//     }
//
// push returns boolean; pop returns T | null (signals empty).
// peek and clear are the always-safe paths and never log.
//
// All guard failures throw RangeError in hard mode so callers can
// distinguish them from type errors via instanceof.

export class StackLayer<T> {
  private layers: T[] = [];
  private readonly maxDepth: number;
  private readonly softMode: boolean;

  constructor(maxDepth: number, softMode = false) {
    if (!Number.isInteger(maxDepth) || maxDepth <= 0) {
      throw new Error(`StackLayer: maxDepth must be a positive integer, got ${maxDepth}`);
    }
    this.maxDepth = maxDepth;
    this.softMode = softMode;
  }

  get depth(): number   { return this.layers.length; }
  get isEmpty(): boolean { return this.depth === 0; }

  push(layer: T): boolean {
    if (this.depth >= this.maxDepth) {
      return this.deny(
        `overflow: depth ${this.depth} already at max ${this.maxDepth}`
      );
    }
    this.layers.push(layer);
    return true;
  }

  pop(): T | null {
    if (this.isEmpty) {
      this.deny(`underflow: cannot pop from an empty stack`);
      return null;
    }
    return this.layers.pop() as T;
  }

  peek(): T | null {
    return this.isEmpty ? null : this.layers[this.depth - 1];
  }

  clear(): void { this.layers = []; }

  private deny(reason: string): boolean {
    if (this.softMode) {
      console.warn(`StackLayer ${reason} — refused, stack untouched`);
      return false;
    }
    throw new RangeError(`StackLayer ${reason}`);
  }
}
