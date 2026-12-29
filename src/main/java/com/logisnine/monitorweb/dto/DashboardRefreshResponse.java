package com.logisnine.monitorweb.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

import java.util.List;

@Data
@AllArgsConstructor
public class DashboardRefreshResponse {

    /*
     * 지도용 전체 운송
     */
    private List<ShipmentListView> dashboardShipments;

    /*
     * 현재 선택된 필터가 적용된 하단 목록
     */
    private List<ShipmentListView> shipments;

    /*
     * 최근 이벤트
     */
    private List<DashboardEventView> recentEvents;


    private long totalCount;

    private long readyCount;

    private long inProgressCount;

    private long completedCount;

    private long temperatureAlertCount;
}