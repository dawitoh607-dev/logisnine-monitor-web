// 로그인 만료와 HTTP 오류를 모든 화면에서 동일하게 처리한다.
export async function fetchJson(url, options = {}) {
    const {headers, ...rest} = options;
    const response = await fetch(url, {
        ...rest,
        headers: {"Accept": "application/json", ...headers},
        cache: "no-store"
    });
    if (response.redirected && new URL(response.url, window.location.href).pathname.endsWith("/login")) {
        window.location.assign(response.url);
        throw new Error("로그인 세션이 만료되었습니다.");
    }
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.json();
}

export function shipmentUrl(shipmentId, endpoint = "") {
    return `/shipments/${encodeURIComponent(shipmentId)}${endpoint}`;
}

// 대시보드는 최근 측정값만, 상세와 리포트는 전체 측정값을 요청한다.
export function fetchReadings(shipmentId, loggerId, {recent = false, signal} = {}) {
    const endpoint = recent ? "/readings/recent" : "/readings";
    return fetchJson(shipmentUrl(shipmentId, endpoint) + "?" + new URLSearchParams({loggerId}), {signal});
}

export async function fetchRouteData(shipmentId) {
    return Promise.all([
        fetchJson(shipmentUrl(shipmentId, "/route")),
        fetchJson(shipmentUrl(shipmentId, "/map-alerts"))
    ]);
}

// 로거를 연달아 선택해도 마지막 요청의 응답만 그래프에 반영한다.
export function createLatestRequest() {
    let active = null;
    return {
        start() {
            active?.abort();
            const request = new AbortController();
            active = request;
            return {signal: request.signal, isCurrent: () => active === request && !request.signal.aborted};
        },
        cancel() {
            active?.abort();
            active = null;
        }
    };
}
