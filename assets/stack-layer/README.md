# StackLayer API

`assets/stack-layer.ts` ships a depth-bounded generic stack. The browser-loadable mirror is `assets/stack-layer.js`. Both are also part of the v1.1 release tagged in the library catalog.

## Construction

```ts
import { StackLayer } from "./assets/stack-layer.js";

const s       = new StackLayer<T>(64);         // hard mode — throws RangeError
const soft    = new StackLayer<T>(64, true);   // soft mode — warn + return
```

`maxDepth` is required, must be a positive integer. The constructor rejects `0`, negatives, fractions, `NaN`, `Infinity`, and non-numbers with a plain `Error`.

## Methods

| method | returns | what it does |
| --- | --- | --- |
| `get depth()` | `number` |  current depth, 0 when empty |
| `get isEmpty()` | `boolean` | `depth === 0`                    |
| `push(layer)` *hard*  | `boolean` (true on success) | pushes; on overflow throws `RangeError('StackLayer overflow: depth N already at max M')` |
| `push(layer)` *soft*  | `boolean` | pushes; on overflow logs `console.warn('StackLayer overflow: ... refused, stack untouched')` then returns `false`. Stack is unchanged. |
| `pop()` *hard*  | `T` | pops; on empty throws `RangeError('StackLayer underflow: cannot pop from an empty stack')` |
| `pop()` *soft*  | `T \| null` | pops; on empty warns, returns `null`. |
| `peek()` | `T \| null` | top of stack, `null` when empty, no warn, no throw |
| `clear()` | `void` | drain to depth 0, no warn, no throw |

## Ergonomics

- The same class supports both modes; choose per instance, not per call site.
- Hard mode and soft mode can coexist; failed pushes on the soft sibling warn without ever throwing, while the hard sibling throws cleanly.
- `peek()` and `clear()` are always silent so they're safe for diagnostics.

## Use cases

| scenario | recommended mode |
| --- | --- |
| parser recursion (fail fast on bad input)         | hard |
| render-tree DFS with bounded search budget        | soft |
| undo-stacks, history buffers                      | either; soft avoids throw on accidental overflow |
| cache ring buffer that just empties on overflow  | soft |

## Java port

`assets/stack-layer/StackLayer.java` mirrors the TypeScript reference for Android/JVM consumers. Same v1.1 semantics, with JavaBean-friendly additions:

- **no-arg constructor** sets defaults (`maxDepth = 20`, `softMode = true`) so the class is also usable from a bean factory or a reflection-driven loader.
- bean `getMaxDepth` / `setMaxDepth` re-runs the constructor guard so `setMaxDepth(0)` or `setMaxDepth(-1)` continue to throw `IllegalArgumentException`. SoftMode is a plain setter.
- `depth()` and `isEmpty()` are public methods (Java equivalent of the TS getters).
- `push` returns `boolean`. In hard mode the deny path throws `StackOverflowError`; in soft mode it logs to `System.err` and returns `false`.
- `peek()` returns `T | null` (`T` boxed; `null` on empty).
- `pop()` returns `T`; in soft mode `null` on empty, in hard mode throws `StackOverflowError("StackLayer underflow: ...")`.
- `clear()` drains without logging.

JVM can run it; Pages can't, so there's no in-repo live demo. Copy the file into any package and call it the same way as the TS/JS asset:

```java
StackLayer<String> hard  = new StackLayer<>(64, false);
StackLayer<String> soft  = new StackLayer<>(64, true);
hard.push("x");   // pops on overflow as StackOverflowError
soft.push("x");  // soft → logs + returns false on overflow
```

## Files

| path | size | purpose |
| --- | --- | --- |
| `assets/stack-layer.ts`     | 1.4 kB | canonical TS source  |
| `assets/stack-layer.js`     | 1.5 kB | browser-loadable ESM mirror |
| `assets/stack-layer/StackLayer.java` | 1.6 kB | Java port           |
| `assets/stack-layer/README.md`       | ~2 kB | this doc            |
| `stacklayer.html`          | 7 kB  | live browser demo    |
