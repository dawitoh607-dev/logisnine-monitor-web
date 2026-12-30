package com.logisnine.monitorweb.service;

import com.logisnine.monitorweb.domain.ShipmentStatus;
import com.logisnine.monitorweb.dto.DashboardAlertSummaryView;
import com.logisnine.monitorweb.dto.DashboardEventView;
import com.logisnine.monitorweb.dto.DashboardLatestReadingView;
import com.logisnine.monitorweb.dto.DashboardRefreshResponse;
import com.logisnine.monitorweb.dto.DashboardSummaryView;
import com.logisnine.monitorweb.dto.ShipmentListView;
import com.logisnine.monitorweb.mapper.AlertMapper;
import com.logisnine.monitorweb.mapper.DashboardMapper;
import com.logisnine.monitorweb.mapper.ReadingMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class DashboardService {

    private final DashboardMapper dashboardMapper;
    private final ReadingMapper readingMapper;
    private final AlertMapper alertMapper;

    // 운송 목록 최초 조회 및 추가 조회 단위
    public static final int DASHBOARD_PAGE_SIZE = 50;


    /**
     * 대시보드 화면 구성에 필요한 데이터를 조회한다.
     * <p>
     * 전체 운송 현황, 지도 표시용 운송, 상태별 운송 목록,
     * 최근 이벤트를 각각 조회하여 하나의 응답으로 구성한다.
     */
    @Transactional(readOnly = true)
    public DashboardRefreshResponse findDashboardRefresh(String status, int limit) {

        status = normalizeDashboardStatus(status);

        // 최초 조회 단위보다 작은 값으로 요청되는 것을 방지한다.
        int listLimit = Math.max(DASHBOARD_PAGE_SIZE, limit);

        // 전체 운송 상태별 건수 집계
        DashboardSummaryView summary = dashboardMapper.findDashboardSummary();

        // 지도에 표시할 운송 정보 조회
        List<ShipmentListView> dashboardShipments;

        if (ShipmentStatus.COMPLETED.matches(status)) {

            // 운송 완료 화면에서는 지도를 표시하지 않는다.
            dashboardShipments = List.of();

        } else {

            dashboardShipments = dashboardMapper.findDashboardMarkers(status);
        }

        // 현재 선택된 필터의 하단 운송 목록 조회
        List<ShipmentListView> shipments = dashboardMapper.findShipmentList(status, listLimit);

        // 지도 및 운송 목록에 최신 센서 데이터와 이벤트 통계를 설정한다.
        applyMonitoringData(dashboardShipments, shipments);

        // 화면 표시용 운송 상태명 설정
        applyShipmentStatusName(dashboardShipments);
        applyShipmentStatusName(shipments);

        // 최근 발생한 이벤트 조회
        List<DashboardEventView> recentEvents = dashboardMapper.findRecentDashboardEvents();

        // 현재 선택한 필터에 해당하는 전체 운송 건수
        long filteredCount = getFilteredCount(status, summary);

        // 추가로 조회할 운송이 존재하는지 확인한다.
        boolean hasMore = shipments.size() < filteredCount;

        return new DashboardRefreshResponse(dashboardShipments, shipments, recentEvents, summary.getTotalCount(), summary.getReadyCount(), summary.getInProgressCount(), summary.getCompletedCount(), summary.getTemperatureAlertCount(), filteredCount, hasMore);
    }

    /**
     * 선택한 대시보드 필터에 해당하는 전체 운송 건수를 반환한다.
     */
    private long getFilteredCount(String status, DashboardSummaryView summary) {

        // 온도 이탈은 운송 상태가 아닌 별도의 조회 필터이다.
        if ("ALERT".equals(status)) {

            return summary.getTemperatureAlertCount();
        }

        ShipmentStatus shipmentStatus = ShipmentStatus.fromCode(status);

        // 전체 필터의 경우 전체 운송 건수를 반환한다.
        if (shipmentStatus == null) {

            return summary.getTotalCount();
        }

        return switch (shipmentStatus) {

            case READY -> summary.getReadyCount();

            case IN_PROGRESS -> summary.getInProgressCount();

            case COMPLETED -> summary.getCompletedCount();
        };
    }

    /**
     * 대시보드에서 지원하는 조회 필터인지 확인한다.
     * <p>
     * ALL, ALERT는 대시보드 전용 필터이며,
     * 나머지는 실제 운송 상태 코드이다.
     */
    public String normalizeDashboardStatus(String status) {

        if ("ALL".equals(status) || "ALERT".equals(status)) {

            return status;
        }

        if (ShipmentStatus.fromCode(status) != null) {

            return status;
        }

        // 지원하지 않는 필터는 전체 조회로 처리한다.
        return "ALL";
    }


    /**
     * 지도 및 운송 목록에 표시할 센서 데이터와 이벤트 통계를 구성한다.
     * <p>
     * 지도와 하단 목록에 동일한 운송이 존재할 수 있으므로,
     * 중복된 운송 ID를 제거한 후 일괄 조회한다.
     */
    private void applyMonitoringData(List<ShipmentListView> dashboardShipments, List<ShipmentListView> shipments) {

        // 지도 및 하단 목록의 조회 대상 통합
        List<ShipmentListView> allShipments = new ArrayList<>(dashboardShipments);

        allShipments.addAll(shipments);

        // 조회 대상이 없으면 추가 SQL을 실행하지 않는다.
        if (allShipments.isEmpty()) {

            return;
        }

        // 중복 운송 ID 제거
        List<Long> shipmentIds = allShipments.stream().map(ShipmentListView::getShipmentId).distinct().toList();

        // 운송별 최신 센서 데이터 일괄 조회
        List<DashboardLatestReadingView> latestReadings = readingMapper.findLatestReadingsByShipmentIds(shipmentIds);

        // 운송별 이벤트 통계 일괄 조회
        List<DashboardAlertSummaryView> alertSummaries = alertMapper.findAlertSummaryByShipmentIds(shipmentIds);

        // 운송 ID로 최신 센서 데이터를 빠르게 찾기 위한 Map 구성
        Map<Long, DashboardLatestReadingView> readingMap = new HashMap<>();

        for (DashboardLatestReadingView reading : latestReadings) {

            readingMap.put(reading.getShipmentId(), reading);
        }

        // 운송 ID로 이벤트 통계를 빠르게 찾기 위한 Map 구성
        Map<Long, DashboardAlertSummaryView> alertMap = new HashMap<>();

        for (DashboardAlertSummaryView alert : alertSummaries) {

            alertMap.put(alert.getShipmentId(), alert);
        }

        // 각 운송에 해당하는 센서 데이터 및 이벤트 통계 설정
        for (ShipmentListView shipment : allShipments) {

            Long shipmentId = shipment.getShipmentId();

            applyLatestReading(shipment, readingMap.get(shipmentId));

            applyAlertSummary(shipment, alertMap.get(shipmentId));
        }
    }

    /**
     * 운송에 최신 센서 데이터 및 지도 표시 좌표를 설정한다.
     */
    private void applyLatestReading(ShipmentListView shipment, DashboardLatestReadingView reading) {

        // 아직 수집된 센서 데이터가 없는 운송
        if (reading == null) {

            return;
        }

        // 최신 센서 측정값 설정
        shipment.setLatestLoggerId(reading.getLoggerId());
        shipment.setLatestTemperature(reading.getTemperature());
        shipment.setLatestHumidity(reading.getHumidity());
        shipment.setLatestBatteryPct(reading.getBatteryPct());
        shipment.setLatestMeasuredAt(reading.getMeasuredAt());

        /*
         * 운송 대기 상태에서는 출발지 좌표를 사용한다.
         *
         * 출발지 좌표는 이미 운송 기본 정보 조회 시
         * markerLatitude, markerLongitude에 설정되어 있다.
         */
        if (ShipmentStatus.READY.matches(shipment.getStatus())) {

            return;
        }

        // 최신 위치 정보가 존재하는 경우 지도 좌표 갱신
        if (reading.getLatitude() != null) {

            shipment.setMarkerLatitude(reading.getLatitude());
        }

        if (reading.getLongitude() != null) {

            shipment.setMarkerLongitude(reading.getLongitude());
        }
    }

    /**
     * 운송에 이벤트 발생 건수를 설정한다.
     */
    private void applyAlertSummary(ShipmentListView shipment, DashboardAlertSummaryView alertSummary) {

        // 이벤트가 발생하지 않은 운송은 모든 건수를 0으로 표시한다.
        if (alertSummary == null) {

            shipment.setTempDeviationCount(0);
            shipment.setShockCount(0);
            shipment.setActiveTempAlertCount(0);

            return;
        }

        // 운송별 이벤트 집계 결과 설정
        shipment.setTempDeviationCount(alertSummary.getTempDeviationCount());

        shipment.setShockCount(alertSummary.getShockCount());

        shipment.setActiveTempAlertCount(alertSummary.getActiveTempAlertCount());
    }

    /**
     * 운송 목록의 화면 표시용 상태명을 설정한다.
     */
    private void applyShipmentStatusName(List<ShipmentListView> shipments) {

        for (ShipmentListView shipment : shipments) {

            shipment.setStatusName(ShipmentStatus.displayNameOf(shipment.getStatus()));
        }
    }
}