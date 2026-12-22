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
