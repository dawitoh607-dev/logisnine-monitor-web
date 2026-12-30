(() => {
    "use strict";

    const mapElement = document.getElementById("dashboardMap");

    const markerDataElements = [...document.querySelectorAll(".dashboard-marker-data")];

    const dashboardShell = document.querySelector(".dashboard-shell");

    if (!dashboardShell) {
        return;
    }

    // 현재 선택한 운송 상태 필터
    const selectedStatus = dashboardShell.dataset.selectedStatus || "ALL";

    // 운송 목록 추가 조회 단위
    const PAGE_SIZE = Number(dashboardShell.dataset.pageSize) || 50;

    // 현재 운송 목록 조회 건수
    let visibleLimit = PAGE_SIZE;

    const loadMoreButton = document.getElementById("dashboardLoadMore");

    const listCountElement = document.getElementById("dashboardListCount");

    const panel = document.getElementById("selectedShipmentPanel");
    const hint = document.getElementById("mapHint");
    const closeButton = document.getElementById("closeSelectedPanel");

    const vehicleNumberEl = document.getElementById("selectedVehicleNumber");
    const cargoNameEl = document.getElementById("selectedCargoName");
    const gatewayIdEl = document.getElementById("selectedGatewayId");
    const temperatureEl = document.getElementById("selectedTemperature");
    const humidityEl = document.getElementById("selectedHumidity");
    const tempCountEl = document.getElementById("selectedTempCount");
    const shockCountEl = document.getElementById("selectedShockCount");
    const alertBadgeEl = document.getElementById("selectedAlertBadge");
    const statusBadgeEl = document.getElementById("selectedStatusBadge");
    const vehicleIconEl = document.getElementById("selectedVehicleIcon");
    const detailLinkEl = document.getElementById("selectedDetailLink");
    const reportButtonEl = document.getElementById("selectedReportButton");
    const chartCanvas = document.getElementById("dashboardTemperatureChart");
    const chartEmpty = document.getElementById("dashboardChartEmpty");

    let temperatureChart = null;
    let selectedMarkerElement = null;
    let selectedShipment = null;

    let markerOverlays = [];

    let markerElementsByShipmentId = new Map();

    let dashboardRefreshRunning = false;

    // 완료 필터에서는 지도를 생성하지 않는다.
// 지도 SDK 조회에 실패하더라도 목록 기능은 유지한다.
    let map = null;

    if (selectedStatus !== "COMPLETED" && mapElement && typeof kakao !== "undefined" && kakao.maps) {

        try {
            map = new kakao.maps.Map(mapElement, {
                center: new kakao.maps.LatLng(37.5665, 126.9780), level: 8
            });

            map.addControl(new kakao.maps.ZoomControl(), kakao.maps.ControlPosition.RIGHT);

            // 서버에서 전달받은 최초 지도 데이터
            const initialShipments = markerDataElements.map(element => normalizeShipmentData(element.dataset));

            renderMarkers(initialShipments, true);

            window.setTimeout(() => map.relayout(), 100);

        } catch (error) {

            map = null;

            console.error("지도 초기화 실패", error);

            mapElement.textContent = "지도를 불러오지 못했습니다.";
        }

    } else if (selectedStatus !== "COMPLETED" && mapElement) {

        mapElement.textContent = "지도를 불러오지 못했습니다.";
    }

    if (closeButton) {
        closeButton.addEventListener("click", closeSelectedShipment);
    }

    if (reportButtonEl) {
        reportButtonEl.addEventListener("click", () => {
            if (!selectedShipment) {
                return;
            }

            if (selectedShipment.status !== "COMPLETED") {
                window.alert("운송 완료 후 리포트를 확인할 수 있습니다.");
                return;
            }

            window.location.href = `/shipments/${selectedShipment.shipmentId}/report`;
        });
    }

    // 대시보드 1분 주기 자동 갱신
    const DASHBOARD_REFRESH_INTERVAL_MS = 60 * 1000;

    window.setInterval(refreshDashboard, DASHBOARD_REFRESH_INTERVAL_MS);

    // 브라우저 탭 복귀 시 즉시 갱신
    document.addEventListener("visibilitychange", () => {

        if (document.visibilityState === "visible") {
            refreshDashboard();
        }

    });

    // 운송 목록 더보기 클릭 이벤트
    if (loadMoreButton) {

        loadMoreButton.addEventListener("click", () => {

            refreshDashboard(true);

        });
    }

    function normalizeApiShipment(item) {

        return {

            shipmentId: String(item.shipmentId),

            gatewayId: item.gatewayId || "-",

            vehicleNumber: item.vehicleNumber || item.gatewayId || "-",

            cargoName: item.cargoName || "-",

            departureLocation: item.departureLocation || "-",

            destinationLocation: item.destinationLocation || "-",

            status: item.status || "READY",

            statusName: item.statusName || item.status || "-",

            latitude: toNumber(item.markerLatitude),

            longitude: toNumber(item.markerLongitude),

            temperature: toNumber(item.latestTemperature),

            humidity: toNumber(item.latestHumidity),

            battery: toNumber(item.latestBatteryPct),

            loggerId: item.latestLoggerId || "",

            tempCount: toInteger(item.tempDeviationCount),

            shockCount: toInteger(item.shockCount),

            activeTempAlert: toInteger(item.activeTempAlertCount) > 0
        };
    }

    function normalizeShipmentData(dataset) {
        return {
            shipmentId: dataset.shipmentId,
            gatewayId: dataset.gatewayId || "-",
            vehicleNumber: dataset.vehicleNumber || dataset.gatewayId || "-",
            cargoName: dataset.cargoName || "-",
            status: dataset.status || "READY",
            statusName: dataset.statusName || dataset.status || "-",
            latitude: toNumber(dataset.latitude),
            longitude: toNumber(dataset.longitude),
            temperature: toNumber(dataset.temperature),
            humidity: toNumber(dataset.humidity),
            battery: toNumber(dataset.battery),
            loggerId: dataset.loggerId || "",
            tempCount: toInteger(dataset.tempCount),
            shockCount: toInteger(dataset.shockCount),
            activeTempAlert: dataset.activeTempAlert === "true"
        };
    }

    function renderMarkers(shipments, fitBounds) {

        // 완료 화면에서는 지도를 생성하지 않으므로
        // 마커 갱신이 필요하지 않다.
        if (!map) {
            return;
        }

        /*
         * 기존 Marker 제거
         */
        markerOverlays.forEach((overlay) => overlay.setMap(null));


        markerOverlays = [];

        markerElementsByShipmentId.clear();

        selectedMarkerElement = null;


        const bounds = new kakao.maps.LatLngBounds();


        let markerCount = 0;


        shipments.forEach((data) => {

            /*
             * 완료 운송은 지도 표시 안 함
             */
            if (data.status === "COMPLETED") {
                return;
            }


            if (!Number.isFinite(data.latitude) || !Number.isFinite(data.longitude)) {

                return;
            }


            const position = new kakao.maps.LatLng(data.latitude, data.longitude);


            const markerElement = createMarkerElement(data);


            markerElement.addEventListener("click", (event) => {

                event.preventDefault();
                event.stopPropagation();


                selectShipment(data, markerElement, position);
            });


            const overlay = new kakao.maps.CustomOverlay({

                map,

                position,

                content: markerElement,

                yAnchor: 1.08,

                xAnchor: 0.5,

                zIndex: data.activeTempAlert ? 5 : 3

            });


            markerOverlays.push(overlay);


            markerElementsByShipmentId.set(String(data.shipmentId), markerElement);


            bounds.extend(position);

            markerCount++;
        });


        /*
         * 최초 로딩 때만 지도 범위 자동 조정.
         *
         * 1분 갱신 때마다 setBounds하면
         * 사용자가 보고 있던 지도 위치가 계속 바뀌어서 불편함.
         */
        if (fitBounds && markerCount > 0) {

            map.setBounds(bounds, 45, 45, 45, 45);
        }
    }

    function createMarkerElement(data) {
        const marker = document.createElement("button");
        marker.type = "button";
        marker.className = `vehicle-marker ${markerStatusClass(data)}`;
        marker.setAttribute("aria-label", `${data.vehicleNumber} 차량 선택`);

        const label = document.createElement("span");
        label.className = "vehicle-marker-label";
        label.textContent = data.vehicleNumber;

        const pin = document.createElement("span");
        pin.className = "vehicle-marker-pin";

        const icon = document.createElement("i");
        icon.className = "bi bi-truck";
        pin.appendChild(icon);

        marker.append(label, pin);
        return marker;
    }

    function markerStatusClass(data) {
        if (data.status === "READY") {
            return "ready";
        }

        if (data.activeTempAlert) {
            return "alert";
        }

        return "normal";
    }

    async function selectShipment(data, markerElement, position) {
        selectedShipment = data;

        if (selectedMarkerElement) {
            selectedMarkerElement.classList.remove("selected");
        }

        selectedMarkerElement = markerElement;
        selectedMarkerElement.classList.add("selected");

        if (hint) {
            hint.hidden = true;
        }

        if (panel) {
            panel.hidden = false;
        }

        renderSelectedPanel(data);
        map.panTo(position);

        if (data.status !== "READY" && data.loggerId) {
            await loadTemperatureChart(data);
        } else {
            renderEmptyChart();
        }
    }

    function renderSelectedPanel(data) {
        vehicleNumberEl.textContent = data.vehicleNumber;
        cargoNameEl.textContent = data.cargoName;
        gatewayIdEl.textContent = data.gatewayId;

        temperatureEl.textContent = Number.isFinite(data.temperature) ? `${data.temperature.toFixed(1)}℃` : "-";

        humidityEl.textContent = Number.isFinite(data.humidity) ? `습도 ${data.humidity.toFixed(1)}%` : "습도 -";

        tempCountEl.textContent = `${data.tempCount}건`;
        shockCountEl.textContent = `${data.shockCount}건`;

        alertBadgeEl.hidden = !data.activeTempAlert;

        statusBadgeEl.textContent = data.activeTempAlert ? "온도 이탈" : data.statusName;
        statusBadgeEl.className = "selected-status-badge";

        vehicleIconEl.className = "selected-vehicle-icon";

        if (data.status === "READY") {
            statusBadgeEl.classList.add("ready");
            vehicleIconEl.classList.add("ready");
        } else if (data.activeTempAlert) {
            statusBadgeEl.classList.add("alert");
            vehicleIconEl.classList.add("alert");
        }

        detailLinkEl.href = `/shipments/${data.shipmentId}`;
    }

    async function loadTemperatureChart(data) {

        chartEmpty.hidden = true;
        chartCanvas.hidden = false;

        try {

            const response = await fetch(`/shipments/${encodeURIComponent(data.shipmentId)}/readings/recent?loggerId=${encodeURIComponent(data.loggerId)}`, {
                headers: {
                    "Accept": "application/json"
                }, cache: "no-store"
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }

            const readings = await response.json();

            /*
             * 조회 도중 사용자가 다른 차량을 선택했거나
             * 선택 패널을 닫은 경우 무시한다.
             */
            if (!selectedShipment || String(selectedShipment.shipmentId) !== String(data.shipmentId) || selectedShipment.loggerId !== data.loggerId) {

                return;
            }

            if (readings.length === 0) {
                renderEmptyChart();
                return;
            }

            renderTemperatureChart(readings, data.activeTempAlert);

        } catch (error) {

            console.error("대시보드 온도 차트 조회 실패", error);

            /*
             * 일시적인 통신 오류라면
             * 기존 차트를 유지한다.
             */
            if (!temperatureChart) {
                renderEmptyChart();
            }
        }
    }

    function renderTemperatureChart(readings, isAlert) {
        if (temperatureChart) {
            temperatureChart.destroy();
        }

        const labels = readings.map((reading) => {
            const value = String(reading.measuredAt);
            return value.length >= 16 ? value.substring(11, 16) : value;
        });

        const values = readings.map((reading) => reading.temperature);
        const lineColor = isAlert ? "#ef3340" : "#1677ff";
        const fillColor = isAlert ? "rgba(239, 51, 64, 0.08)" : "rgba(22, 119, 255, 0.08)";

        chartEmpty.hidden = true;
        chartCanvas.hidden = false;

        temperatureChart = new Chart(chartCanvas, {
            type: "line", data: {
                labels, datasets: [{
                    data: values,
                    borderColor: lineColor,
                    backgroundColor: fillColor,
                    borderWidth: 2,
                    pointRadius: 0,
                    pointHoverRadius: 3,
                    fill: true,
                    tension: 0.35
                }]
            }, options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: false,
                interaction: {mode: "index", intersect: false},
                plugins: {
                    legend: {display: false}, tooltip: {
                        callbacks: {
                            label: (context) => ` ${context.parsed.y}℃`
                        }
                    }
                },
                scales: {
                    x: {
                        grid: {display: false}, ticks: {
                            color: "#9aa5b3", font: {size: 8}, maxTicksLimit: 4
                        }
                    }, y: {
                        grid: {color: "#edf0f4"}, border: {display: false}, ticks: {
                            color: "#9aa5b3", font: {size: 8}, maxTicksLimit: 4, callback: (value) => `${value}℃`
                        }
                    }
                }
            }
        });
    }

    function renderEmptyChart() {
        if (temperatureChart) {
            temperatureChart.destroy();
            temperatureChart = null;
        }

        chartCanvas.hidden = true;
        chartEmpty.hidden = false;
    }

    function closeSelectedShipment() {
        selectedShipment = null;

        if (selectedMarkerElement) {
            selectedMarkerElement.classList.remove("selected");
            selectedMarkerElement = null;
        }

        if (temperatureChart) {
            temperatureChart.destroy();
            temperatureChart = null;
        }

        if (panel) {
            panel.hidden = true;
        }

        if (hint) {
            hint.hidden = false;
        }
    }

    /**
     * 대시보드 데이터 갱신.
     *
     * 일반 갱신은 현재 조회 건수를 유지하고,
     * 더보기 요청은 조회 건수를 PAGE_SIZE만큼 증가시킨다.
     */
    async function refreshDashboard(loadMore = false) {

        // 동일 시간에 중복 요청이 발생하지 않도록 한다.
        if (dashboardRefreshRunning) {
            return;
        }

        // 백그라운드 탭에서는 자동 갱신하지 않는다.
        if (document.visibilityState !== "visible") {
            return;
        }

        if (loadMore && (!loadMoreButton || loadMoreButton.hidden)) {
            return;
        }

        dashboardRefreshRunning = true;

        // 요청 완료 전까지 더보기 버튼을 비활성화한다.
        if (loadMoreButton) {
            loadMoreButton.disabled = true;
        }

        const requestLimit = loadMore ? visibleLimit + PAGE_SIZE : visibleLimit;

        try {

            const params = new URLSearchParams({
                status: selectedStatus, limit: String(requestLimit)
            });

            const response = await fetch(`/shipments/dashboard-refresh?${params.toString()}`, {
                method: "GET", headers: {
                    "Accept": "application/json"
                }, cache: "no-store"
            });

            // 세션 만료 시 로그인 화면으로 이동한다.
            if (response.redirected && response.url.includes("/login")) {

                window.location.href = response.url;

                return;
            }

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }

            const result = await response.json();

            const dashboardShipments = (result.dashboardShipments || [])
                .map(normalizeApiShipment);

            // 갱신 이전에 선택한 차량 정보를 기억한다.
            const selectedShipmentId = selectedShipment ? String(selectedShipment.shipmentId) : null;

            // 전체 운송 상태별 건수 갱신
            renderDashboardCounts(result);

            // 지도 관제 대상 건수 갱신
            setText("dashboardMarkerCount", dashboardShipments.length);

            // 최근 발생 이벤트 갱신
            renderRecentEvents(result.recentEvents || []);

            // 현재 선택한 필터의 운송 목록 갱신
            renderShipmentList(result.shipments || []);

            // 지도 마커 갱신. 기존 지도 중심 및 확대 상태는 유지한다.
            renderMarkers(dashboardShipments, false);

            // 정상 조회된 경우에만 현재 조회 건수를 변경한다.
            visibleLimit = requestLimit;

            // 목록 조회 건수 및 더보기 버튼 갱신
            renderLoadMore(result);

            // 기존에 선택한 차량의 상세 패널 갱신
            if (selectedShipmentId) {

                const updatedShipment = dashboardShipments.find(shipment => String(shipment.shipmentId) === selectedShipmentId);

                // 운송이 완료되었거나 현재 필터의 조회 대상에서 제외된 경우
                if (!updatedShipment || updatedShipment.status === "COMPLETED") {

                    closeSelectedShipment();

                } else {

                    selectedShipment = updatedShipment;

                    renderSelectedPanel(updatedShipment);

                    const markerElement = markerElementsByShipmentId.get(selectedShipmentId);

                    if (markerElement) {

                        selectedMarkerElement = markerElement;

                        markerElement.classList.add("selected");
                    }

                    // 선택 차량의 최신 온도 차트 갱신
                    if (updatedShipment.status !== "READY" && updatedShipment.loggerId) {

                        await loadTemperatureChart(updatedShipment);

                    } else {

                        renderEmptyChart();
                    }
                }
            }

        } catch (error) {

            // 일시적인 통신 오류 시 기존 화면을 유지한다.
            console.error("대시보드 데이터 조회 실패", error);

            // 사용자 요청에 의한 조회 실패인 경우에만 알림을 표시한다.
            if (loadMore) {
                window.alert("운송 목록을 불러오지 못했습니다.");
            }

        } finally {

            dashboardRefreshRunning = false;

            if (loadMoreButton) {
                loadMoreButton.disabled = false;
            }
        }
    }

    /**
     * 현재 조회 건수와 추가 조회 가능 여부를 화면에 표시한다.
     */
    function renderLoadMore(result) {

        const loadedCount = (result.shipments || []).length;

        const filteredCount = result.filteredCount ?? 0;

        if (listCountElement) {

            listCountElement.textContent = `${loadedCount} / ${filteredCount}건`;
        }

        if (loadMoreButton) {

            loadMoreButton.hidden = !result.hasMore;
        }
    }

    function renderDashboardCounts(result) {

        setText("dashboardTotalCount", result.totalCount);

        setText("dashboardInProgressCount", result.inProgressCount);

        setText("dashboardReadyCount", result.readyCount);

        setText("dashboardCompletedCount", result.completedCount);
    }

    function setText(id, value) {

        const element = document.getElementById(id);

        if (element) {
            element.textContent = value ?? 0;
        }
    }


    function setText(id, value) {

        const element = document.getElementById(id);


        if (element) {

            element.textContent = value ?? 0;
        }
    }

    function toNumber(value) {
        if (value == null || value === "") {
            return NaN;
        }

        const parsed = Number(value);
        return Number.isFinite(parsed) ? parsed : NaN;
    }

    function toInteger(value) {
        const parsed = Number.parseInt(value, 10);
        return Number.isFinite(parsed) ? parsed : 0;
    }

    function renderRecentEvents(events) {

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
                        ${formatEventTime(event.detectedAt)}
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

    function formatEventTime(value) {

        if (!value) {
            return "--:--";
        }


        const text = String(value);


        if (text.length >= 16) {

            return text.substring(11, 16);
        }


        return "--:--";
    }

    function renderShipmentList(shipments) {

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


            const statusName = activeAlert ? "온도이탈" : escapeHtml(shipment.statusName || status);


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

                            <span class="card-temperature">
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

    function escapeHtml(value) {

        return String(value ?? "")
            .replaceAll("&", "&amp;")
            .replaceAll("<", "&lt;")
            .replaceAll(">", "&gt;")
            .replaceAll("\"", "&quot;")
            .replaceAll("'", "&#039;");
    }
})();
