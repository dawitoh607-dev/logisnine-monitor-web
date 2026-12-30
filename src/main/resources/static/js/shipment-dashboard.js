import {fetchJson, fetchReadings, createLatestRequest} from "./common/api.js";
import {toNumber, toInteger} from "./common/format.js";
import {startPolling} from "./common/polling.js";
import {renderRecentEvents, renderShipmentList} from "./components/dashboard-list.js";

(() => {
    "use strict";

    const mapElement = document.getElementById("dashboardMap");
    const initialData = window.dashboardInitialData;
    if (!initialData) return;
    const status = initialData.status || "ALL";
    // 더보기로 늘어난 조회 범위를 다음 자동 갱신에도 유지한다.
    const pageSize = 50;
    let visibleLimit = pageSize;
    let loading = false;
    const more = document.getElementById("dashboardLoadMore");
    more.addEventListener("click", () => refreshDashboard(true));
    const chartRequest = createLatestRequest();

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
    const chartCanvas = document.getElementById("dashboardTemperatureChart");
    const chartEmpty = document.getElementById("dashboardChartEmpty");

    let temperatureChart = null;
    let selectedMarkerElement = null;
    let selectedShipment = null;

    let markerOverlays = [];

    let markerElementsByShipmentId = new Map();

    let map = null;
    if (mapElement && typeof kakao !== "undefined" && kakao.maps?.Map) {
        try {
            map = new kakao.maps.Map(mapElement, {
                center: new kakao.maps.LatLng(37.5665, 126.9780), level: 8
            });
            map.addControl(new kakao.maps.ZoomControl(), kakao.maps.ControlPosition.RIGHT);
            window.setTimeout(() => map.relayout(), 100);
        } catch (error) {
            console.error("지도 초기화 실패", error);
        }
    }
    if (!map && mapElement) mapElement.textContent = "지도를 불러오지 못했습니다.";

    renderDashboardCounts(initialData);
    renderRecentEvents(initialData.recentEvents || []);
    renderShipmentList(initialData.shipments || []);
    renderMarkers((initialData.dashboardShipments || []).map(normalizeApiShipment), true);

    closeButton?.addEventListener("click", closeSelectedShipment);
    startPolling(refreshDashboard);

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

    function renderMarkers(shipments, fitBounds) {
        if (!map) return;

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
        if (selectedShipment?.shipmentId !== data.shipmentId || selectedShipment?.loggerId !== data.loggerId) {
            chartRequest.cancel();
            renderEmptyChart();
        }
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
        const request = chartRequest.start();
        chartEmpty.hidden = true;
        chartCanvas.hidden = false;

        try {

            const readings = await fetchReadings(data.shipmentId, data.loggerId, {recent: true, signal: request.signal});
            if (!request.isCurrent() || !selectedShipment ||
                selectedShipment.shipmentId !== data.shipmentId || selectedShipment.loggerId !== data.loggerId) return;

            if (readings.length === 0) {
                renderEmptyChart();
                return;
            }

            renderTemperatureChart(readings, data.activeTempAlert);

        } catch (error) {
            if (!request.isCurrent()) return;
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
        chartRequest.cancel();
        if (temperatureChart) {
            temperatureChart.destroy();
            temperatureChart = null;
        }

        chartCanvas.hidden = true;
        chartEmpty.hidden = false;
    }

    function closeSelectedShipment() {
        chartRequest.cancel();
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

    // 자동 갱신 중에는 더보기 요청을 중복해서 보내지 않는다.
    async function refreshDashboard(loadMore = false) {
        if (loading) return;
        loading = true;
        more.disabled = true;
        if (loadMore) more.textContent = "불러오는 중…";
        const limit = loadMore ? visibleLimit + pageSize : visibleLimit;
        try {
            const query = new URLSearchParams({status, limit: String(limit)});
            const result = await fetchJson("/shipments/dashboard-refresh?" + query);
            const dashboardShipments = (result.dashboardShipments || [])
                .map(normalizeApiShipment);

            /*
             * 선택한 Shipment ID 기억
             */
            const selectedShipmentId = selectedShipment ? String(selectedShipment.shipmentId) : null;

            /*
             * 요약 숫자
             */
            visibleLimit = limit;
            setText("refreshError", "");
            renderDashboardCounts(result);

            /*
             * 최근 이벤트
             */
            renderRecentEvents(result.recentEvents || []);

            /*
             * 하단 운송 목록
             */
            renderShipmentList(result.shipments || []);

            /*
             * 지도 Marker 갱신
             */
            renderMarkers(dashboardShipments, false);

            /*
             * 사용자가 특정 차량을 선택하고 있었다면
             * 해당 패널도 최신값으로 갱신한다.
             */
            if (selectedShipmentId) {

                const updatedShipment = dashboardShipments.find((shipment) => String(shipment.shipmentId) === selectedShipmentId);

                /*
                 * 운송이 완료되었거나
                 * 더 이상 목록에 없으면 패널 닫기
                 */
                if (!updatedShipment || updatedShipment.status === "COMPLETED") {

                    closeSelectedShipment();

                } else {

                    if (selectedShipment.loggerId !== updatedShipment.loggerId) {
                        chartRequest.cancel();
                        renderEmptyChart();
                    }
                    selectedShipment = updatedShipment;

                    renderSelectedPanel(updatedShipment);

                    const markerElement = markerElementsByShipmentId.get(selectedShipmentId);

                    if (markerElement) {

                        selectedMarkerElement = markerElement;

                        markerElement.classList.add("selected");
                    }

                    /*
                     * 선택된 차량 차트도 최신화
                     */
                    if (updatedShipment.status !== "READY" && updatedShipment.loggerId) {

                        await loadTemperatureChart(updatedShipment);

                    } else {

                        renderEmptyChart();
                    }
                }
            }

            console.debug("[DASHBOARD REFRESH]", new Date());

        } catch (error) {

            /*
             * 일시적 실패 때문에 화면 전체를 깨지 않는다.
             * 기존 데이터는 그대로 유지하고
             * 다음 1분에 다시 시도.
             */
            console.error("대시보드 갱신 실패", error);
            setText("refreshError", "갱신에 실패했습니다. 잠시 후 다시 시도해 주세요.");
        } finally {
            loading = false;
            more.disabled = false;
            more.textContent = "더보기";

        }
    }

    function renderDashboardCounts(result) {
        const counts = {
            ALL: result.totalCount,
            IN_PROGRESS: result.inProgressCount,
            READY: result.readyCount,
            COMPLETED: result.completedCount,
            ALERT: result.temperatureAlertCount
        };
        setText("dashboardTotalCount", counts.ALL);
        setText("dashboardInProgressCount", counts.IN_PROGRESS);
        setText("dashboardReadyCount", counts.READY);
        setText("dashboardCompletedCount", counts.COMPLETED);
        // 최초 화면에 필터 건수가 없으면 해당 상태의 집계값을 사용한다.
        const total = result.filteredCount ?? counts[status] ?? 0;
        const shown = (result.shipments || []).length;
        setText("dashboardListCount", shown + " / " + total + "건");
        setText("dashboardMarkerCount", (result.dashboardShipments || []).length + "건");
        more.hidden = shown >= total;
    }

    function setText(id, value) {
        const element = document.getElementById(id);
        if (element) element.textContent = value ?? 0;
    }

})();
