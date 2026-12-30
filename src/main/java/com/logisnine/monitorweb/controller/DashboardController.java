package com.logisnine.monitorweb.controller;

import com.logisnine.monitorweb.dto.DashboardRefreshResponse;
import com.logisnine.monitorweb.service.DashboardService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseBody;

@Controller
@RequestMapping("/shipments")
@RequiredArgsConstructor
public class DashboardController {

    private final DashboardService dashboardService;


    /**
     * 대시보드 최초 화면 조회.
     * <p>
     * 상단 운송 현황, 지도 데이터, 최근 이벤트,
     * 최초 운송 목록을 화면에 전달한다.
     */
    @GetMapping
    public String list(@RequestParam(defaultValue = "ALL") String status, Model model) {

        status = dashboardService.normalizeDashboardStatus(status);

        DashboardRefreshResponse dashboard = dashboardService.findDashboardRefresh(status, DashboardService.DASHBOARD_PAGE_SIZE);

        // 지도 및 운송 목록
        model.addAttribute("dashboardShipments", dashboard.getDashboardShipments());

        model.addAttribute("shipments", dashboard.getShipments());

        model.addAttribute("recentEvents", dashboard.getRecentEvents());

        // 현재 선택된 상태 필터
        model.addAttribute("selectedStatus", status);

        // 전체 운송 현황
        model.addAttribute("totalCount", dashboard.getTotalCount());

        model.addAttribute("readyCount", dashboard.getReadyCount());

        model.addAttribute("inProgressCount", dashboard.getInProgressCount());

        model.addAttribute("completedCount", dashboard.getCompletedCount());

        model.addAttribute("temperatureAlertCount", dashboard.getTemperatureAlertCount());

        // 운송 목록 더보기 관련 정보
        model.addAttribute("filteredCount", dashboard.getFilteredCount());

        model.addAttribute("hasMore", dashboard.isHasMore());

        model.addAttribute("pageSize", DashboardService.DASHBOARD_PAGE_SIZE);

        return "shipment/list";
    }


    /**
     * 대시보드 자동 갱신 및 운송 목록 더보기 요청 처리.
     * <p>
     * 최초 화면 조회와 동일한 Service를 사용하여
     * 데이터 조회 기준을 일관되게 유지한다.
     */
    @GetMapping("/dashboard-refresh")
    @ResponseBody
    public DashboardRefreshResponse dashboardRefresh(@RequestParam(defaultValue = "ALL") String status, @RequestParam(defaultValue = "50") int limit) {

        return dashboardService.findDashboardRefresh(status, limit);
    }
}