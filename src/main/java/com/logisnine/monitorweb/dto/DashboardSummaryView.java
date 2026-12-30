package com.logisnine.monitorweb.dto;

import lombok.Data;

@Data
public class DashboardSummaryView {

    private long totalCount;
    private long readyCount;
    private long inProgressCount;
    private long completedCount;
    private long temperatureAlertCount;
}