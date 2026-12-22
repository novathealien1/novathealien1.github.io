// assets/stack-layer/StackLayer.java
// JavaBean port of the v1.1 StackLayer<T> TS/JS asset.
// Reference impl lives in /assets/stack-layer/{ts,js}; this file
// is kept on disk for Android/Java consumers.
//
// Differences from the TS/JS original:
//   - No-arg constructor sets defaults (maxDepth = 20, softMode = true)
//     so the class satisfies the JavaBean convention.
//   - maxDepth setter re-validates against <= 0 (constructor guard
//     repeats when fields flip via setters).
//   - pop returns T (and may return null in soft mode once softMode
//     changes from true to false). Refactor to T | null if you
//     upgrade to a Java version that supports union return types.
//   - hard-mode deny throws StackOverflowError so that overflow is
//     distinguishable from IllegalStateException at the call site.

// Decompile guard stripped — put this in your own package.
import java.util.ArrayList;
import java.util.List;

public class StackLayer<T> {
    private int maxDepth;
    private boolean softMode;
    private final List<T> layers = new ArrayList<>();

    public StackLayer() {
        this.maxDepth = 20;
        this.softMode = true;
    }

    public StackLayer(int maxDepth, boolean softMode) {
        if (maxDepth <= 0) {
            throw new IllegalArgumentException("maxDepth must be positive: " + maxDepth);
        }
        this.maxDepth = maxDepth;
        this.softMode = softMode;
    }

    public int getMaxDepth() { return maxDepth; }
    public void setMaxDepth(int maxDepth) {
        if (maxDepth <= 0) throw new IllegalArgumentException("maxDepth must be positive");
        this.maxDepth = maxDepth;
    }
    public boolean isSoftMode() { return softMode; }
    public void setSoftMode(boolean softMode) { this.softMode = softMode; }
    public int getDepth() { return layers.size(); }
    public boolean isEmpty() { return layers.isEmpty(); }

    public boolean push(T layer) {
        if (layers.size() >= maxDepth) {
            return deny("overflow: depth " + layers.size() + " at max " + maxDepth);
        }
        layers.add(layer);
        return true;
    }

    public T pop() {
        if (layers.isEmpty()) {
            deny("underflow: cannot pop from empty stack");
            return null;
        }
        return layers.remove(layers.size() - 1);
    }

    public T peek() {
        return layers.isEmpty() ? null : layers.get(layers.size() - 1);
    }

    public void clear() { layers.clear(); }

    private boolean deny(String reason) {
        if (softMode) {
            System.err.println("StackLayer " + reason + " — refused, stack untouched");
            return false;
        }
        throw new StackOverflowError(reason);
    }
}
