import {escapeHtml, formatEventTime, toInteger} from "../common/format.js";

// 자동 갱신 때 기존 이벤트 목록을 새 데이터로 교체한다.
export function renderRecentEvents(events) {

    const emptyElement = document.getElementById("dashboardRecentEventEmpty");

    const listElement = document.getElementById("dashboardRecentEventList");

    if (!emptyElement || !listElement) {

        return;
    }

    if (!events || events.length === 0) {

        emptyElement.hidden = false;

        listElement.hidden = true;

        listElement.innerHTML = "";

        return;
    }

    emptyElement.hidden = true;

    listElement.hidden = false;

    listElement.innerHTML = events.map((event) => {

        const isTemperature = event.alertType === "TEMP_HIGH" || event.alertType === "TEMP_LOW";

        let title = "이벤트";

        if (event.alertType === "TEMP_HIGH") {
            title = "온도 상한 이탈";
        }

        if (event.alertType === "TEMP_LOW") {
            title = "온도 하한 이탈";
        }

        if (event.alertType === "SHOCK") {
            title = "충격 감지";
        }

        const cssClass = isTemperature ? "temperature" : "shock";

        const icon = isTemperature ? "bi-thermometer-high" : "bi-activity";

        const vehicle = escapeHtml(event.vehicleNumber || event.gatewayId || "-");

        let valueText = "";

        if (event.extremeValue != null) {

            const value = Number(event.extremeValue);

            if (Number.isFinite(value)) {

                valueText = isTemperature ? ` · ${value.toFixed(1)}℃` : ` · ${value.toFixed(1)}G`;
            }
        }

        return `
            <a class="recent-event-item ${cssClass}"
               href="/shipments/${encodeURIComponent(event.shipmentId)}">

                <div class="event-symbol">
                    <i class="bi ${icon}"></i>
                </div>

                <time>
                    ${escapeHtml(formatEventTime(event.detectedAt))}
                </time>

                <div class="event-copy">

                    <strong>
                        ${title}
                    </strong>

                    <span>
                        ${vehicle}${valueText}
                    </span>

                </div>

                <i class="bi bi-chevron-right event-chevron"></i>

            </a>
        `;

    }).join("");
}

// 더보기 응답에는 앞서 본 운송도 포함되므로 목록 전체를 다시 그린다.
export function renderShipmentList(shipments) {

    const emptyElement = document.getElementById("dashboardShipmentEmpty");

    const listElement = document.getElementById("dashboardShipmentList");

    if (!emptyElement || !listElement) {

        return;
    }

    if (!shipments || shipments.length === 0) {

        emptyElement.hidden = false;

        listElement.hidden = true;

        listElement.innerHTML = "";

        return;
    }

    emptyElement.hidden = true;

    listElement.hidden = false;

    listElement.innerHTML = shipments.map((shipment) => {

        const activeAlert = toInteger(shipment.activeTempAlertCount) > 0;

        const status = shipment.status || "READY";

        const vehicle = escapeHtml(shipment.vehicleNumber || shipment.gatewayId || "-");

        const cargo = escapeHtml(shipment.cargoName || "-");

        const departure = escapeHtml(shipment.departureLocation || "-");

        const destination = escapeHtml(shipment.destinationLocation || "-");

        const gateway = escapeHtml(shipment.gatewayId || "미연결");

        let iconClass = "normal";

        if (activeAlert) {

            iconClass = "alert";

        } else if (status === "READY") {

            iconClass = "ready";
        }

        let badgeClass = "normal";

        if (activeAlert) {

            badgeClass = "alert";

        } else if (status === "READY") {

            badgeClass = "ready";

        } else if (status === "COMPLETED") {

            badgeClass = "completed";
        }

        const statusName = activeAlert ? "온도이탈" : escapeHtml(status === "COMPLETED" ? "완료" : shipment.statusName || status);

        const temperature = shipment.latestTemperature != null && Number.isFinite(Number(shipment.latestTemperature)) ? `${Number(shipment.latestTemperature).toFixed(1)}℃` : "-";

        const tempCount = toInteger(shipment.tempDeviationCount);

        const shockCount = toInteger(shipment.shockCount);

        return `
            <a class="shipment-card"
               href="/shipments/${encodeURIComponent(shipment.shipmentId)}">

                <div class="shipment-card-main">

                    <div class="shipment-card-icon ${iconClass}">
                        <i class="bi bi-box-seam"></i>
                    </div>

                    <div class="shipment-card-copy">

                        <div class="shipment-card-title-row">

                            <strong>
                                ${vehicle}
                            </strong>

                            <span class="compact-status-badge ${badgeClass}">
                                ${statusName}
                            </span>

                        </div>

                        <div class="shipment-card-cargo">
                            ${cargo}
                        </div>

                        <div class="shipment-card-route">
                            <span>${departure}</span>
                            <i class="bi bi-arrow-right"></i>
                            <span>${destination}</span>
                        </div>

                    </div>

                    <div class="shipment-card-side">

                        <span class="card-temperature${temperature === "-" ? " empty" : ""}">
                            ${temperature}
                        </span>

                        <i class="bi bi-chevron-right"></i>

                    </div>

                </div>

                <div class="shipment-card-footer">

                    <span>
                        <i class="bi bi-router"></i>
                        <span>${gateway}</span>
                    </span>

                    ${tempCount > 0 ? `
                                <span>
                                    <i class="bi bi-thermometer-high"></i>
                                    온도 <strong>${tempCount}건</strong>
                                </span>
                              ` : ""}

                    ${shockCount > 0 ? `
                                <span>
                                    <i class="bi bi-activity"></i>
                                    충격 <strong>${shockCount}건</strong>
                                </span>
                              ` : ""}

                </div>

            </a>
        `;

    }).join("");
}
