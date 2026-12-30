// 상세 지도는 로거 선택이나 그래프 데이터 유무와 관계없이 표시한다.
import {fetchRouteData} from "../common/api.js";
import {escapeHtml, parseMapNumber} from "../common/format.js";

export async function loadMap(shipmentId) {

    try {

        const [routePoints, alerts] = await fetchRouteData(shipmentId);
        drawRouteMap(routePoints, alerts);

    } catch (error) {

        console.error("지도 데이터 조회 실패:", error);
        const mapElement = document.getElementById("shipmentMap");
        if (mapElement) mapElement.textContent = "운행 경로를 불러오지 못했습니다.";

    }

}

function drawRouteMap(points, alerts) {

    const mapElement = document.getElementById("shipmentMap");

    if (!mapElement) {
        return;
    }

    // =====================================================
    // 출발지 / 도착지
    // =====================================================

    const departureLat = parseMapNumber(mapElement.dataset.departureLatitude);

    const departureLng = parseMapNumber(mapElement.dataset.departureLongitude);

    const destinationLat = parseMapNumber(mapElement.dataset.destinationLatitude);

    const destinationLng = parseMapNumber(mapElement.dataset.destinationLongitude);

    const departureName = mapElement.dataset.departureName || "출발지";

    const destinationName = mapElement.dataset.destinationName || "도착지";

    const departurePosition = departureLat !== null && departureLng !== null ? new kakao.maps.LatLng(departureLat, departureLng) : null;

    const destinationPosition = destinationLat !== null && destinationLng !== null ? new kakao.maps.LatLng(destinationLat, destinationLng) : null;

    // =====================================================
    // readings 경로 데이터
    // =====================================================

    const routePoints = (points || [])
        .map(point => {

            return {

                ...point,

                latitude: Number(point.latitude),

                longitude: Number(point.longitude)

            };

        })
        .filter(point =>

            Number.isFinite(point.latitude)

            &&

            Number.isFinite(point.longitude));

    const routePath = routePoints.map(point =>

        new kakao.maps.LatLng(point.latitude, point.longitude));

    // =====================================================
    // 지도 데이터가 없는 경우
    // =====================================================

    if (!departurePosition && !destinationPosition && routePath.length === 0) {

        mapElement.innerHTML = `
            <div class="map-empty">
                지도 데이터가 없습니다.
            </div>
            `;

        return;
    }

    // =====================================================
    // 초기 중심
    // =====================================================

    let initialPosition;

    if (departurePosition) {

        initialPosition = departurePosition;

    } else if (routePath.length > 0) {

        initialPosition = routePath[0];

    } else {

        initialPosition = destinationPosition;

    }

    // 혹시 같은 영역에 다시 그리는 경우 대비
    mapElement.innerHTML = "";

    // =====================================================
    // Kakao Map
    // =====================================================

    const map = new kakao.maps.Map(mapElement, {
        center: initialPosition,

        level: 7
    });

    const zoomControl = new kakao.maps.ZoomControl();

    map.addControl(zoomControl, kakao.maps.ControlPosition.RIGHT);

    // =====================================================
    // 지도 범위
    // =====================================================

    const bounds = new kakao.maps.LatLngBounds();

    let boundsCount = 0;

    function addBounds(position) {

        if (!position) {
            return;
        }

        bounds.extend(position);

        boundsCount++;

    }

    // =====================================================
    // Popup
    // =====================================================

    let activePopup = null;

    function closePopup() {

        if (!activePopup) {
            return;
        }

        activePopup.setMap(null);

        activePopup = null;

    }

    function showPopup(position, html) {

        closePopup();

        const popup = document.createElement("div");

        popup.className = "kakao-map-popup";

        popup.innerHTML = html;

        activePopup = new kakao.maps.CustomOverlay({

            position: position,

            content: popup,

            xAnchor: 0.5,

            yAnchor: 1.35,

            zIndex: 30,

            clickable: true

        });

        activePopup.setMap(map);

    }

    kakao.maps.event.addListener(map, "click", function () {

        closePopup();

    });

    // =====================================================
    // 출발지
    // =====================================================

    if (departurePosition) {

        createLocationMarker(map, departurePosition, "출발", departureName, "departure", showPopup);

        addBounds(departurePosition);

    }

    // =====================================================
    // 도착지
    // =====================================================

    if (destinationPosition) {

        createLocationMarker(map, destinationPosition, "도착", destinationName, "destination", showPopup);

        addBounds(destinationPosition);

    }

    // =====================================================
    // 실제 이동 경로
    // =====================================================

    if (routePath.length >= 2) {

        const polyline = new kakao.maps.Polyline({

            path: routePath,

            strokeWeight: 4,

            strokeColor: "#2878e8",

            strokeOpacity: 0.85,

            strokeStyle: "solid"

        });

        polyline.setMap(map);

    }

    routePath.forEach(position => {

        addBounds(position);

    });

    // =====================================================
    // 현재 위치
    // =====================================================

    if (routePoints.length > 0) {

        const lastReading = routePoints[routePoints.length - 1];

        const currentPosition = new kakao.maps.LatLng(lastReading.latitude, lastReading.longitude);

        createCurrentMarker(map, currentPosition, lastReading, showPopup);

    }

    // =====================================================
    // Alert 위치
    // =====================================================

    (alerts || [])
        .forEach(alert => {

            const latitude = Number(alert.latitude);

            const longitude = Number(alert.longitude);

            if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
                return;
            }

            const position = new kakao.maps.LatLng(latitude, longitude);

            createAlertMarker(map, position, alert, showPopup);

            addBounds(position);

        });

    // =====================================================
    // 전체 위치 화면에 맞추기
    // =====================================================

    if (boundsCount >= 2) {

        map.setBounds(bounds, 50, 50, 50, 50);

    } else {

        map.setCenter(initialPosition);

    }

}

