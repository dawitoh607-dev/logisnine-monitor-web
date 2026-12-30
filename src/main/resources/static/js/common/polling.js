// 탭이 숨겨진 동안 갱신을 멈추고 다시 보이면 즉시 실행한다.
export function startPolling(refresh, intervalMs = 60_000) {
    let running = false;
    let stopped = false;
    async function run() {
        if (running || stopped || document.visibilityState !== "visible") return;
        running = true;
        try {
            await refresh();
        } finally {
            running = false;
        }
    }
    const timer = window.setInterval(run, intervalMs);
    document.addEventListener("visibilitychange", run);
    return () => {
        stopped = true;
        window.clearInterval(timer);
        document.removeEventListener("visibilitychange", run);
    };
}
