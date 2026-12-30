package com.logisnine.monitorweb.mapper;

import com.logisnine.monitorweb.dto.DashboardEventView;
import com.logisnine.monitorweb.dto.DashboardSummaryView;
import com.logisnine.monitorweb.dto.ShipmentListView;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

@Mapper
public interface DashboardMapper {

    /**
     * 전체 운송 상태별 건수를 조회한다.
     */
    DashboardSummaryView findDashboardSummary();

    /**
     * 선택한 운송 상태에 해당하는 지도 표시용 차량을 조회한다.
     * 운송 완료 건은 조회 대상에서 제외한다.
     */
    List<ShipmentListView> findDashboardMarkers(@Param("status") String status);

    /**
     * 선택한 운송 상태에 해당하는 운송 목록을 조회한다.
     */
    List<ShipmentListView> findShipmentList(@Param("status") String status, @Param("limit") int limit);

    /**
     * 대시보드에 표시할 최근 발생 이벤트를 조회한다.
     */
    List<DashboardEventView> findRecentDashboardEvents();
}