function formatMapTime(value) {

    if (!value) {
        return "";
    }

    // 2026-10-27T14:10:00
    // ↓
    // 10.27 14:10

    return (value.substring(5, 10).replace("-", ".") + " " + value.substring(11, 16));

}

function createAlertPopup(alert) {

    let title;
    let valueText;
    let thresholdText;

    // =====================================================
    // 온도 상한
    // =====================================================

    if (alert.alertType === "TEMP_HIGH") {

        title = "온도 상한 이탈";

        valueText = `${alert.extremeValue}℃`;

        thresholdText = `상한 ${alert.thresholdValue}℃`;

    }

        // =====================================================
        // 온도 하한
    // =====================================================

    else if (alert.alertType === "TEMP_LOW") {

        title = "온도 하한 이탈";

        valueText = `${alert.extremeValue}℃`;

        thresholdText = `하한 ${alert.thresholdValue}℃`;

    }

        // =====================================================
        // 충격
    // =====================================================

    else if (alert.alertType === "SHOCK") {

        title = "충격 발생";

        valueText = `${alert.extremeValue}G`;

        thresholdText = `기준 ${alert.thresholdValue}G`;

    } else {

        title = alert.alertType;

        valueText = alert.extremeValue ?? "-";

        thresholdText = alert.thresholdValue ?? "-";

    }

    return `
        <div class="map-alert-popup">

            <strong>
                ${title}
            </strong>

            <div>
                ${alert.loggerId}
            </div>

            <div>
                ${valueText}
                ·
                ${thresholdText}
            </div>

            <div>
                ${formatMapTime(alert.detectedAt)}
            </div>

        </div>
    `;
}

function createLocationMarker(map, position, label, locationName, type, showPopup) {

    const markerElement = document.createElement("div");

    markerElement.className = `kakao-location-marker ${type}`;

    markerElement.innerHTML = `
        <div class="location-pin">

            <i class="bi bi-geo-alt-fill"></i>

        </div>

        <div class="location-label">
            ${label}
        </div>
        `;

    markerElement.addEventListener("click", function (event) {

        event.stopPropagation();

        showPopup(position, `
                <strong>
                    ${label}지
                </strong>

                <div class="popup-text">
                    ${escapeHtml(locationName)}
                </div>
                `);

    });

    new kakao.maps.CustomOverlay({

        map: map,

        position: position,

        content: markerElement,

        xAnchor: 0.5,

        yAnchor: 1,

        zIndex: 20,

        clickable: true

    });

}

function createCurrentMarker(map, position, reading, showPopup) {

    const markerElement = document.createElement("div");

    markerElement.className = "kakao-current-marker";

    markerElement.innerHTML = `
        <div class="current-dot"></div>

        <div class="current-label">
            현재 위치
        </div>
        `;

    markerElement.addEventListener("click", function (event) {

        event.stopPropagation();

        showPopup(position, `
                <strong>
                    현재 위치
                </strong>

                <div class="popup-text">
                    ${formatMapTime(reading.measuredAt)}
                </div>
                `);

    });

    new kakao.maps.CustomOverlay({

        map: map,

        position: position,

        content: markerElement,

        xAnchor: 0.5,

        yAnchor: 0.5,

        zIndex: 25,

        clickable: true

    });

}

function createAlertMarker(map, position, alert, showPopup) {

    const isTemperature = alert.alertType === "TEMP_HIGH" || alert.alertType === "TEMP_LOW";

    const markerElement = document.createElement("div");

    markerElement.className = isTemperature ? "kakao-alert-marker temperature" : "kakao-alert-marker shock";

    markerElement.addEventListener("click", function (event) {

        event.stopPropagation();

        showPopup(position, createAlertPopup(alert));

    });

    new kakao.maps.CustomOverlay({

        map: map,

        position: position,

        content: markerElement,

        xAnchor: 0.5,

        yAnchor: 0.5,

        zIndex: 15,

        clickable: true

    });

}

// =====================================================
// 상세화면 자동 갱신
// =====================================================
