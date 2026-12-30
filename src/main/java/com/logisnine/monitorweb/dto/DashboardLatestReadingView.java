package com.logisnine.monitorweb.dto;

import lombok.Data;

import java.time.LocalDateTime;

/**
 * 대시보드에 표시할 운송별 최신 센서 데이터.
 */
@Data
public class DashboardLatestReadingView {

    private Long shipmentId;

    private String loggerId;

    private Double temperature;
    private Double humidity;
    private Integer batteryPct;

    private Double latitude;
    private Double longitude;

    private LocalDateTime measuredAt;
}