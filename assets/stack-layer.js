// assets/stack-layer.js — generated ES module mirror of assets/stack-layer.ts.
// Identical behaviour in hard mode and soft mode; kept on disk so
// browser pages can import it directly with no TypeScript build step.

export class StackLayer {
  constructor(maxDepth, softMode = false) {
    if (!Number.isInteger(maxDepth) || maxDepth <= 0) {
      throw new Error(`StackLayer: maxDepth must be a positive integer, got ${maxDepth}`);
    }
    this.layers = [];
    this.maxDepth = maxDepth;
    this.softMode = softMode;
  }
  get depth()   { return this.layers.length; }
  get isEmpty() { return this.depth === 0; }
  push(layer) {
    if (this.depth >= this.maxDepth) {
      return this.deny(`overflow: depth ${this.depth} already at max ${this.maxDepth}`);
    }
    this.layers.push(layer);
    return true;
  }
  pop() {
    if (this.isEmpty) {
      this.deny(`underflow: cannot pop from an empty stack`);
      return null;
    }
    return this.layers.pop();
  }
  peek()  { return this.isEmpty ? null : this.layers[this.depth - 1]; }
  clear() { this.layers = []; }
  deny(reason) {
    if (this.softMode) {
      console.warn(`StackLayer ${reason} — refused, stack untouched`);
      return false;
    }
    throw new RangeError(`StackLayer ${reason}`);
  }
}
