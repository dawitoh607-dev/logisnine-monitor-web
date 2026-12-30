package com.logisnine.monitorweb.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

import java.util.List;

@Data
@AllArgsConstructor
public class DashboardRefreshResponse {

    // 선택한 상태 필터에 해당하는 지도 표시용 운송
    private List<ShipmentListView> dashboardShipments;

    // 선택한 상태 필터에 해당하는 하단 운송 목록
    private List<ShipmentListView> shipments;

    // 최근 발생한 전체 이벤트
    private List<DashboardEventView> recentEvents;

    // 전체 운송 현황 집계
    private long totalCount;
    private long readyCount;
    private long inProgressCount;
    private long completedCount;

    // 현재 온도 이탈이 발생한 운송 건수
    private long temperatureAlertCount;

    // 선택한 상태에 해당하는 전체 운송 건수
    private long filteredCount;

    // 추가로 조회할 운송 존재 여부
    private boolean hasMore;
}