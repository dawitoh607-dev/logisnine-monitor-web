package com.logisnine.monitorweb.mapper;

import com.logisnine.monitorweb.dto.DashboardLatestReadingView;
import com.logisnine.monitorweb.dto.LatestReadingView;
import com.logisnine.monitorweb.dto.ReadingChartView;
import com.logisnine.monitorweb.dto.RoutePointView;
import com.logisnine.monitorweb.dto.ShipmentReportSensorSummaryView;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

@Mapper
public interface ReadingMapper {

    /**
     * 해당 운송의 로거별 최신 측정값 조회.
     */
    List<LatestReadingView> findLatestReadings(@Param("shipmentId") Long shipmentId);

    /**
     * 운송 및 로거별 온습도 측정값 조회.
     */
    List<ReadingChartView> findReadingsForChart(@Param("shipmentId") Long shipmentId, @Param("loggerId") String loggerId);

    /**
     * 대시보드 미니 차트에 표시할 최근 측정값 조회.
     */
    List<ReadingChartView> findRecentReadingsForChart(@Param("shipmentId") Long shipmentId, @Param("loggerId") String loggerId);

    /**
     * 운송 중 수집된 위치 정보를 조회한다.
     */
    List<RoutePointView> findRoutePoints(@Param("shipmentId") Long shipmentId);

    /**
     * 운송 리포트에 표시할 센서 측정값 통계 조회.
     */
    ShipmentReportSensorSummaryView findReportSensorSummary(@Param("shipmentId") Long shipmentId);

    /**
     * 대시보드 표시 대상 운송들의 최신 센서 데이터를 조회한다.
     * <p>
     * 운송별 개별 조회를 방지하기 위해
     * 여러 운송 ID를 전달받아 일괄 조회한다.
     */
    List<DashboardLatestReadingView> findLatestReadingsByShipmentIds(@Param("shipmentIds") List<Long> shipmentIds);
}