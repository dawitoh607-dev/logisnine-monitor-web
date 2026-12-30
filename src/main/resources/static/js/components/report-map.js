// 리포트에는 운송 경로와 이벤트 위치를 함께 표시한다.
import {fetchRouteData} from "../common/api.js";
export async function loadReportMap(
    shipmentId,
    mapElement
) {

    try {

        const [route, alerts] = await fetchRouteData(shipmentId);

        drawReportMap(
            mapElement,
            route,
            alerts
        );

    } catch (error) {

        console.error(
            error
        );

        mapElement.innerHTML =
            `
            <div style="
                height:100%;
                display:flex;
                align-items:center;
                justify-content:center;
                color:#8794a6;
                font-size:13px;
            ">
                운행 경로를 불러오지 못했습니다.
            </div>
            `;
    }
}

function drawReportMap(
    mapElement,
    route,
    alerts
) {

    const departureLat =
        Number(
            mapElement.dataset.departureLatitude
        );

    const departureLng =
        Number(
            mapElement.dataset.departureLongitude
        );

    const destinationLat =
        Number(
            mapElement.dataset.destinationLatitude
        );

    const destinationLng =
        Number(
            mapElement.dataset.destinationLongitude
        );

    const points =
        (route || [])
            .filter(point =>
                Number.isFinite(
                    Number(point.latitude)
                )
                &&
                Number.isFinite(
                    Number(point.longitude)
                )
            )
            .map(point =>
                new kakao.maps.LatLng(
                    Number(point.latitude),
                    Number(point.longitude)
                )
            );

    const departure =
        Number.isFinite(departureLat)
        && Number.isFinite(departureLng)
            ? new kakao.maps.LatLng(
                departureLat,
                departureLng
            )
            : null;

    const destination =
        Number.isFinite(destinationLat)
        && Number.isFinite(destinationLng)
            ? new kakao.maps.LatLng(
                destinationLat,
                destinationLng
            )
            : null;

    const center =
        departure
        || points[0]
        || destination;

    if (!center) {

        mapElement.innerHTML =
            "지도 데이터가 없습니다.";

        return;
    }

    const map =
        new kakao.maps.Map(
            mapElement,
            {
                center: center,
                level: 7
            }
        );

    const bounds =
        new kakao.maps.LatLngBounds();

    if (departure) {

        new kakao.maps.Marker({
            map: map,
            position: departure
        });

        bounds.extend(
            departure
        );
    }

    if (destination) {

        new kakao.maps.Marker({
            map: map,
            position: destination
        });

        bounds.extend(
            destination
        );
    }

    if (points.length >= 2) {

        const polyline =
            new kakao.maps.Polyline({

                path: points,

                strokeWeight: 4,

                strokeColor: "#2878e8",

                strokeOpacity: 0.85,

                strokeStyle: "solid"

            });

        polyline.setMap(
            map
        );
    }

    points.forEach(
        point =>
            bounds.extend(point)
    );

    (alerts || []).forEach(
        alert => {

            const latitude =
                Number(alert.latitude);

            const longitude =
                Number(alert.longitude);

            if (!Number.isFinite(latitude)
                || !Number.isFinite(longitude)) {

                return;
            }

            const position =
                new kakao.maps.LatLng(
                    latitude,
                    longitude
                );

            const element =
                document.createElement(
                    "div"
                );

            const isTemperature =
                alert.alertType === "TEMP_HIGH"
                || alert.alertType === "TEMP_LOW";

            element.className =
                isTemperature
                    ? "report-map-alert temperature"
                    : "report-map-alert shock";

            new kakao.maps.CustomOverlay({

                map: map,

                position: position,

                content: element,

                xAnchor: 0.5,

                yAnchor: 0.5

            });

            bounds.extend(
                position
            );
        }
    );

    map.setBounds(
        bounds,
        40,
        40,
        40,
        40
    );
}

