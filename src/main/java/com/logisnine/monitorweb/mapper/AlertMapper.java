package com.logisnine.monitorweb.mapper;

import com.logisnine.monitorweb.dto.DashboardAlertSummaryView;
import com.logisnine.monitorweb.dto.MapAlertView;
import com.logisnine.monitorweb.dto.ShipmentDetailView;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

@Mapper
public interface AlertMapper {

    /**
     * 해당 운송에서 발생한 이벤트 목록 조회.
     */
    List<ShipmentDetailView.AlertView> findAlertsByShipmentId(@Param("shipmentId") Long shipmentId);

    /**
     * 지도에 표시할 이벤트 발생 위치 조회.
     */
    List<MapAlertView> findMapAlerts(@Param("shipmentId") Long shipmentId);

    /**
     * 해당 운송의 이벤트 데이터 삭제.
     */
    int deleteAlerts(@Param("shipmentId") Long shipmentId);

    /**
     * 대시보드 표시 대상 운송별 이벤트 건수를 집계한다.
     */
    List<DashboardAlertSummaryView> findAlertSummaryByShipmentIds(@Param("shipmentIds") List<Long> shipmentIds);
}