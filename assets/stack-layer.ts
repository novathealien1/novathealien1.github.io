// assets/stack-layer.ts — generic, depth-bounded stack layer
//
// StackLayer<T> wraps a regular array as a bounded stack with explicit
// overflow / underflow guards. Use it for render-tree DFS, parser
// recursion depth, or token-stream scope markers where a runaway loop
// would otherwise blow the host's call stack.
//
// All guard failures throw RangeError so callers can distinguish them
// from type errors. peek() and clear() are the safe-only paths.

export class StackLayer<T> {
  private layers: T[] = [];
  private readonly maxDepth: number;

  constructor(maxDepth: number) {
    if (!Number.isInteger(maxDepth) || maxDepth <= 0) {
      throw new Error(`StackLayer: maxDepth must be a positive integer, got ${maxDepth}`);
    }
    this.maxDepth = maxDepth;
  }

  get depth(): number { return this.layers.length; }

  get isEmpty(): boolean { return this.depth === 0; }

  push(layer: T): void {
    if (this.depth >= this.maxDepth) {
      throw new RangeError(
        `StackLayer overflow: cannot push, depth ${this.depth} already at max ${this.maxDepth}`
      );
    }
    this.layers.push(layer);
  }

  pop(): T {
    if (this.isEmpty) {
      throw new RangeError(`StackLayer underflow: cannot pop from an empty stack`);
    }
    return this.layers.pop() as T;
  }

  peek(): T | null {
    return this.isEmpty ? null : this.layers[this.depth - 1];
  }

  clear(): void { this.layers = []; }
}
