import { useEffect, useRef, useState } from 'react';

const prefersReducedMotion = () =>
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Anima un número desde su valor anterior hasta `target`. */
export const useCountUp = (target: number, duration = 700) => {
    const [value, setValue] = useState(0);
    const valueRef = useRef(0);

    useEffect(() => {
        const from = valueRef.current;
        const start = performance.now();
        const total = prefersReducedMotion() ? 0 : duration;
        let frame = 0;

        const tick = (now: number) => {
            const t = total === 0 ? 1 : Math.min(1, (now - start) / total);
            const eased = 1 - Math.pow(1 - t, 3);
            const next = Math.round(from + (target - from) * eased);
            valueRef.current = next;
            setValue(next);
            if (t < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, [target, duration]);

    return value;
};
