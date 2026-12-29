package com.logisnine.monitorweb.mapper;

import com.logisnine.monitorweb.dto.DashboardEventView;
import com.logisnine.monitorweb.dto.DriverShipmentCandidateView;
import com.logisnine.monitorweb.dto.JudgementRuleView;
import com.logisnine.monitorweb.dto.LatestReadingView;
import com.logisnine.monitorweb.dto.MapAlertView;
import com.logisnine.monitorweb.dto.ReadingChartView;
import com.logisnine.monitorweb.dto.RoutePointView;
import com.logisnine.monitorweb.dto.ShipmentDetailView;
import com.logisnine.monitorweb.dto.ShipmentListView;
import com.logisnine.monitorweb.dto.ShipmentRegisterForm;
import com.logisnine.monitorweb.dto.ShipmentReportSensorSummaryView;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.time.LocalDateTime;
import java.util.List;

@Mapper
public interface ShipmentMapper {

    ShipmentDetailView findDetailById(@Param("shipmentId") Long shipmentId);

    List<LatestReadingView> findLatestReadings(@Param("shipmentId") Long shipmentId);

    List<ShipmentDetailView.AlertView> findAlertsByShipmentId(@Param("shipmentId") Long shipmentId);

    List<ReadingChartView> findReadingsForChart(
            @Param("shipmentId") Long shipmentId,
            @Param("loggerId") String loggerId,
            @Param("startedAt") LocalDateTime startedAt,
            @Param("endedAt") LocalDateTime endedAt
    );

    List<RoutePointView> findRoutePoints(
            @Param("shipmentId") Long shipmentId,
            @Param("startedAt") LocalDateTime startedAt,
            @Param("endedAt") LocalDateTime endedAt
    );

    List<MapAlertView> findMapAlerts(@Param("shipmentId") Long shipmentId);

    List<ShipmentListView> findShipmentList();

    List<DashboardEventView> findRecentDashboardEvents();


    List<JudgementRuleView> findEnabledRules();

    void insertShipment(ShipmentRegisterForm form);

    void insertDeviceAssignment(
            @Param("shipmentId") Long shipmentId,
            @Param("gatewayId") String gatewayId
    );

    ShipmentRegisterForm findEditForm(@Param("shipmentId") Long shipmentId);

    String findShipmentStatus(@Param("shipmentId") Long shipmentId);

    int updateShipment(ShipmentRegisterForm form);

    int deleteAlerts(@Param("shipmentId") Long shipmentId);

    int deleteAssignments(@Param("shipmentId") Long shipmentId);

    int deleteShipment(@Param("shipmentId") Long shipmentId);

    ShipmentReportSensorSummaryView findReportSensorSummary(@Param("shipmentId") Long shipmentId);

    List<Long> findReadyUnassignedShipmentIdsByVehicleNumber(@Param("vehicleNumber") String vehicleNumber);

    int bindGatewayToShipment(@Param("shipmentId") Long shipmentId,
                              @Param("gatewayId") String gatewayId,
                              @Param("vehicleNumber") String vehicleNumber,
                              @Param("driverName") String driverName,
                              @Param("driverPhone") String driverPhone);

    List<DriverShipmentCandidateView> findDriverShipmentCandidates(@Param("vehicleNumber") String vehicleNumber);

    List<ReadingChartView> findRecentReadingsForChart(
            @Param("shipmentId") Long shipmentId,
            @Param("loggerId") String loggerId
    );
}

