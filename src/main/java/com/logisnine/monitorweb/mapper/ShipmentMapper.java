package com.logisnine.monitorweb.mapper;

import com.logisnine.monitorweb.dto.DriverShipmentCandidateView;
import com.logisnine.monitorweb.dto.ShipmentDetailView;
import com.logisnine.monitorweb.dto.ShipmentRegisterForm;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

@Mapper
public interface ShipmentMapper {

    /**
     * 운송 기본 정보 및 적용된 판정 기준 조회.
     */
    ShipmentDetailView findDetailById(@Param("shipmentId") Long shipmentId);


    /**
     * 신규 운송 등록.
     */
    void insertShipment(ShipmentRegisterForm form);


    /**
     * 운송 수정 화면에 표시할 정보 조회.
     */
    ShipmentRegisterForm findEditForm(@Param("shipmentId") Long shipmentId);


    /**
     * 현재 운송 상태 조회.
     */
    String findShipmentStatus(@Param("shipmentId") Long shipmentId);


    /**
     * 운송 기본 정보 수정.
     */
    int updateShipment(ShipmentRegisterForm form);


    /**
     * 운송 정보 삭제.
     */
    int deleteShipment(@Param("shipmentId") Long shipmentId);


    /**
     * 선택한 운송에 Gateway 및 운송기사 정보를 연결한다.
     */
    int bindGatewayToShipment(@Param("shipmentId") Long shipmentId, @Param("gatewayId") String gatewayId, @Param("vehicleNumber") String vehicleNumber, @Param("driverName") String driverName, @Param("driverPhone") String driverPhone);


    /**
     * QR 체크인 시 연결 가능한 운송 후보 목록을 조회한다.
     */
    List<DriverShipmentCandidateView> findDriverShipmentCandidates(@Param("vehicleNumber") String vehicleNumber);
}