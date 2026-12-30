package com.logisnine.monitorweb.service;

import com.logisnine.monitorweb.domain.ShipmentStatus;
import com.logisnine.monitorweb.dto.DashboardEventView;
import com.logisnine.monitorweb.dto.DashboardRefreshResponse;
import com.logisnine.monitorweb.dto.DashboardSummaryView;
import com.logisnine.monitorweb.dto.ShipmentListView;
import com.logisnine.monitorweb.mapper.DashboardMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class DashboardService {

    private final DashboardMapper dashboardMapper;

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
     * 운송 목록의 화면 표시용 상태명을 설정한다.
     */
    private void applyShipmentStatusName(List<ShipmentListView> shipments) {

        for (ShipmentListView shipment : shipments) {

            shipment.setStatusName(ShipmentStatus.displayNameOf(shipment.getStatus()));
        }
    }
}