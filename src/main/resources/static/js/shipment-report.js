import {loadReportMap} from "./components/report-map.js";
import {fetchReadings, createLatestRequest} from "./common/api.js";

document.addEventListener(
    "DOMContentLoaded",
    function () {

        // =============================================
        // 지도
        // =============================================

        const mapElement =
            document.getElementById("reportMap");

        if (mapElement) {

            const shipmentId =
                mapElement.dataset.shipmentId;

            loadReportMap(
                shipmentId,
                mapElement
            );
        }

        // =============================================
        // 온도 / 습도 Chart
        // =============================================

        const loggerSelect =
            document.getElementById(
                "reportLoggerSelect"
            );

        const chartCanvas =
            document.getElementById(
                "reportTemperatureChart"
            );

        if (mapElement && loggerSelect && chartCanvas) {

            const shipmentId =
                mapElement.dataset.shipmentId;

            loadReportReadings(
                shipmentId,
                loggerSelect.value,
                chartCanvas
            );

            loggerSelect.addEventListener(
                "change",
                function () {

                    loadReportReadings(
                        shipmentId,
                        this.value,
                        chartCanvas
                    );
                }
            );
        }

    }
);

let reportChart = null;
const chartRequest = createLatestRequest();

/* =====================================================
   온도 / 습도 데이터 조회
===================================================== */

async function loadReportReadings(
    shipmentId,
    loggerId,
    canvas
) {

    if (!loggerId) return;
    const request = chartRequest.start();
    try {
        const readings = await fetchReadings(shipmentId, loggerId, {signal: request.signal});
        if (!request.isCurrent()) return;

        drawReportChart(
            readings,
            canvas
        );

    } catch (error) {
        if (!request.isCurrent()) return;
        console.error(
            "리포트 그래프 조회 실패:",
            error
        );
    }
}

function drawReportChart(
    readings,
    canvas
) {

    const tempMin =
        Number(canvas.dataset.tempMin);

    const tempMax =
        Number(canvas.dataset.tempMax);

    const labels =
        readings.map(
            reading => {

                if (!reading.measuredAt) {
                    return "";
                }

                /*
                 * 2026-11-05T14:10:00
                 * →
                 * 11.05 14:10
                 */

                const date =
                    reading.measuredAt
                        .substring(5, 10)
                        .replace("-", ".");

                const time =
                    reading.measuredAt
                        .substring(11, 16);

                return `${date} ${time}`;
            }
        );

    const temperatures =
        readings.map(
            reading =>
                reading.temperature
        );

    const humidities =
        readings.map(
            reading =>
                reading.humidity
        );

    const minTemperatureLine =
        readings.map(() => tempMin);

    const maxTemperatureLine =
        readings.map(() => tempMax);

    if (reportChart) {

        reportChart.destroy();
    }

    reportChart =
        new Chart(
            canvas,
            {

                type: "line",

                data: {

                    labels: labels,

                    datasets: [

                        {
                            label: "온도 (℃)",

                            data: temperatures,

                            yAxisID: "yTemperature",

                            borderColor: "#1677ff",

                            backgroundColor: "#1677ff",

                            borderWidth: 2,

                            pointRadius: 0,

                            pointHoverRadius: 4,

                            tension: 0.25
                        },

                        {
                            label: `상한 ${tempMax}℃`,

                            data: maxTemperatureLine,

                            yAxisID: "yTemperature",

                            borderColor: "#ef4444",

                            borderWidth: 1.5,

                            borderDash: [6, 5],

                            pointRadius: 0,

                            pointHoverRadius: 0,

                            tension: 0
                        },

                        {
                            label: `하한 ${tempMin}℃`,

                            data: minTemperatureLine,

                            yAxisID: "yTemperature",

                            borderColor: "#f59e0b",

                            borderWidth: 1.5,

                            borderDash: [6, 5],

                            pointRadius: 0,

                            pointHoverRadius: 0,

                            tension: 0
                        },

                        {
                            label: "습도 (%)",

                            data: humidities,

                            yAxisID: "yHumidity",

                            borderColor: "#9aa5b5",

                            backgroundColor: "#9aa5b5",

                            borderWidth: 2,

                            pointRadius: 0,

                            pointHoverRadius: 4,

                            tension: 0.25
                        }

                    ]

                },

                options: {

                    responsive: true,

                    maintainAspectRatio: false,

                    interaction: {

                        mode: "index",

                        intersect: false
                    },

                    plugins: {

                        legend: {

                            position: "top",

                            labels: {

                                usePointStyle: true,

                                boxWidth: 8,

                                padding: 18,

                                font: {
                                    size: 12
                                }
                            }
                        },

                        tooltip: {

                            callbacks: {

                                label: function (context) {

                                    const label =
                                        context.dataset.label;

                                    if (label === "온도 (℃)") {

                                        return ` 온도: ${context.parsed.y}℃`;
                                    }

                                    if (label === "습도 (%)") {

                                        return ` 습도: ${context.parsed.y}%`;
                                    }

                                    if (label.startsWith("상한")) {

                                        return ` 온도 상한: ${context.parsed.y}℃`;
                                    }

                                    if (label.startsWith("하한")) {

                                        return ` 온도 하한: ${context.parsed.y}℃`;
                                    }

                                    return "";
                                }
                            }
                        }

                    },

                    scales: {

                        x: {

                            grid: {
                                display: false
                            },

                            ticks: {

                                maxTicksLimit: 7,

                                font: {
                                    size: 10
                                }
                            }
                        },

                        yTemperature: {

                            type: "linear",

                            position: "left",

                            title: {

                                display: true,

                                text: "온도 (℃)"
                            },

                            grid: {

                                color:
                                    "rgba(0, 0, 0, 0.05)"
                            }

                        },

                        yHumidity: {

                            type: "linear",

                            position: "right",

                            min: 0,

                            max: 100,

                            title: {

                                display: true,

                                text: "습도 (%)"
                            },

                            grid: {

                                drawOnChartArea: false
                            }

                        }

                    }

                }

            }
        );
}
