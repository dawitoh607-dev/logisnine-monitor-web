package com.logisnine.monitorweb.controller;

import com.logisnine.monitorweb.dto.MapAlertView;
import com.logisnine.monitorweb.dto.ReadingChartView;
import com.logisnine.monitorweb.dto.RoutePointView;
import com.logisnine.monitorweb.service.ShipmentMonitoringService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/shipments")
@RequiredArgsConstructor
public class ShipmentApiController {

    private final ShipmentMonitoringService shipmentMonitoringService;


    /**
     * 운송 지도에 표시할 이벤트 목록 조회.
     * <p>
     * 이벤트 발생 당시의 위치 정보를 함께 반환하여
     * 지도에 온도 이탈 및 충격 발생 위치를 표시한다.
     */
    @GetMapping("/{shipmentId}/map-alerts")
    public List<MapAlertView> mapAlerts(@PathVariable Long shipmentId) {

        return shipmentMonitoringService.findMapAlerts(shipmentId);
    }


    /**
     * 해당 운송의 실제 운행 경로 조회.
     * <p>
     * 수집된 위치 정보를 시간순으로 반환한다.
     */
    @GetMapping("/{shipmentId}/route")
    public List<RoutePointView> route(@PathVariable Long shipmentId) {

        return shipmentMonitoringService.findRoutePoints(shipmentId);
    }


    /**
     * 운송 및 로거별 온습도 그래프 데이터 조회.
     * <p>
     * 운송 상세 및 리포트 화면에서 사용한다.
     */
    @GetMapping("/{shipmentId}/readings")
    public List<ReadingChartView> readings(@PathVariable Long shipmentId, @RequestParam String loggerId) {

        return shipmentMonitoringService.findReadingsForChart(shipmentId, loggerId);
    }


    /**
     * 운송 및 로거별 최근 온습도 측정값 조회.
     * <p>
     * 대시보드에서 차량 선택 시 표시되는
     * 미니 차트에 사용한다.
     */
    @GetMapping("/{shipmentId}/readings/recent")
    public List<ReadingChartView> recentReadings(@PathVariable Long shipmentId, @RequestParam String loggerId) {

        return shipmentMonitoringService.findRecentReadingsForChart(shipmentId, loggerId);
    }
}