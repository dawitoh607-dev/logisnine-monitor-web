// 빈 좌표가 숫자 0으로 바뀌어 지도에 표시되는 것을 방지한다.
export function toNumber(value) {
    if (value == null || String(value).trim() === "") return NaN;
    const number = Number(value);
    return Number.isFinite(number) ? number : NaN;
}

export function toInteger(value) {
    const parsed = Number.parseInt(value, 10);
    return Number.isFinite(parsed) ? parsed : 0;
}

// 서버에서 받은 문자를 HTML에 넣기 전에 특수문자를 변환한다.
export function escapeHtml(value) {
    return String(value ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}

export function formatEventTime(value) {
    const text = String(value ?? "");
    return text.length >= 16 ? text.substring(11, 16) : "--:--";
}

export function parseMapNumber(value) {
    const number = toNumber(value);
    return Number.isFinite(number) ? number : null;
}
