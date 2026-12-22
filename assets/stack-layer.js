// assets/stack-layer.js — generated ES module mirror of assets/stack-layer.ts.
// Identical behaviour; kept on disk so browser pages can import it
// directly without a TypeScript build step (this site ships zero tooling).

export class StackLayer {
  constructor(maxDepth) {
    if (!Number.isInteger(maxDepth) || maxDepth <= 0) {
      throw new Error(`StackLayer: maxDepth must be a positive integer, got ${maxDepth}`);
    }
    this.layers = [];
    this.maxDepth = maxDepth;
  }
  get depth()    { return this.layers.length; }
  get isEmpty()  { return this.depth === 0; }
  push(layer) {
    if (this.depth >= this.maxDepth) {
      throw new RangeError(
        `StackLayer overflow: cannot push, depth ${this.depth} already at max ${this.maxDepth}`
      );
    }
    this.layers.push(layer);
  }
  pop() {
    if (this.isEmpty) {
      throw new RangeError(`StackLayer underflow: cannot pop from an empty stack`);
    }
    return this.layers.pop();
  }
  peek()        { return this.isEmpty ? null : this.layers[this.depth - 1]; }
  clear()       { this.layers = []; }
}
