import {escapeHtml, toNumber} from "./common/format.js";

const service = typeof kakao !== "undefined" && kakao.maps?.services?.Places
    ? new kakao.maps.services.Places() : null;
const requestVersions = {departure: 0, destination: 0};

// 출발지와 도착지 검색 결과가 서로 섞이지 않도록 요청 순서를 따로 기록한다.
function searchLocation(type, label) {
    const keyword = document.getElementById(type + "Keyword").value.trim();
    if (!keyword) {
        alert(label + "를 입력해 주세요.");
        return;
    }
    if (!service) {
        alert("장소 검색 서비스를 불러오지 못했습니다.");
        return;
    }
    const version = ++requestVersions[type];
    service.keywordSearch(keyword, (data, status) => {
        if (version !== requestVersions[type]) return;
        if (status === kakao.maps.services.Status.OK) {
            renderPlaceResults(type, data);
        } else {
            document.getElementById(type + "Results").replaceChildren();
            alert("검색 결과가 없습니다.");
        }
    });
}

function renderPlaceResults(type, places) {
    const container = document.getElementById(type + "Results");
    container.replaceChildren();
    places.slice(0, 5).forEach(place => {
        const item = document.createElement("div");
        item.className = "place-result-item";
        item.innerHTML = `
            <div class="place-name">${escapeHtml(place.place_name)}</div>
            <div class="place-address">${escapeHtml(place.road_address_name || place.address_name || "")}</div>
        `;
        item.addEventListener("click", () => {
            selectLocation(type, place);
            container.replaceChildren();
        });
        container.appendChild(item);
    });
}

function selectLocation(type, place) {
    document.getElementById(type + "Location").value = place.place_name;
    document.getElementById(type + "Latitude").value = place.y;
    document.getElementById(type + "Longitude").value = place.x;
    const selected = document.getElementById("selected" + type[0].toUpperCase() + type.slice(1));
    selected.innerHTML = `
        <strong>${escapeHtml(place.place_name)}</strong>
        <span>${escapeHtml(place.road_address_name || place.address_name || "")}</span>
    `;
    selected.style.display = "block";
}

document.getElementById("searchDepartureButton")?.addEventListener("click", () => searchLocation("departure", "출발지"));
document.getElementById("searchDestinationButton")?.addEventListener("click", () => searchLocation("destination", "도착지"));

document.getElementById("shipmentRegisterForm")?.addEventListener("submit", event => {
    for (const [type, label] of [["departure", "출발지"], ["destination", "도착지"]]) {
        const lat = toNumber(document.getElementById(type + "Latitude").value);
        const lng = toNumber(document.getElementById(type + "Longitude").value);
        if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
            event.preventDefault();
            alert(label + "를 검색하여 선택해 주세요.");
            return;
        }
    }
});
