package com.logisnine.monitorweb.dto;

import lombok.Data;

/**
 * 대시보드에 표시할 운송별 이벤트 발생 건수.
 */
@Data
public class DashboardAlertSummaryView {

    private Long shipmentId;

    // 전체 온도 이탈 발생 건수
    private Integer tempDeviationCount;

    // 전체 충격 발생 건수
    private Integer shockCount;

    // 현재 해소되지 않은 온도 이탈 건수
    private Integer activeTempAlertCount;
}